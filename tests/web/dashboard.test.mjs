import test from "node:test";
import assert from "node:assert/strict";
import {pedestrianCommandPath,parseLocalMetadata,isLocalMetadataMarker,entityParts, coverPath, positionPercent, translateState, category, mergeState, systemField, formatSystemValue, normalizeName, MIGRATION_STEPS, migrationProgress, migrationTransition, parseScanReport, generateDeviceYaml, validDeviceName, RADIO_FIELDS, radioMetric, groupRadioDiagnostics, radioValue, formatRadioValue, radioIssueAdvice, explicitPosition, localCommandPath, groupCoverTargets, coverMetadata, coverKindMarkerId, isAccessCover, groupEligible, groupCommandPath, accessState, loadKindMarkerId, loadEligible, validatedMovement, splitEvidence, evidenceFor, statusAge, evidenceChanges, trackingText} from "../../config/examples/io-web-dashboard.mjs";
test("identifiants et chemins ESPHome",()=>{
 assert.equal(entityParts("cover/Séjour/Volet Nord").name,"Volet Nord");
 assert.equal(coverPath("cover/Séjour/Volet Nord","stop"),"/cover/S%C3%A9jour/Volet%20Nord/stop");
 assert.equal(coverPath("switch/X","open"),null);
 assert.equal(coverPath("cover/../x","open"),null);
 assert.equal(coverPath("cover/x","set"),null);
});
test("positions et états",()=>{
 assert.equal(positionPercent({value:0}),0);
 assert.equal(positionPercent({value:"0.51"}),51);
 assert.equal(positionPercent({value:null}),null);
 assert.equal(positionPercent({value:1.5}),null);
 assert.equal(translateState("LIMITATION_BY_RAIN"),"Protection pluie");
});
test("filtre et fusion des données",()=>{
 assert.equal(category({id:"switch/Recover System Key"}),null);
 assert.equal(category({id:"text_sensor/Last Pairing Result"}),null);
 assert.equal(category({id:"sensor/Volet RSSI"}),"diagnostic");
 assert.equal(mergeState({name:"Salon",id:"cover/Salon"},{id:"cover/Salon",value:0.2}).name,"Salon");
});

test("mesures système et valeurs manquantes",()=>{
 const heap=systemField({id:"sensor/Passerelle RAM libre"});
 assert.equal(heap.key,"heap");
 assert.equal(systemField({id:"sensor/home_io_control_passerelle_ram_libre"}).key,"heap");
 assert.equal(systemField({id:"text_sensor/Passerelle RAM libre"}),null);
 assert.equal(systemField({id:"sensor/Volet Nord RSSI"}),null);
 assert.equal(normalizeName("Home IO Control — Mémoire"),"memoire");
 assert.equal(formatSystemValue(heap,{value:102400}),"100 Kio");
 assert.equal(formatSystemValue(heap,{state:"2048 B"}),"2 Kio");
 assert.equal(formatSystemValue(heap,{value:0}),"0 Kio");
 assert.equal(formatSystemValue(heap,{value:-1}),"—");
 assert.equal(formatSystemValue(heap,{state:"unknown"}),"—");
 assert.equal(formatSystemValue(heap,null),"—");
 const wifi=systemField({id:"sensor/Signal Wi-Fi passerelle"});
 assert.equal(formatSystemValue(wifi,{value:-62}),"-62 dBm");
 const frag=systemField({id:"sensor/Passerelle fragmentation RAM"});
 assert.equal(formatSystemValue(frag,{value:110}),"—");
 const ip=systemField({id:"text_sensor/Adresse IP passerelle"});
 assert.equal(formatSystemValue(ip,{value:"192.168.1.10"}),"192.168.1.10");
});

test("assistant de migration manuel, borné et réinitialisable",()=>{
 assert.equal(MIGRATION_STEPS.length,7);
 assert.equal(migrationProgress(-2),0);
 assert.equal(migrationProgress(99),7);
 assert.equal(migrationProgress("7"),0);
 assert.equal(migrationTransition(0,"confirm"),1);
 assert.equal(migrationTransition(7,"confirm"),7);
 assert.equal(migrationTransition(0,"back"),0);
 assert.equal(migrationTransition(5,"back"),4);
 assert.equal(migrationTransition(5,"reset"),0);
 assert.equal(migrationTransition(2,"unknown"),2);
 assert.ok(MIGRATION_STEPS.every(s=>typeof s.title==="string"&&typeof s.description==="string"));
});

const scanFixture='Roll-call: 3 devices detected (1 known, 2 unknown)\nKnown:\n  30E1F2: horizontal awning (0x10/0) rssi=-52dBm manufacturer=Somfy turnaround=40ms power_save=always_alive [known]\nUnknown:\n  415CE4: light (0x06/0) rssi=-61dBm manufacturer=Somfy turnaround=40ms power_save=always_alive [unknown]\n    Paste this into your YAML to register it:\n  light:\n  - platform: home_io_control\n    name: "My Light"\n    io_device_id: "415CE4"\n    io_device_type: "light"\n    io_subtype: 0\n    dimmable: true\n  AABBCC: vertical exterior awning (0x03/0) rssi=-75dBm manufacturer=Somfy turnaround=40ms power_save=low_power [unknown]\n    Paste this into your YAML to register it:\n  cover:\n  - platform: home_io_control\n    name: "Volet Solaire"\n    io_device_id: "AABBCC"\n    io_device_type: "vertical_exterior_awning"\n    io_subtype: 0\n    io_model: rs100_solar\n    low_power: true\n    battery: true\n';
test("import Scan Paired Devices : ignore connus et préserve options actives",()=>{
 const r=parseScanReport(scanFixture);
 assert.equal(r.error,null);
 assert.equal(r.devices.length,3);
 assert.equal(r.devices[0].status,"known");
 assert.equal(r.devices[0].draft,null);
 assert.equal(r.devices[1].rssi,-61);
 assert.equal(r.devices[2].draft.flags.low_power,true);
 const drafts=r.devices.flatMap(d=>d.draft?[d.draft]:[]);
 drafts[0].name="Lumière entrée";
 const yaml=generateDeviceYaml(drafts);
 assert.ok(yaml.includes('name: "Lumière entrée"'));
 assert.ok(yaml.includes("dimmable: true"));
 assert.ok(yaml.includes("io_model: rs100_solar"));
 assert.ok(yaml.includes("battery: true"));
 assert.ok(!yaml.includes("30E1F2"));
});
test("import : refus des clés, journaux, incohérences et options inconnues",()=>{
 for(const bad of [scanFixture+'    system_key: "'+"AB".repeat(16)+'"\n',scanFixture+'    DEVICE KEY BELOW -- DO NOT SHARE IT',scanFixture+'    password: foo',"[D][log] "+scanFixture,scanFixture.replace("3 devices","4 devices")]){
   const r=parseScanReport(bad);assert.ok(r.error);assert.deepEqual(r.devices,[]);assert.ok(!JSON.stringify(r).includes("AB".repeat(16)));
 }
 const p=parseScanReport(scanFixture.replace("rssi=-61dBm","key=123456 rssi=-61dBm"));
 assert.equal(p.devices[1].status,"private-key");assert.equal(p.devices[1].draft,null);
 for(const changed of [scanFixture.replace("dimmable: true","arbitrary: true"),scanFixture.replace('io_device_id: "415CE4"','io_device_id: "000001"'),scanFixture.replace('io_device_type: "light"','io_device_type: "roller_shutter"')]){
   assert.equal(parseScanReport(changed).devices[1].draft,null);
 }
 assert.equal(parseScanReport(scanFixture.replace("    low_power: true\n","")).devices[2].draft,null);
});
test("YAML généré : noms sûrs et dédoublonnage",()=>{
 const d=parseScanReport(scanFixture).devices[1].draft;
 for(const n of ["", "  ", "$"+"{secret}", "<% template %>","a\nb","x: y","\"name\"","A".repeat(32)])assert.equal(validDeviceName(n),false);
 assert.equal(generateDeviceYaml([{...d,name:"a\nb"}]),null);
 assert.equal(generateDeviceYaml([d,d]),null);
 assert.equal(generateDeviceYaml([d,{...d,id:"123456"}]),null);
 assert.equal(generateDeviceYaml([{...d,flags:{dimmable:true,system_key:true}}]),null);
 assert.equal(generateDeviceYaml([]),"");
 const unknown=parseScanReport(scanFixture.replace('"My Light"','"My \\xE9"'));
 assert.equal(unknown.devices[1].needsName,true);
});

test("radio : association exacte, namespaces et absence de confusion Wi-Fi",()=>{
 const a={id:"cover/Salon/Volet Nord",name:"Volet Nord"};
 const b={id:"cover/Cuisine/Volet Nord",name:"Volet Nord"};
 const rssi={id:"sensor/Salon/Volet Nord RSSI",value:-62};
 const contact={id:"sensor/Cuisine/Volet Nord Last Contact",value:93};
 const other={id:"sensor/Salon/Volet Nord Est RSSI",value:-90};
 const wifi={id:"sensor/Signal Wi-Fi passerelle",value:-40};
 const g=groupRadioDiagnostics([a,b,rssi,contact,other,wifi]);
 assert.equal(g.groups.length,2);
 assert.equal(g.groups[0].fields.rssi,rssi);
 assert.equal(g.groups[0].fields.contact,undefined);
 assert.equal(g.groups[1].fields.contact,contact);
 assert.equal(g.unmatched,1);
 assert.equal(radioMetric(wifi),null);
 assert.equal(radioMetric({id:"sensor/Volet Nord RSSI supplémentaire"}),null);
 assert.equal(groupRadioDiagnostics([a,{id:"light/Salon/Volet Nord"},rssi]).unmatched,1);
 const duplicate=groupRadioDiagnostics([a,rssi,{id:"sensor/Salon/volet_nord_rssi",value:-80}]);
 assert.equal(duplicate.groups[0].fields.rssi,undefined);
 assert.equal(duplicate.groups[0].ambiguous.has("rssi"),true);
});
test("radio : formats stricts, zéro réel et état déconnecté",()=>{
 const f=k=>RADIO_FIELDS.find(x=>x.key===k);
 assert.equal(formatRadioValue(f("rssi"),{state:"-67 dBm"}),"-67 dBm");
 assert.equal(radioValue(f("rssi"),{value:4}),null);
 assert.equal(formatRadioValue(f("contact"),{value:93}),"1 min 33 s");
 assert.equal(formatRadioValue(f("contact"),{value:86461}),"1 j 0 h");
 assert.equal(formatRadioValue(f("failures"),{value:0}),"0");
 assert.equal(radioValue(f("unconfirmed"),{value:1.5}),null);
 for(const v of ["",null,"unavailable",NaN,"1e2","-1",true])assert.equal(radioValue(f("failures"),{value:v}),null);
 assert.equal(formatRadioValue(f("rssi"),{value:-55},false),"—");
 assert.equal(formatRadioValue(f("failures"),null),"—");
 assert.equal(formatRadioValue(f("issue"),{value:""}),"Aucun problème actif signalé");
 assert.equal(formatRadioValue(f("issue"),{value:"UNKNOWN"}),"—");
 assert.equal(formatRadioValue(f("controller"),{value:"123ABC (this hub)"}),"123ABC (cette passerelle)");
 assert.equal(formatRadioValue(f("source"),{value:"user_remote(0x01)"}),"user_remote(0x01)");
 assert.equal(radioValue(f("controller"),{value:"A".repeat(32)}),null);
});
test("radio : distinguer authentification et protections, ne pas inventer d'état",()=>{
 assert.match(radioIssueAdvice({value:"BAD_MAC"}),/Authentification/);
 assert.match(radioIssueAdvice({state:"LIMITATION_BY_WIND"}),/Protection vent/);
 assert.equal(radioIssueAdvice({value:"BAD_MAC"},false),null);
 assert.equal(radioIssueAdvice({value:""}),null);
 assert.equal(radioIssueAdvice({value:"UNAVAILABLE"}),null);
});

test("pilotage : position explicite et bornes de l'API",()=>{
 const e={id:"cover/Salon/Volet Nord",position:0.35,value:0.35};
 const metadata={type:"roller_shutter",subtype:0,klass:"shutter",status:"seen"};
 assert.equal(explicitPosition(e),35);
 assert.equal(localCommandPath(e,"position",45,false,metadata),"/cover/Salon/Volet%20Nord/set?position=0.45");
 assert.equal(localCommandPath(e,"position",100,false,metadata),"/cover/Salon/Volet%20Nord/set?position=1");
 assert.equal(localCommandPath(e,"position",0,false,metadata),"/cover/Salon/Volet%20Nord/set?position=0");
 for(const bad of [-1,101,NaN,20.5,"50",null])assert.equal(localCommandPath(e,"position",bad,false,metadata),null);
 assert.equal(explicitPosition({id:"cover/Portail",value:1}),null);
 assert.equal(localCommandPath({id:"cover/Portail",value:1},"position",50),null);
 assert.equal(localCommandPath({id:"cover/x",position:"0.5"},"position",50),null);
 assert.equal(localCommandPath(e,"stop"),"/cover/Salon/Volet%20Nord/stop");
});
test("pilotage : autorisation explicite, refus des autres domaines et actions",()=>{
 const s={id:"switch/Lampe"},l={id:"light/Lumière"};
 assert.equal(localCommandPath(s,"turn_on"),null);
 assert.equal(localCommandPath(s,"turn_on",undefined,true,{loadVerified:true}),"/switch/Lampe/turn_on");
 assert.equal(localCommandPath(l,"turn_off",undefined,true,{loadVerified:true}),"/light/Lumi%C3%A8re/turn_off");
 for(const id of ["switch/Recover System Key","switch/Scan Paired","switch/Discover Pair","switch/../x","switch/x?y","switch/x\\y","button/Reboot","lock/Porte","climate/Chauffage"])assert.equal(localCommandPath({id},"turn_on",undefined,true),null);
 assert.equal(localCommandPath(s,"toggle",undefined,true),null);
 assert.equal(localCommandPath(s,"position",50,true),null);
});

const mkCover=(id,type,subtype,klass,status="seen",group=type==="roller_shutter"&&subtype===0,observation=status==="seen"?"not_closed":"unknown")=>{
 const cover={id,position:0.5,state:"OPEN"};
 const value="hioc-cover-v2:"+type+":"+subtype+":"+klass+":"+(group?"group":"solo")+":"+status+":"+observation;
 return [cover,{id:coverKindMarkerId(cover),value,state:value}];
};
test("groupes : seule une identité de volet roulant explicitement typée et vue est admissible",()=>{
 const [a,ma]=mkCover("cover/Salon","roller_shutter",0,"shutter");
 const [b,mb]=mkCover("cover/Volet Cuisine","gate_opener",58,"gate");
 const [g,mg]=mkCover("cover/Garage","garage_opener",58,"garage");
 const [w,mw]=mkCover("cover/Fenêtre","window_opener",0,"window");
 const [s,ms]=mkCover("cover/Volet 58","roller_shutter",58,"shutter");
 const [pending,mp]=mkCover("cover/Volet en attente","roller_shutter",0,"shutter","pending");
 const [conflict,mc]=mkCover("cover/Volet incohérent","roller_shutter",0,"shutter","conflict");
 const [fake,mf]=mkCover("cover/Faux volet","gate_opener",58,"shutter");
 const unknown={id:"cover/Volet inconnu",position:0.5},l={id:"light/Lampe"};
 const all=[a,ma,b,mb,g,mg,w,mw,s,ms,pending,mp,conflict,mc,fake,mf,unknown,l];
 const selected=new Set([a,b,g,w,s,pending,conflict,fake,unknown,l].map(x=>x.id));
 assert.deepEqual(groupCoverTargets(all,selected),[a]);
 assert.equal(groupCommandPath(a,"close",all,selected),"/cover/Salon/close");
 for(const e of [b,g,w,s,pending,conflict,fake,unknown,l])assert.equal(groupCommandPath(e,"close",all,selected),null);
 assert.equal(groupCommandPath(a,"close",[a],selected),null);
 assert.equal(groupCommandPath(a,"close",all,new Set()),null);
 assert.equal(groupCommandPath(a,"stop",all,selected),null);
 assert.equal(isAccessCover(b,all),true);
 assert.equal(isAccessCover(g,all),true);
 assert.equal(isAccessCover(w,all),true);
 assert.equal(isAccessCover(a,all),false);
});
test("groupes : identité exacte, ambiguïté, perte de métadonnée et revalidation au dernier envoi",()=>{
 const [a,ma]=mkCover("cover/Salon/Volet","roller_shutter",0,"shutter");
 const [b,mb]=mkCover("cover/Cuisine/Volet","gate_opener",58,"gate");
 const selected=new Set([a.id,b.id]);
 assert.equal(groupEligible(a,[a,ma,b,mb]),true);
 assert.equal(groupEligible(a,[a,mb]),false);
 assert.equal(groupEligible(a,[a,ma,ma]),false);
 assert.equal(groupEligible(a,[a,a,ma]),false);
 assert.equal(groupEligible({...a,device_class:"gate"},[{...a,device_class:"gate"},ma]),false);
 assert.equal(groupEligible(a,[a,{...ma,state:"hioc-cover-v2:gate_opener:58:gate:solo:seen:not_closed"}]),false);
 assert.equal(groupCommandPath(a,"open",[a,ma],selected),"/cover/Salon/Volet/open");
 const updated={...ma,value:"hioc-cover-v2:roller_shutter:0:shutter:group:conflict:unknown",state:"hioc-cover-v2:roller_shutter:0:shutter:group:conflict:unknown"};
 assert.equal(groupCommandPath(a,"open",[a,updated],selected),null);
 assert.equal(groupCommandPath(a,"open",[a],selected),null);
});
test("accès : aucune position ni état physique inventé",()=>{
 const [g,mg]=mkCover("cover/Portail Axovia","gate_opener",58,"gate");
 const m=coverMetadata(g,[g,mg]);
 assert.equal(localCommandPath(g,"position",50,false,m),null);
 assert.equal(localCommandPath(g,"open",undefined,false,m),"/cover/Portail%20Axovia/open");
 assert.equal(localCommandPath(g,"stop",undefined,false,m),"/cover/Portail%20Axovia/stop");
 assert.equal(accessState(g,true,m),"Non fermé (dernière position reçue)");
 assert.equal(accessState({...g,state:"CLOSED"},true,m),"Non fermé (dernière position reçue)");
 assert.equal(accessState(g,true,{...m,observation:"closed"}),"Fermé (dernière position reçue)");
 assert.equal(accessState({...g,current_operation:"OPENING"},true,{...m,observation:"moving"}),"Mouvement signalé");
 assert.equal(accessState({...g,assumed_state:true},true,m),"Non fermé (dernière position reçue)");
 assert.equal(accessState(g,false,m),"État non confirmé");
 assert.equal(accessState(g,true,{...m,status:"pending"}),"État non confirmé");
 assert.equal(accessState({...g,state:"UNKNOWN"},true,{...m,observation:"unknown"}),"Position inconnue");
 assert.equal(localCommandPath(g,"open",undefined,false,{...m,status:"conflict"}),null);
});

test("rc13: unknown covers and v1 metadata are fail-closed, stop remains",()=>{
 const e={id:"cover/Portail inconnu",position:0.5};
 assert.equal(localCommandPath(e,"open"),null);
 assert.equal(localCommandPath(e,"close"),null);
 assert.equal(localCommandPath(e,"stop"),"/cover/Portail%20inconnu/stop");
 const [s,ms]=mkCover("cover/Volet","roller_shutter",0,"shutter","seen",false);
 assert.equal(groupEligible(s,[s,ms]),false);
 assert.equal(groupEligible(s,[s,{...ms,value:"hioc-cover-v1:roller_shutter:0:shutter:seen",state:"hioc-cover-v1:roller_shutter:0:shutter:seen"}]),false);
 assert.equal(validatedMovement(coverMetadata(s,[s,ms])),true);
 const [g,mg]=mkCover("cover/Gate","gate_opener",58,"gate","seen",true);
 assert.equal(coverMetadata(g,[g,mg]),null);
});
test("rc13: only firmware opted-in loads can be authorized in the session",()=>{
 const s={id:"switch/Salon/Lampe"}, tech={id:"switch/Salon/Operation silencieuse"};
 const value="hioc-load-v1:on_off_switch:2:seen";
 const ms={id:loadKindMarkerId(s),value,state:value};
 assert.equal(loadEligible(s,[s,ms]),true);
 assert.equal(loadEligible(tech,[tech,ms]),false);
 assert.equal(loadEligible(s,[s,ms,ms]),false);
 assert.equal(loadEligible(s,[s,{...ms,state:"hioc-load-v1:on_off_switch:2:pending"}]),false);
 assert.equal(loadEligible(s,[s,{...ms,value:"hioc-load-v1:light:2:seen",state:"hioc-load-v1:light:2:seen"}]),false);
 assert.equal(localCommandPath(s,"turn_on",undefined,true),null);
 assert.equal(localCommandPath(s,"turn_on",undefined,true,{loadVerified:loadEligible(s,[s,ms])}),"/switch/Salon/Lampe/turn_on");
 assert.equal(localCommandPath(s,"turn_on",undefined,true,{loadVerified:loadEligible(s,[s])}),null);
});
test("rc13: reject path and reserved diagnostic names from imports",()=>{
 for(const n of ["Salon/Volet","Volet HIOC Cover Kind","Lampe HIOC Load Kind","é".repeat(50)])assert.equal(validDeviceName(n),false);
 const d=parseScanReport(scanFixture).devices[1].draft;
 for(const id of ["000000","FFFFFF"])assert.equal(generateDeviceYaml([{...d,id}]),null);
});

test("rc14: validate boot-local telemetry and reject malformed suffix",()=>{
 const [g,m]=mkCover("cover/Portail","gate_opener",58,"gate");
 const value=m.value+"|12000:11000:2:5:6";
 const evidence={stamp:12000,errorAt:11000,code:2,timeouts:5,unconfirmed:6};
 assert.deepEqual(evidenceFor(g,[g,{...m,value,state:value}]),evidence);
 assert.equal(evidenceFor(g,[g,m]),null);
 for(const tail of ["","4294967296:0:0:0:0","1:1:256:0:0","1:1:1:65536:0","1:1:1:0:0|extra","01:1:1:0:0"])assert.equal(splitEvidence(m.value+"|"+tail),null);
 const s={id:"switch/Lampe"},v="hioc-load-v1:on_off_switch:2:seen|12000:11000:2:5:6";
 assert.deepEqual(evidenceFor(s,[s,{id:loadKindMarkerId(s),value:v,state:v}]),evidence);
});
test("rc14: age does not invent a current status or survive ambiguous wrap",()=>{
 assert.equal(statusAge(12000,20),8);
 assert.equal(statusAge(12999,12),0);
 for(const pair of [[0,100],[12000,null],[12000,10],[12000,4294968],[12000,-1]])assert.equal(statusAge(...pair),null);
});
test("rc14: HTTP acceptance, unrelated observations and timeout remain unconfirmed",()=>{
 const baseline={stamp:1,errorAt:0,code:0,timeouts:65535,unconfirmed:0};
 assert.deepEqual(evidenceChanges(baseline,{stamp:2,errorAt:3,code:1,timeouts:0,unconfirmed:1}),{status:true,error:true,timeout:true,unconfirmed:true});
 assert.deepEqual(evidenceChanges(null,baseline),{status:false,error:false,timeout:false,unconfirmed:false});
 const flags={status:false,error:false,timeout:false,unconfirmed:false};
 const r={http:"accepted",baseline,flags,until:30000,epoch:2};
 assert.match(trackingText(r,100,2,true),/HTTP accepté.*observation radio en cours.*exécution non confirmée/);
 assert.match(trackingText({...r,flags:{...flags,status:true}},100,2,true),/non corrélé.*exécution non confirmée/);
 assert.match(trackingText(r,30000,2,true),/suivi clos/);
 assert.match(trackingText(r,100,3,true),/suivi clos/);
 assert.match(trackingText({...r,http:"uncertain",baseline:null},100,2,true),/HTTP non confirmé.*télémétrie initiale absente/);
});


test("rc18: only valid bounded and unique local metadata snapshots are accepted",()=>{
 const id="text_sensor/Salon/Volet HIOC Cover Kind",state="hioc-cover-v2:roller_shutter:0:shutter:group:seen:not_closed|5000:0:0:0:0";
 const load={id:"text_sensor/Lampe HIOC Load Kind",state:"hioc-load-v1:light:0:seen|5000:0:0:0:0"};
 const marker={id,state};
 const envelope=entries=>({schema:1,entries});
 assert.equal(isLocalMetadataMarker(id),true);
 assert.equal(isLocalMetadataMarker("sensor/Volet HIOC Cover Kind"),false);
 assert.deepEqual(parseLocalMetadata(envelope([marker,load])),[{id,state,value:state},{...load,value:load.state}]);
 assert.deepEqual(parseLocalMetadata(envelope([])),[]);
 assert.equal(parseLocalMetadata({schema:2,entries:[marker]}),null);
 assert.equal(parseLocalMetadata(envelope([marker,marker])),null);
 assert.equal(parseLocalMetadata(envelope([{id,state:"unavailable"}])),null);
 assert.equal(parseLocalMetadata(envelope([{id:"text_sensor/Other",state}])),null);
 assert.equal(parseLocalMetadata(envelope([{id,state:state.replace("seen","pending")} ])),null);
 assert.equal(parseLocalMetadata(envelope([{id,state:state+"x"}])),null);
 assert.equal(parseLocalMetadata(envelope(Array(65).fill(marker))),null);
 assert.equal(parseLocalMetadata(envelope([{id:"text_sensor/"+ "x".repeat(280)+" HIOC Cover Kind",state}])),null);
 assert.equal(parseLocalMetadata(envelope([{id:"text_sensor/Portail HIOC Cover Kind",state:"hioc-cover-v2:gate_opener:58:gate:solo:pending:unknown"}]))?.length,1);
});

test("rc19: verified pedestrian commands only use the related native button, with fresh closed status",()=>{
 const gate={id:"cover/Entrée/Portail Axovia",current_operation:"IDLE"};
 const id=coverKindMarkerId(gate),state="hioc-cover-v3:gate_opener:58:gate:solo:seen:closed|99000:0:0:0:0";
 const marker={id,state,value:state},all=[gate,marker];
 const path="/button/Entr%C3%A9e/Portail%20Axovia%20Pedestrian%20Position/press";
 assert.equal(pedestrianCommandPath(gate,all,100),path);
 assert.equal(coverMetadata(gate,all).pedestrianVerified,true);
 assert.equal(groupEligible(gate,all),false);
 assert.equal(localCommandPath(gate,"pedestrian",undefined,false,coverMetadata(gate,all)),null);
 const replace=(from,to)=>{const v=state.replace(from,to);return {id,state:v,value:v}};
 for(const other of [replace("v3","v2"),replace("closed","moving"),replace("closed","not_closed"),
     replace("closed","unknown"),replace("gate_opener:58:gate","garage_opener:58:garage"),
     replace("gate_opener:58","gate_opener:0"),replace(":solo:",":group:")]){
   assert.equal(pedestrianCommandPath(gate,[gate,other],100),null);
 }
 const conflict=replace("seen:closed|99000:0:0:0:0","conflict:unknown");
 assert.equal(pedestrianCommandPath(gate,[gate,conflict],100),null);
 assert.equal(pedestrianCommandPath(gate,[gate,marker,marker],100),null);
 assert.equal(pedestrianCommandPath(gate,[gate],100),null);
 assert.equal(pedestrianCommandPath(gate,all,221),null);
 assert.equal(pedestrianCommandPath(gate,all,null),null);
 assert.equal(pedestrianCommandPath(gate,all,50),null);
 assert.equal(pedestrianCommandPath({...gate,current_operation:"OPENING"},all,100),null);
 assert.equal(localCommandPath(gate,"stop"),"/cover/Entr%C3%A9e/Portail%20Axovia/stop");
 assert.equal(parseLocalMetadata({schema:1,entries:[{id,state}]}).length,1);
 assert.equal(parseLocalMetadata({schema:1,entries:[{id,state:state.replace("gate_opener:58:gate","garage_opener:58:garage")}]}),null);
 assert.equal(parseLocalMetadata({schema:1,entries:[{id,state:state.replace(":solo:",":group:")}]}),null);
});

test("assistant débutant : routes distinctes et jamais de fausse réussite",async()=>{
 const { ADD_DEVICE_ROUTES,addDeviceRoute,deviceTypeLabel,formatAddDeviceGuide }=await import("../../config/examples/io-web-dashboard.mjs");
 assert.equal(ADD_DEVICE_ROUTES.length,4);
 assert.equal(addDeviceRoute("new").destination,"import");
 assert.match(addDeviceRoute("new").steps[0].description,/sans serveur web/);
 assert.match(addDeviceRoute("new").steps[0].description,/accept_foreign_pairing: false/);
 assert.match(addDeviceRoute("same-key").steps[0].description,/Ne pas appuyer sur PROG/);
 assert.match(addDeviceRoute("same-key").steps[2].description,/esphome\.io_homecontrol_scan_paired_devices/);
 assert.equal(addDeviceRoute("other-hub").destination,"migration");
 assert.equal(addDeviceRoute("unknown").destination,"restart");
 assert.equal(addDeviceRoute("anything"),null);
 assert.equal(formatAddDeviceGuide("anything"),"");
 assert.match(formatAddDeviceGuide("new"),/sans serveur web[\s\S]*Discover & Pair/);
 assert.match(formatAddDeviceGuide("same-key"),/Scan Paired Devices/);
 assert.equal(deviceTypeLabel("gate_opener"),"Portail");
 assert.equal(deviceTypeLabel("roller_shutter"),"Volet roulant");
 assert.equal(deviceTypeLabel("unsupported"),"Type à vérifier");
});

test("rc21: rapport professionnel numérique, sans identifiants ni valeurs texte arbitraires",async()=>{
 const {buildDiagnosticReport}=await import("../../config/examples/io-web-dashboard.mjs");
 const all=[
  {id:"cover/PRIVÉ",name:"PRIVÉ"},
  {id:"sensor/PRIVÉ RSSI",value:-61},
  {id:"sensor/PRIVÉ Exchange Failures",value:2},
  {id:"text_sensor/PRIVÉ Last Commanded By",value:"ABCDEF"},
  {id:"text_sensor/Adresse IP passerelle",value:"192.168.1.141"},
  {id:"text_sensor/Passerelle version HIOC",value:"SECRET"},
  {id:"sensor/Passerelle RAM libre",value:"102400 B"},
  {id:"sensor/Passerelle fragmentation RAM",value:124},
  {id:"sensor/Passerelle temps boucle",value:"SECRET"},
 ];
 const r=buildDiagnosticReport(all,true,true,15);
 assert.equal(r.device_count,1);
 assert.equal(r.system.heap,102400);
 assert.equal(r.system.fragmentation,null);
 assert.equal(r.system.loop,null);
 assert.deepEqual(r.radio,[{index:1,rssi:-61,contact:null,failures:2,unconfirmed:null}]);
 assert.doesNotMatch(JSON.stringify(r),/PRIVÉ|ABCDEF|192\.168|SECRET/);
 const offline=buildDiagnosticReport(all,false,true,15);
 assert.equal(offline.device_count,null);
 assert.equal(offline.metadata_available,false);
 assert.deepEqual(offline.radio,[]);
 assert.deepEqual(offline.system,{});
});
