import {test,before,after} from "node:test";
import assert from "node:assert/strict";
import {chromium,firefox} from "playwright";
import {startMock,ids,coverMarker,fixture} from "./mock-esphome.mjs";

const engines={chromium,firefox};
const engine=process.env.HIOC_BROWSER||"chromium";
assert.ok(Object.hasOwn(engines,engine),"Unknown browser engine");
let browser;
before(async()=>{browser=await engines[engine].launch({headless:true,...(process.env.HIOC_BROWSER_EXECUTABLE?{executablePath:process.env.HIOC_BROWSER_EXECUTABLE}:{})})});
after(async()=>{await browser?.close()});
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,label="condition",timeout=9000){
  const end=Date.now()+timeout;
  do{if(await fn())return;await pause(40)}while(Date.now()<end);
  assert.fail("Timed out: "+label);
}
async function withMock(fn,viewport={width:1100,height:800},initial=fixture(),advanced=true){
  const mock=await startMock(0,initial);
  let context;
  try{
    context=await browser.newContext({viewport,serviceWorkers:"block"});
    const external=[];
    await context.route("**/*",route=>{
      if(new URL(route.request().url()).origin===mock.url)return route.continue();
      external.push(route.request().url());return route.abort();
    });
    const page=await context.newPage(),errors=[];
    page.on("pageerror",error=>errors.push(String(error)));
    page.on("dialog",dialog=>dialog.accept());
    await page.goto(mock.url,{waitUntil:"domcontentloaded"});
    await until(async()=>((await page.locator("#hioc-status").textContent())||"").includes("Connecté en local"),"SSE ready");
    await page.locator("#hioc-devices h3").filter({hasText:"Volet Salon"}).first().waitFor();
    if(advanced)await page.locator("#hioc-mode-pro").click();
    await until(()=>button(card(page,"Volet Salon"),"Ouvrir").isEnabled(),"local metadata ready");
    await fn(page,mock);
    assert.deepEqual(errors,[],"uncaught browser errors");
    assert.deepEqual(external,[],"unexpected external requests");
  }finally{await context?.close();await mock.close()}
}
const card=(p,name,section="#hioc-devices")=>p.locator(section+" article").filter({has:p.getByRole("heading",{name,exact:true})});
const button=(c,name)=>c.getByRole("button",{name,exact:true});
const group=c=>c.getByRole("checkbox",{name:"Inclure dans le groupe de volets"});
const pageTab=(p,name)=>p.locator("nav").getByRole("button",{name,exact:true});
const assertText=async(locator,pattern)=>until(async()=>pattern.test(await locator.textContent()||""),String(pattern));

test("SSE, DOM stable, navigation, accès séparés et données non exécutables",{timeout:35000},async()=>withMock(async(p,m)=>{
  const salon=card(p,"Volet Salon"),unknown=card(p,"Type inconnu");
  await until(()=>group(salon).isEnabled(),"volet eligible");
  assert.equal(await button(unknown,"Ouvrir").isDisabled(),true);
  assert.equal(await button(unknown,"Arrêter").isEnabled(),true);
  assert.equal(await group(card(p,"Volet Solo")).count(),0);
  assert.equal(await card(p,"Volet trompeur").count(),0);
  assert.equal(await card(p,"Mode technique").getByRole("checkbox").count(),0);
  assert.equal(await p.getByText("SYNTHETIC_PRIVATE_SENTINEL",{exact:false}).count(),0);
  const marker=await salon.elementHandle();
  m.emit({id:"sensor/Passerelle RAM libre",value:110000,state:"110000 B"});
  m.emit({id:ids.cuisine,position:0.42});
  await assertText(card(p,"Volet Cuisine").locator(".value"),/42 %/);
  assert.equal(await salon.evaluate((el,old)=>el===old,marker),true);
  await marker.dispose();
  await pageTab(p,"Portails et accès").click();
  const gate=card(p,"Volet trompeur","#hioc-access");
  await assertText(gate.locator(".value"),/Fermé \(dernière position reçue\)/);
  assert.equal(await gate.locator('input[type="range"]').count(),0);
  assert.equal(await gate.getByRole("checkbox").count(),0);
  assert.equal(await card(p,"Garage","#hioc-access").count(),1);
  assert.equal(await card(p,"Fenetre","#hioc-access").count(),1);
  m.ping(400);
  await assertText(gate.locator(".value"),/Observation non récente/);
  await pageTab(p,"Équipements").click();
  m.emit({id:"sensor/Test XSS",name:"<img src=x onerror=alert(1)>",value:"<script>test</script>",state:"<script>test</script>"});
  await pageTab(p,"Diagnostics").click();
  await p.getByRole("heading",{name:"<img src=x onerror=alert(1)>",exact:true}).waitFor();
  assert.equal(await p.locator('img[src="x"]').count(),0);
  assert.deepEqual(m.posts,[]);
}));
test("groupes : sélection, exclusion accès, arrêt sur refus HTTP",{timeout:35000},async()=>withMock(async(p,m)=>{
  await group(card(p,"Volet Salon")).check();
  await group(card(p,"Volet Cuisine")).check();
  await assertText(p.locator("#hioc-group-count"),/2 volet/);
  m.setPostHandler(()=>503);
  await p.locator("#hioc-group-close").click();
  await assertText(p.locator("#hioc-group-result"),/1 non confirmée\(s\), 1 non envoyée/);
  assert.equal(m.posts.length,1);
  assert.match(m.posts[0],/^\/cover\/Volet%20(Salon|Cuisine)\/close$/);
  await pageTab(p,"Commandes").click();
  await assertText(p.locator("#hioc-commands"),/HTTP non confirmé.*exécution non confirmée/s);
}));
test("groupes : retrait d'éligibilité en cours de série",{timeout:35000},async()=>withMock(async(p,m)=>{
  await group(card(p,"Volet Salon")).check();
  await group(card(p,"Volet Cuisine")).check();
  m.setPostHandler(path=>{
    const other=path.includes("Salon")?ids.cuisine:ids.salon;
    m.emit(coverMarker(other,"roller_shutter",0,"shutter",true,"conflict","unknown"));
    return 200;
  });
  await p.locator("#hioc-group-open").click();
  await assertText(p.locator("#hioc-group-result"),/1 acceptée\(s\) par ESPHome, 0 non confirmée\(s\), 1 non envoyée/);
  assert.equal(m.posts.length,1);
  assert.match(m.posts[0],/^\/cover\/Volet%20(Salon|Cuisine)\/open$/);
}));
test("commande individuelle, télémétrie non corrélée et reconnexion",{timeout:40000},async()=>withMock(async(p,m)=>{
  const salon=card(p,"Volet Salon");
  await group(salon).check();
  await button(salon,"Ouvrir").click();
  await until(()=>m.posts.length===1,"POST");
  m.emit(coverMarker(ids.salon,"roller_shutter",0,"shutter",true,"seen","moving","|100100:0:0:0:0"));
  await pageTab(p,"Commandes").click();
  await assertText(p.locator("#hioc-commands"),/HTTP accepté.*nouveau statut observé.*non corrélé.*exécution non confirmée/s);
  await pageTab(p,"Équipements").click();
  m.disconnect();
  await assertText(p.locator("#hioc-status"),/Déconnecté/);
  await until(()=>button(salon,"Ouvrir").isDisabled(),"disconnected control disabled");
  assert.equal(await salon.locator('input[type="range"]').count(),0);
  assert.equal(await button(salon,"Arrêter").isDisabled(),true);
  assert.equal(m.posts.length,1);
  m.resume();
  await p.locator("#hioc-reconnect").click();
  await until(()=>group(salon).isEnabled(),"reconnected");
  assert.equal(await group(salon).isChecked(),false);
  await pageTab(p,"Commandes").click();
  await assertText(p.locator("#hioc-commands"),/suivi clos/);
  assert.equal(m.posts.length,1);
}));
test("charge autorisée, commande portail individuelle et affichage mobile",{timeout:35000},async()=>withMock(async(p,m)=>{
  const lamp=card(p,"Lampe");
  await lamp.getByRole("checkbox").check();
  await button(lamp,"Allumer").click();
  await until(()=>m.posts.length===1,"lamp POST");
  assert.equal(m.posts[0],"/light/Lampe/turn_on");
  await pageTab(p,"Portails et accès").click();
  const gate=card(p,"Volet trompeur","#hioc-access");
  await button(gate,"Fermer").click();
  await until(()=>m.posts.length===2,"individual gate POST");
  assert.equal(m.posts[1],"/cover/Volet%20trompeur/close");
  await button(gate,"Arrêter").click();
  await until(()=>m.posts.length===3,"individual stop POST");
  assert.equal(m.posts[2],"/cover/Volet%20trompeur/stop");
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
},{width:390,height:844}));
test("charge : 40 équipements supplémentaires et navigation sans action",{timeout:40000},async()=>{
 const initial=[...fixture(),...Array.from({length:40},(_,i)=>({id:"sensor/Capteur "+i,value:i,state:String(i)}))];
 await withMock(async(p,m)=>{
   await pageTab(p,"Diagnostics").click();
   await p.getByRole("heading",{name:"Capteur 39",exact:true}).waitFor();
   await pageTab(p,"Système").click();
   await assertText(p.locator("#hioc-system"),/RAM disponible.*100 Kio/s);
   await pageTab(p,"Migration").click();
   await p.locator("#hioc-migration .current").waitFor();
   await pageTab(p,"Configuration").click();
   await p.locator("#hioc-report").fill("invalid report");
   await p.locator("#hioc-import").click();
   assert.equal(await p.locator("#hioc-export").inputValue(),"");
   assert.deepEqual(m.posts,[]);
 },{width:1280,height:800},initial);
});



test("rc18 : absence de métadonnées, refus par défaut et arrêt individuel",{timeout:35000},async()=>withMock(async(p,m)=>{
  const salon=card(p,"Volet Salon");
  await group(salon).check();
  m.setMetadataAvailable(false);
  // A legacy or forged SSE marker cannot restore the authorization. A new GET must
  // succeed just before dispatch, even if the cached UI was still enabled at click time.
  m.emitPublic(coverMarker(ids.salon,"roller_shutter",0,"shutter",true));
  await button(salon,"Ouvrir").evaluate(el=>el.click());
  await assertText(p.locator("#hioc-status"),/Métadonnées indisponibles/);
  assert.deepEqual(m.posts,[]);
  await until(()=>button(salon,"Ouvrir").isDisabled(),"movement disabled");
  assert.equal(await button(salon,"Arrêter").isEnabled(),true);
  m.emitPublic(coverMarker(ids.salon,"roller_shutter",0,"shutter",true));
  await pause(500);
  assert.equal(await button(salon,"Ouvrir").isDisabled(),true);
  await button(salon,"Arrêter").click();
  await until(()=>m.posts.length===1,"individual stop still available");
  assert.equal(m.posts[0],"/cover/Volet%20Salon/stop");
  m.setMetadataAvailable(true);
  await until(()=>group(salon).isEnabled(),"metadata recovered");
  assert.equal(await group(salon).isChecked(),false);
  assert.equal(await p.getByText("HIOC Cover Kind",{exact:false}).count(),0);
}));

test("rc19 : ouverture piétonne spécifique au portail vérifié et nouvelle validation au clic",{timeout:45000},async()=>{
 const gateMarker=(status="seen",observation="closed",evidence="|99000:0:0:0:0")=>{
   const e=coverMarker(ids.gate,"gate_opener",58,"gate",false,status,observation,evidence);
   const v=e.value.replace("hioc-cover-v2:","hioc-cover-v3:");return {...e,state:v,value:v};
 };
 const verified=gateMarker();
 const initial=fixture().map(e=>e.id===verified.id?verified:e);
 await withMock(async(p,m)=>{
   await pageTab(p,"Portails et accès").click();
   const gate=card(p,"Volet trompeur","#hioc-access");
   const pedestrian=button(gate,"Ouvrir en mode piéton");
   await until(()=>pedestrian.isEnabled(),"verified pedestrian");
   assert.equal(await card(p,"Garage","#hioc-access").getByRole("button",{name:"Ouvrir en mode piéton",exact:true}).count(),0);
   assert.equal(await group(gate).count(),0);
   // Fresh confirmation sends exactly the generated native button POST, not cover/open.
   await pedestrian.click();
   await until(()=>m.posts.length===1,"pedestrian POST");
   assert.equal(m.posts[0],"/button/Volet%20trompeur%20Pedestrian%20Position/press");
   await until(()=>pedestrian.isDisabled(),"no repeat on same status");
   m.emit(gateMarker("seen","moving","|100100:0:0:0:0"));
   await until(()=>pedestrian.isDisabled(),"moving blocks pedestrian");
   m.ping(400);
   m.emit(gateMarker("seen","closed","|99000:0:0:0:0"));
   await assertText(gate.locator(".value"),/Observation non récente/);
   assert.equal(await pedestrian.isDisabled(),true);
   m.emit(gateMarker("seen","closed","|399000:0:0:0:0"));
   await until(()=>pedestrian.isEnabled(),"fresh closed");
   m.emit(gateMarker("conflict","unknown",""));
   await pedestrian.evaluate(el=>el.click());
   await until(()=>pedestrian.isDisabled(),"conflict blocks dispatch");
   assert.equal(m.posts.length,1);
   await button(gate,"Arrêter").click();
   await until(()=>m.posts.length===2,"stop remains available");
   assert.equal(m.posts[1],"/cover/Volet%20trompeur/stop");
 },{width:390,height:844},initial);
});

test("assistant ajout débutant : choix, étapes, import et export sans émission radio",{timeout:35000},async()=>withMock(async(p,m)=>{
  await p.getByRole("button",{name:"+ Ajouter un appareil",exact:true}).click();
  const wizard=p.locator("#hioc-wizard");
  assert.equal(await wizard.getByRole("button",{name:"Continuer",exact:true}).isDisabled(),true);
  await wizard.getByRole("button",{name:/Appareil encore associé à une autre box/}).click();
  await wizard.getByRole("button",{name:"Continuer",exact:true}).click();
  await wizard.getByRole("button",{name:"Ouvrir le guide de migration",exact:true}).click();
  await p.locator("#hioc-migration .current").waitFor();
  await pageTab(p,"Ajouter un appareil").click();
  await wizard.getByRole("button",{name:"Retour",exact:true}).click();
  await wizard.getByRole("button",{name:/Je ne connais pas le protocole/}).click();
  await wizard.getByRole("button",{name:"Continuer",exact:true}).click();
  await assertText(wizard,/RTS ou Zigbee/);
  await wizard.getByRole("button",{name:"Choisir une autre situation",exact:true}).click();
  assert.equal(await wizard.getByRole("button",{name:"Continuer",exact:true}).isDisabled(),true);
  await wizard.getByRole("button",{name:/Appareil neuf ou sur télécommande seule/}).click();
  await wizard.getByRole("button",{name:"Continuer",exact:true}).click();
  await assertText(wizard,/sans serveur web.*Discover & Pair/s);
  await wizard.getByText("Conserver les instructions hors ligne",{exact:true}).click();
  const instructions=wizard.getByRole("textbox",{name:"Instructions du parcours à conserver"});
  assert.match(await instructions.inputValue(),/Discover & Pair/);
  await wizard.getByRole("button",{name:"Sélectionner les instructions"}).click();
  assert.equal(await instructions.evaluate(el=>el.selectionEnd-el.selectionStart), (await instructions.inputValue()).length);
  await wizard.getByRole("button",{name:"Retour",exact:true}).click();
  await wizard.getByRole("button",{name:/Appareil Somfy déjà associé à ma clé IO/}).click();
  await wizard.getByRole("button",{name:"Continuer",exact:true}).click();
  await assertText(wizard,/Ne pas appuyer sur PROG.*scan_paired_devices/s);
  await wizard.getByRole("button",{name:"J’ai récupéré le rapport",exact:true}).click();
  assert.equal(await p.locator("#hioc-manager-guided").isVisible(),true);
  const report='Roll-call: 2 devices detected (1 known, 1 unknown)\nKnown:\n  30E1F2: horizontal awning (0x10/0) rssi=-52dBm [known]\nUnknown:\n  415CE4: light (0x06/0) rssi=-61dBm [unknown]\n    Paste this into your YAML to register it:\n  light:\n  - platform: home_io_control\n    name: "My Light"\n    io_device_id: "415CE4"\n    io_device_type: "light"\n    io_subtype: 0\n';
  await p.locator("#hioc-report").fill(report);
  await p.locator("#hioc-import").click();
  assert.equal(await p.locator("#hioc-report").inputValue(),"");
  await assertText(p.locator("#hioc-import-status"),/1 déjà configuré.*1 à ajouter.*0 à vérifier/);
  assert.equal(await p.locator("#hioc-export").inputValue(),"");
  const lamp=p.locator("#hioc-drafts article").filter({has:p.getByRole("heading",{name:"Éclairage",exact:true})});
  await lamp.getByRole("checkbox",{name:"Ajouter cet appareil"}).check();
  await lamp.getByRole("textbox").fill("Lumière entrée");
  const yaml=await p.locator("#hioc-export").inputValue();
  assert.match(yaml,/name: "Lumière entrée"/);
  assert.match(yaml,/io_device_id: "415CE4"/);
  assert.doesNotMatch(yaml,/30E1F2/);
  assert.equal(await p.locator("#hioc-select-export").isEnabled(),true);
  await lamp.getByRole("textbox").fill("");
  assert.equal(await p.locator("#hioc-select-export").isDisabled(),true);
  assert.equal(await p.locator("#hioc-export").inputValue(),"");
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
  assert.deepEqual(m.posts,[]);
},{width:390,height:844}));

test("rc21: simple par défaut, premier appairage et outils professionnels isolés", {timeout:40000}, async()=>withMock(async(p,m)=>{
  const nav=p.locator("nav"),wizard=p.locator("#hioc-wizard");
  assert.equal(await p.locator("#hioc-mode-simple").getAttribute("aria-pressed"),"true");
  for(const name of ["Diagnostics","Radio IO","Système","Configuration","Commandes","Outils avancés"])
    assert.equal(await nav.getByRole("button",{name,exact:true}).count(),0);
  assert.equal(await p.locator("#hioc-group").isVisible(),false);
  assert.equal(await button(card(p,"Volet Salon"),"Arrêter").isEnabled(),true);
  await pageTab(p,"Première installation").click();
  await p.getByRole("button",{name:/Je n’ai pas de TaHoma/}).click();
  await assertText(p.locator("#hioc-setup-details"),/Aucune récupération TaHoma/);
  await p.locator("#hioc-setup-next").click();
  await assertText(wizard,/Étape 1 sur 4.*sans serveur web/s);
  assert.equal(await wizard.getByRole("heading",{name:/Appairer depuis Home Assistant/}).count(),0);
  await wizard.getByRole("button",{name:"Étape suivante"}).click();
  await assertText(wizard,/Étape 2 sur 4/);
  await wizard.getByRole("button",{name:"Étape suivante"}).click();
  await assertText(wizard,/Étape 3 sur 4.*Discover & Pair/s);
  await wizard.getByRole("button",{name:"Étape suivante"}).click();
  await wizard.getByRole("button",{name:"J’ai récupéré le rapport"}).click();
  assert.equal(await p.locator("#hioc-manager-guided").isVisible(),true);
  await pageTab(p,"Première installation").click();
  await p.getByRole("button",{name:/Je possède déjà une TaHoma/}).click();
  await p.locator("#hioc-setup-next").click();
  assert.equal(await p.locator("#hioc-migration-page").isVisible(),true);
  await p.locator("#hioc-mode-pro").click();
  await pageTab(p,"Outils avancés").click();
  await p.locator("#hioc-pro-generate").click();
  const report=JSON.parse(await p.locator("#hioc-pro-report").inputValue());
  assert.equal(report.connected,true);
  assert.equal(report.web_version,"1.0.0-rc.21");
  assert.equal(report.system.heap,102400);
  assert.ok(report.radio.length>0);
  assert.doesNotMatch(JSON.stringify(report),/Volet|SYNTHETIC_PRIVATE_SENTINEL|192\.168|controller/);
  assert.equal(await p.locator("#hioc-pro-copy").isEnabled(),true);
  await p.locator("#hioc-mode-simple").click();
  assert.equal(await p.locator("#hioc-pro-page").isVisible(),false);
  assert.equal(await p.locator("#hioc-pro-report").inputValue(),"");
  await pageTab(p,"Ajouter un appareil").click();
  await wizard.getByRole("button",{name:"Retour",exact:true}).click();
  // Reopening the interface after private pairing is a separate session.
  await p.reload({waitUntil:"domcontentloaded"});
  await pageTab(p,"Ajouter un appareil").click();
  await wizard.getByRole("button",{name:"J’ai déjà le résultat du scan"}).click();
  assert.equal(await p.locator("#hioc-manager-guided").isVisible(),true);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
  assert.deepEqual(m.posts,[]);
},{width:390,height:844},fixture(),false));
