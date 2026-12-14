export function entityParts(id){if(typeof id!=="string")return null;const p=id.split("/");if(p.length<2||p.length>3||p.some(x=>!x||x==="."||x==="..")||!/^[a-z_]+$/.test(p[0]))return null;return {domain:p[0],name:p[p.length-1],device:p.length===3?p[1]:""}}

export function coverPath(id,action){const p=entityParts(id);if(!p||p.domain!=="cover"||!["open","close","stop"].includes(action))return null;return "/"+id.split("/").map(encodeURIComponent).join("/")+"/"+action}

export function positionPercent(e){const v=e.position??e.value;if(typeof v!=="number"&&!(typeof v==="string"&&v.trim()!==""))return null;const n=Number(v);return Number.isFinite(n)&&n>=0&&n<=1?Math.round(n*100):null}

export function translateState(s){const labels={OPEN:"Ouvert",CLOSED:"Fermé",OPENING:"Ouverture",CLOSING:"Fermeture",IDLE:"À l'arrêt",ON:"Activé",OFF:"Désactivé",UNKNOWN:"Inconnu",UNAVAILABLE:"Indisponible",LIMITATION_BY_WIND:"Protection vent",LIMITATION_BY_RAIN:"Protection pluie",THERMAL_PROTECTION:"Protection thermique",RADIO_STOPPED_RESPONDING:"Radio sans réponse",BAD_MAC:"Clé IO refusée",EXECUTION_ERROR:"Erreur de mouvement",NOT_EXECUTING:"Commande non exécutée"};return Object.hasOwn(labels,s)?labels[s]:String(s??"—")}

export function category(e){const p=entityParts(e.id);if(!p)return null;if(["cover","light","climate","water_heater","fan","lock","switch","valve"].includes(p.domain)){if(/recover system key|discover|pair|diagnostic|enroll|scan paired/i.test(p.name))return null;return "equipment"}if(["sensor","binary_sensor","text_sensor"].includes(p.domain)){if(/key|password|secret|pairing result|last device event|last 1w command/i.test(p.name))return null;return "diagnostic"}return null}

export function mergeState(old, incoming){if(!incoming||!entityParts(incoming.id)||!category(incoming))return old??null;return {...old,...incoming}}

// No CDN, no cloud, no credentials stored in the browser by this application.
const CSS = `
:root{color-scheme:light dark;--bg:#edf2f7;--panel:#fff;--ink:#17263a;--sub:#516174;--line:#dbe4ed;--accent:#176c80;--ok:#0c7955;--warn:#946000;--soft:#e6f4f4}
@media(prefers-color-scheme:dark){:root{--bg:#101820;--panel:#1a2531;--ink:#e7edf3;--sub:#a7bacb;--line:#334352;--accent:#79d3df;--ok:#67d8a6;--warn:#f6cb74;--soft:#203b40}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.5 system-ui,sans-serif}
.hioc{max-width:1120px;margin:auto;padding:28px 20px 36px}.hioc header{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;margin-bottom:20px}
.hioc h1{font-size:clamp(25px,4vw,36px);line-height:1.15;margin:6px 0}.hioc h2{font-size:19px;margin:26px 0 12px}.hioc h3{font-size:16px;margin:0;overflow-wrap:anywhere}
.eyebrow{font-size:12px;font-weight:750;letter-spacing:.1em;color:var(--accent);text-transform:uppercase}.muted{color:var(--sub);font-size:13px;margin:0}.status{border:1px solid var(--line);border-radius:100px;padding:7px 12px;background:var(--panel);font-weight:650;color:var(--warn)}.status.online{color:var(--ok)}
.summary,.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr));gap:12px}.summary{grid-template-columns:repeat(3,minmax(0,1fr))}
.tile,.device{background:var(--panel);border:1px solid var(--line);border-radius:15px;padding:16px;min-width:0}.tile strong{display:block;font-size:clamp(17px,3vw,27px);line-height:1.35;overflow-wrap:anywhere}
.toolbar{display:flex;gap:8px;align-items:center;margin-top:24px;flex-wrap:wrap}.toolbar input{flex:1;min-width:140px;padding:10px 12px;border:1px solid var(--line);border-radius:10px;background:var(--panel);color:var(--ink);font:inherit}
.device .kind{font-size:11px;color:var(--sub);text-transform:uppercase;letter-spacing:.06em;margin-bottom:4px}.device .value{font-size:25px;font-weight:650;margin:9px 0;overflow-wrap:anywhere}.bar{height:7px;background:var(--line);border-radius:8px;overflow:hidden;margin:6px 0 12px}.bar span{display:block;height:100%;background:var(--accent)}
.controls{display:flex;flex-wrap:wrap;gap:7px;margin-top:12px}button{font:inherit;font-weight:600;cursor:pointer;padding:9px 11px;background:var(--soft);color:var(--ink);border:1px solid var(--line);border-radius:9px}button:disabled{opacity:.45;cursor:not-allowed}button:focus-visible,input:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.notice{color:var(--sub);font-size:13px;min-height:22px;margin-top:10px}.empty{padding:18px;border:1px dashed var(--line);border-radius:12px;color:var(--sub);grid-column:1/-1}.hioc footer{margin-top:24px;border-top:1px solid var(--line);padding-top:12px}.stale{opacity:.68}
@media(max-width:550px){.hioc{padding:16px 12px}.summary{grid-template-columns:1fr 1fr}.summary .tile:last-child{grid-column:1/-1}.device{padding:13px}}
`;
const labels={cover:"Volet / store",light:"Éclairage",climate:"Chauffage",water_heater:"Chauffe-eau",switch:"Interrupteur",lock:"Serrure",fan:"Ventilation",valve:"Vanne",sensor:"Capteur",binary_sensor:"État",text_sensor:"Diagnostic"};
function node(tag,cls,text){const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el}
function mount(){
  document.documentElement.lang="fr";document.title="Home IO Control • Passerelle locale";
  const style=node("style");style.textContent=CSS;document.head.append(style);
  const root=node("main","hioc");
  // Static template only. All data from the device enters through textContent.
  root.innerHTML='<header><div><div class="eyebrow">Passerelle io-homecontrol</div><h1>Home IO Control</h1><p class="muted">Interface locale · édition française expérimentale</p></div><div id="hioc-status" class="status" role="status">Connexion…</div></header><section class="summary" aria-label="Résumé"><div class="tile"><span class="muted">Équipements visibles</span><strong id="hioc-count">—</strong></div><div class="tile"><span class="muted">Diagnostics visibles</span><strong id="hioc-diags">—</strong></div><div class="tile"><span class="muted">Durée de fonctionnement</span><strong id="hioc-uptime">—</strong></div></section><div class="toolbar"><input id="hioc-search" type="search" aria-label="Rechercher un équipement" placeholder="Rechercher un équipement ou un capteur"><button id="hioc-reconnect" type="button">Reconnecter</button></div><p id="hioc-notice" class="notice" role="status">En attente des données ESPHome.</p><h2>Équipements</h2><section id="hioc-devices" class="cards"></section><h2>Diagnostics et capteurs</h2><section id="hioc-diagnostics" class="cards"></section><footer class="muted">Réseau local uniquement · Les états sont ceux publiés par ESPHome (ils peuvent être estimés en 1W). Aucun journal ni secret affiché. La configuration et l’appairage restent dans ESPHome / Home Assistant.</footer>';
  document.body.replaceChildren(root);
  const $=id=>root.querySelector("#hioc-"+id);
  const entities=new Map();let es=null,connected=false,lastEvent=0,uptime=null,scheduled=null;const pending=new Set();
  const notice=t=>{$("notice").textContent=t};
  function active(){return connected&&Date.now()-lastEvent<35000}
  function schedule(){if(scheduled===null)scheduled=setTimeout(()=>{scheduled=null;render()},180)}
  function fmtUptime(n){if(!Number.isFinite(n)||n<0)return "—";const h=Math.floor(n/3600),m=Math.floor(n%3600/60);return h>=24?Math.floor(h/24)+" j "+h%24+" h":h+" h "+m+" min"}
  function stateText(e){const p=entityParts(e.id);if(p.domain==="cover"){const v=positionPercent(e);return v===null?translateState(e.state):v+" %"}return translateState(e.state??e.value)}
  function makeCard(e,isEquipment){
    const p=entityParts(e.id),box=node("article","device");box.append(node("div","kind",labels[p.domain]??p.domain),node("h3","",e.name||p.name));
    if(p.device)box.append(node("p","muted",p.device));
    box.append(node("div","value",stateText(e)));
    if(p.domain==="cover"){
      const v=positionPercent(e);
      if(v!==null){const bar=node("div","bar"),fill=node("span");fill.style.width=v+"%";bar.setAttribute("role","progressbar");bar.setAttribute("aria-label","Position publiée");bar.setAttribute("aria-valuenow",String(v));bar.setAttribute("aria-valuemin","0");bar.setAttribute("aria-valuemax","100");bar.append(fill);box.append(bar)}
      box.append(node("p","muted",translateState(e.current_operation??e.state)));
      const controls=node("div","controls");
      for(const [action,label] of [["open","Ouvrir"],["stop","Arrêter"],["close","Fermer"]]){
        const b=node("button","",label);b.type="button";b.disabled=!active()||(pending.has(e.id)&&action!=="stop");b.addEventListener("click",()=>send(e.id,action));controls.append(b)
      }box.append(controls)
    }
    return box
  }
  function renderGroup(el,items,empty){const fragment=document.createDocumentFragment();if(!items.length)fragment.append(node("p","empty",empty));else for(const e of items)fragment.append(makeCard(e));el.replaceChildren(fragment)}
  function render(){
    const online=active();$("status").textContent=online?"Connecté en local":"Déconnecté / données en attente";$("status").classList.toggle("online",online);
    const all=[...entities.values()], eq=all.filter(e=>category(e)==="equipment"),diag=all.filter(e=>category(e)==="diagnostic");
    $("count").textContent=online?String(eq.length):"—";$("diags").textContent=online?String(diag.length):"—";$("uptime").textContent=online?fmtUptime(uptime):"—";
    const q=$("search").value.trim().toLocaleLowerCase("fr");const match=e=>[e.name,e.id,e.state].some(v=>String(v??"").toLocaleLowerCase("fr").includes(q));const sort=(a,b)=>String(a.name??a.id).localeCompare(String(b.name??b.id),"fr");
    for(const el of [$("devices"),$("diagnostics")])el.classList.toggle("stale",!online);
    renderGroup($("devices"),eq.filter(match).sort(sort),q?"Aucun résultat.":"Aucun équipement publié. Ajouter les appareils au YAML ESPHome.");
    renderGroup($("diagnostics"),diag.filter(match).sort(sort),q?"Aucun résultat.":"Aucun diagnostic publié pour le moment.");
  }
  async function send(id,action){
    const path=coverPath(id,action);if(!path||!active()||(pending.has(id)&&action!=="stop"))return;
    if(action!=="stop"&&!window.confirm((action==="open"?"Ouvrir ":"Fermer ")+entityParts(id).name+" ?"))return;
    pending.add(id);schedule();notice("Envoi de la commande…");
    const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),8000);
    try{const r=await fetch(path,{method:"POST",credentials:"same-origin",signal:controller.signal,cache:"no-store"});if(!r.ok)throw Error("HTTP "+r.status);notice("Requête acceptée par ESPHome. Vérifier le retour d’état du moteur.")}
    catch(e){notice("Réponse non reçue ou commande refusée. Vérifier le volet avant de réessayer.")}
    finally{clearTimeout(timeout);pending.delete(id);schedule()}
  }
  function connect(){
    if(es)es.close();connected=false;lastEvent=0;uptime=null;notice("Connexion au flux local…");schedule();
    const source=new EventSource("/events");es=source;
    source.onopen=()=>{if(es!==source)return;entities.clear();connected=true;lastEvent=Date.now();notice("Flux local connecté. Les états arrivent progressivement.");schedule()};
    source.addEventListener("ping",event=>{if(es!==source)return;lastEvent=Date.now();try{const p=JSON.parse(event.data);if(typeof p.uptime==="number")uptime=p.uptime}catch{}schedule()});
    source.addEventListener("state",event=>{if(es!==source)return;lastEvent=Date.now();try{const e=JSON.parse(event.data);const next=mergeState(entities.get(e.id),e);if(next)entities.set(e.id,next)}catch{}schedule()});
    source.onerror=()=>{if(es!==source)return;connected=false;notice("Flux interrompu. Reconnexion automatique en cours ; les états affichés peuvent être périmés.");schedule()}
  }
  $("search").addEventListener("input",schedule);$("reconnect").addEventListener("click",connect);window.addEventListener("pagehide",()=>{es?.close()});window.addEventListener("pageshow",e=>{if(e.persisted)connect()});
  setInterval(()=>{if(!active()&&connected){connected=false;notice("Flux sans réponse. Reconnexion…");connect()}else schedule()},10000);
  render();connect()
}
if(typeof document!=="undefined"){if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mount,{once:true});else mount()}
