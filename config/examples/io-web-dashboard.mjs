export function entityParts(id){if(typeof id!=="string")return null;const p=id.split("/");if(p.length<2||p.length>3||p.some(x=>!x||x==="."||x==="..")||!/^[a-z_]+$/.test(p[0]))return null;return {domain:p[0],name:p[p.length-1],device:p.length===3?p[1]:""}}

export function coverPath(id,action){const p=entityParts(id);if(!p||p.domain!=="cover"||!["open","close","stop"].includes(action))return null;return "/"+id.split("/").map(encodeURIComponent).join("/")+"/"+action}

export function positionPercent(e){const v=e.position??e.value;if(typeof v!=="number"&&!(typeof v==="string"&&v.trim()!==""))return null;const n=Number(v);return Number.isFinite(n)&&n>=0&&n<=1?Math.round(n*100):null}

export function translateState(s){const labels={OPEN:"Ouvert",CLOSED:"Fermé",OPENING:"Ouverture",CLOSING:"Fermeture",IDLE:"À l'arrêt",ON:"Activé",OFF:"Désactivé",UNKNOWN:"Inconnu",UNAVAILABLE:"Indisponible",LIMITATION_BY_WIND:"Protection vent",LIMITATION_BY_RAIN:"Protection pluie",THERMAL_PROTECTION:"Protection thermique",RADIO_STOPPED_RESPONDING:"Radio sans réponse",BAD_MAC:"Clé IO refusée",EXECUTION_ERROR:"Erreur de mouvement",NOT_EXECUTING:"Commande non exécutée"};return Object.hasOwn(labels,s)?labels[s]:String(s??"—")}

export function category(e){const p=entityParts(e.id);if(!p)return null;if(["cover","light","climate","water_heater","fan","lock","switch","valve"].includes(p.domain)){if(/recover system key|discover|pair|diagnostic|enroll|scan paired/i.test(p.name))return null;return "equipment"}if(["sensor","binary_sensor","text_sensor"].includes(p.domain)){if(/key|password|secret|pairing result|last device event|last 1w command/i.test(p.name))return null;return "diagnostic"}return null}

export function mergeState(old, incoming){if(!incoming||!entityParts(incoming.id)||!category(incoming))return old??null;return {...old,...incoming}}


const SYSTEM_FIELDS = [
  {key:"heap",domain:"sensor",name:"Passerelle RAM libre",label:"RAM disponible",unit:"bytes"},
  {key:"minHeap",domain:"sensor",name:"Passerelle RAM minimale",label:"Minimum RAM libre",unit:"bytes"},
  {key:"block",domain:"sensor",name:"Passerelle bloc RAM",label:"Plus grand bloc libre",unit:"bytes"},
  {key:"fragmentation",domain:"sensor",name:"Passerelle fragmentation RAM",label:"Fragmentation du tas",unit:"percent"},
  {key:"loop",domain:"sensor",name:"Passerelle temps boucle",label:"Temps de boucle",unit:"ms"},
  {key:"wifi",domain:"sensor",name:"Signal Wi-Fi passerelle",label:"Signal Wi-Fi",unit:"dBm"},
  {key:"ip",domain:"text_sensor",name:"Adresse IP passerelle",label:"Adresse IP",unit:"text"},
  {key:"release",domain:"text_sensor",name:"Passerelle version HIOC",label:"Version Home IO Control (déclarée)",unit:"text"},
  {key:"version",domain:"text_sensor",name:"Passerelle version ESPHome",label:"Version ESPHome",unit:"text"},
  {key:"reset",domain:"text_sensor",name:"Passerelle dernier redemarrage",label:"Motif du dernier redémarrage",unit:"text"}
];
export function normalizeName(s){return String(s??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim().replace(/^home io control /,"")}
export function systemField(e){
  const p=entityParts(e?.id);if(!p)return null;
  const names=[normalizeName(p.name),normalizeName(e.name)];
  return SYSTEM_FIELDS.find(f=>f.domain===p.domain&&names.includes(normalizeName(f.name)))??null;
}
export function formatSystemValue(field,e){
  if(!field||!e)return "—";
  const v=e.value??e.state;
  if(field.unit==="text"){return typeof v==="string"&&v.trim()&&!/^(unknown|unavailable|nan|none)$/i.test(v.trim())?v:"—"}
  if(typeof v!=="number"&&typeof v!=="string")return "—";
  if(typeof v==="string"&&!/^-?\d+(?:\.\d+)?(?:\s*(?:B|%|ms|dBm))?$/.test(v.trim()))return "—";
  const n=typeof v==="number"?v:parseFloat(v);
  if(!Number.isFinite(n)||(field.unit!=="dBm"&&n<0)||(field.unit==="percent"&&n>100))return "—";
  if(field.unit==="bytes")return (n/1024).toLocaleString("fr-FR",{maximumFractionDigits:1})+" Kio";
  return n.toLocaleString("fr-FR",{maximumFractionDigits:1})+" "+(field.unit==="percent"?"%":field.unit);
}


export const MIGRATION_STEPS=Object.freeze([
  ["Inventaire et sauvegarde","Inventorier les appareils IO, RTS et autres, les scénarios TaHoma, les automatismes Home Assistant et conserver les télécommandes. Garder la box en service."],
  ["Mode migration privé","Sur sa propre installation, utiliser le profil heltec-v3-fr.yaml sans serveur web. Ouvrir les journaux uniquement depuis ESPHome sur une machine de confiance. Ne partager aucun journal de récupération."],
  ["Transfert et conservation locale","Suivre la procédure de récupération existante du projet depuis ESPHome. Conserver l’identité et la clé uniquement dans secrets.yaml local et une sauvegarde chiffrée. Attendre la fin du mode de récupération."],
  ["Vérification réelle","Recompiler avec les secrets locaux. Lancer Scan Paired Devices depuis ESPHome et tester un appareil. La syntaxe de la clé ou un scan vide ne prouvent pas qu’elle est valide. Ne jamais réinitialiser les moteurs pour cette migration."],
  ["Passage au mode quotidien","Utiliser heltec-v3-quotidien.yaml, reprendre les entités testées, désactiver la récupération et l’appairage, protéger l’interface par un mot de passe distinct. Arrêter temporairement TaHoma et vérifier les commandes et retours d’état."],
  ["Autonomie et restauration","Tester chaque appareil et chaque automatisme, les télécommandes, le redémarrage, la coupure Internet et la restauration sur une passerelle de secours. Conserver TaHoma hors tension comme retour arrière."],
  ["Migration confirmée par le propriétaire","Tous les appareils et fonctions utilisés ont été vérifiés sans TaHoma. Les appareils non compatibles ont une solution de remplacement. Ne retirer Overkiz qu’après avoir migré les automatismes."]
].map(([title,description])=>Object.freeze({title,description})));
export function migrationProgress(value){return Number.isInteger(value)?Math.min(MIGRATION_STEPS.length,Math.max(0,value)):0}
export function migrationTransition(progress,action){
  const n=migrationProgress(progress);
  if(action==="confirm")return Math.min(n+1,MIGRATION_STEPS.length);
  if(action==="back")return Math.max(0,n-1);
  if(action==="reset")return 0;
  return n;
}


// Beginner guide: these choices describe the installation, never a radio result.
export const ADD_DEVICE_ROUTES=Object.freeze([
  {id:"new",title:"Appareil neuf ou sur télécommande seule",description:"Il n’a jamais été relié à une box domotique, ou il est neuf.",steps:[
    ["Préparer la passerelle","Sauvegarder le YAML actuel et les secrets en privé. Dans ESPHome, préparer temporairement le même profil sans serveur web (retirer hioc_web ou adapter le profil heltec-v3-appairage.yaml), avec discover_and_pair_button: true et accept_foreign_pairing: false. Conserver l’identité, la clé et tous les appareils existants. Valider et installer en OTA native. Garder ces instructions à portée de main : le site local sera indisponible durant cette opération."],
    ["Mettre un seul appareil en mode appairage","Vérifier la notice du modèle io-homecontrol. Utiliser uniquement le geste d’association prévu par le fabricant sur l’appareil ou sa télécommande déjà associée. Relâcher dès le premier mouvement ou clignotement si la notice le prévoit. Ne pas réinitialiser le moteur, ne pas maintenir PROG et ne pas appairer plusieurs moteurs ensemble. Éloigner les personnes et obstacles des éléments mobiles."],
    ["Appairer depuis Home Assistant","Dans Paramètres > Appareils et services > ESPHome > Home IO Control, afficher les entités de configuration et appuyer sur Discover & Pair immédiatement après le geste. Consulter Last Pairing Result. Un échec ou une absence de réponse ne confirme pas que la clé a été refusée : vérifier d’abord avec le scan, sans réessai automatique."],
    ["Recenser puis revenir au site local","Dans Outils de développement > Événements, écouter esphome.home_io_control_action_result. Lancer Scan Paired Devices (bouton si configuré, sinon action native esphome.io_homecontrol_scan_paired_devices, adapter au nom ESPHome). Copier uniquement le champ message du résultat scan_paired_devices. Remettre le profil quotidien avec le web, les boutons d’appairage/scan désactivés, accept_foreign_pairing: false et les mêmes secrets, puis rouvrir le site et choisir Configuration pour importer le rapport (la progression du guide n’est pas enregistrée)."]
  ],destination:"import"},
  {id:"same-key",title:"Appareil Somfy déjà associé à ma clé IO",description:"La clé de ma TaHoma a déjà été récupérée, ou l’appareil a déjà été appairé à Home IO Control.",steps:[
    ["Ne rien réappairer","Ne pas appuyer sur PROG, ne pas effacer l’appareil de TaHoma et ne pas le réinitialiser. Le scan cherche uniquement les appareils qui possèdent déjà une clé connue de cette passerelle."],
    ["Ouvrir l’écoute des résultats","Dans Home Assistant, aller dans Outils de développement > Événements. Écouter esphome.home_io_control_action_result avant de lancer le scan."],
    ["Lancer Scan Paired Devices","Dans Outils de développement > Actions, chercher esphome.io_homecontrol_scan_paired_devices (le nom dépend de celui de la passerelle). Lancer une fois et attendre le résultat, parfois jusqu’à une minute. Cette action native existe indépendamment du bouton de scan."],
    ["Copier le résultat","Dans l’événement correspondant à scan_paired_devices, copier uniquement le champ message qui commence par Roll-call:. Ne copier ni le JSON entier ni les journaux. Un scan vide n'est pas une preuve d’incompatibilité : certains moteurs sur batterie peuvent rester silencieux."]
  ],destination:"import"},
  {id:"other-hub",title:"Appareil encore associé à une autre box",description:"Je n’ai pas encore transféré la clé IO de cette box, ou je ne sais pas si les clés correspondent.",steps:[
    ["Conserver la box et les télécommandes","Ne pas réinitialiser le moteur, ne pas forcer un appairage par adresse et ne pas retirer l’appareil de l’ancienne box. Une nouvelle association peut lui faire perdre son ancienne box."],
    ["Choisir la migration privée","Suivre la page Remplacer TaHoma et les instructions de récupération de la clé pour votre propre installation. Le mode privé utilise ESPHome sans serveur web. Ne jamais saisir de clé dans cette page."],
    ["Vérifier avant de poursuivre","Après récupération et validation de la clé sur un premier appareil, choisir Appareil Somfy déjà associé à ma clé IO pour effectuer le scan."]
  ],destination:"migration"},
  {id:"unknown",title:"Je ne connais pas le protocole",description:"RTS, Zigbee, radio inconnue, chauffage spécifique ou modèle sans réponse.",steps:[
    ["Identifier le modèle","Lire la référence de l’appareil et de sa télécommande, puis vérifier leur protocole dans la notice. Une marque seule ne suffit pas : Somfy commercialise des appareils IO et RTS."],
    ["Vérifier la prise en charge","Home IO Control est prévu pour io-homecontrol. Il ne remplace pas un contrôleur RTS ou Zigbee. Certains appareils IO à clé individuelle, modèles de chauffage ou équipements 1W nécessitent une procédure dédiée."],
    ["Ne pas tenter au hasard","Vérifier la liste des équipements compatibles et la démarche dédiée dans la documentation du projet. Si l’appareil est bien compatible, revenir au début pour choisir sa situation."]
  ],destination:"restart"}
].map(route=>Object.freeze({...route,steps:Object.freeze(route.steps.map(([title,description])=>Object.freeze({title,description})))})));
export function addDeviceRoute(id){return ADD_DEVICE_ROUTES.find(route=>route.id===id)??null}
export function formatAddDeviceGuide(id){
  const route=addDeviceRoute(id);if(!route)return "";
  return ["Home IO Control — Guide d'ajout",route.title,...route.steps.map((step,i)=>(i+1)+". "+step.title+"\n"+step.description)].join("\n\n");
}

export function deviceTypeLabel(type){
  const names={interior_venetian_blind:"Store vénitien intérieur",roller_shutter:"Volet roulant",vertical_exterior_awning:"Store extérieur vertical",window_opener:"Fenêtre motorisée",garage_opener:"Porte de garage",gate_opener:"Portail",rolling_door_opener:"Porte enroulable",vertical_interior_blind:"Store intérieur",dual_roller_shutter:"Volet double",horizontal_awning:"Store banne",exterior_venetian_blind:"Brise-soleil orientable",louvre_blind:"Store à lames",curtain_track:"Rideau motorisé",swinging_shutter:"Volet battant",sliding_window:"Fenêtre coulissante",bioclimatic_pergola:"Pergola bioclimatique",light:"Éclairage",on_off_switch:"Interrupteur"};return Object.hasOwn(names,type)?names[type]:"Type à vérifier";
}

const IMPORT_TYPES=Object.freeze({
  cover:["interior_venetian_blind","roller_shutter","vertical_exterior_awning","window_opener","garage_opener","gate_opener","rolling_door_opener","vertical_interior_blind","dual_roller_shutter","horizontal_awning","exterior_venetian_blind","louvre_blind","curtain_track","swinging_shutter","sliding_window","bioclimatic_pergola"],
  light:["light"],switch:["on_off_switch"]
});
const IMPORT_CODES=Object.freeze({interior_venetian_blind:1,roller_shutter:2,vertical_exterior_awning:3,window_opener:4,garage_opener:5,light:6,gate_opener:7,rolling_door_opener:8,vertical_interior_blind:10,dual_roller_shutter:13,on_off_switch:15,horizontal_awning:16,exterior_venetian_blind:17,louvre_blind:18,curtain_track:19,swinging_shutter:24,sliding_window:27,bioclimatic_pergola:29});
const IMPORT_FLAGS=Object.freeze({cover:["low_power","battery","invert_position"],light:["low_power","dimmable"],switch:["low_power"]});
const SECRET_PATTERN=/(?:[0-9a-f]{32,}|!\s*secret\b|DEVICE KEY BELOW|SYSTEM KEY BELOW|END OF DEVICE KEY|(?:^|\n)\s*(?:system_key|io_system_key|password|api_key|wifi_password|node_id)\s*:)/i;
export function validDeviceName(name){
  return typeof name==="string"&&name.length>=1&&name.length<=80&&new TextEncoder().encode(name).length<=80&&name===name.trim()&&/^[\p{L}\p{M}\p{N} _.'’()-]+$/u.test(name)&&! /(?: HIOC (?:Cover|Load) Kind)$/i.test(name)&&/[\p{L}\p{N}]/u.test(name)&&!SECRET_PATTERN.test(name);
}
function decodeImportName(s){
  // ESPHome's upstream YAML string escapes some characters that JSON does not.
  // Never interpret templates or arbitrary YAML. If a name is outside this subset, request a manual rename.
  try{
    const v=JSON.parse(s);
    return validDeviceName(v)?v:null;
  }catch{return null}
}
function validDraft(d){
  if(!d||!Object.hasOwn(IMPORT_TYPES,d.platform)||!IMPORT_TYPES[d.platform].includes(d.type)||!validDeviceName(d.name)||!(/^[0-9A-F]{6}$/.test(d.id))||["000000","FFFFFF"].includes(d.id)||!Number.isInteger(d.subtype)||d.subtype<0||d.subtype>63)return false;
  if(d.model!==undefined&&!(d.model==="rs100_solar"&&d.type==="vertical_exterior_awning"))return false;
  if(!d.flags||Object.keys(d.flags).some(k=>!IMPORT_FLAGS[d.platform].includes(k)||d.flags[k]!==true))return false;
  if(d.flags.dimmable&&d.subtype===58)return false;
  return true;
}
export function parseScanReport(input){
  const fail=error=>({devices:[],error,truncated:false});
  if(typeof input!=="string"||input.length>65536)return fail("Rapport trop volumineux ou invalide.");
  if(SECRET_PATTERN.test(input))return fail("Rapport refusé : données sensibles possibles. Utiliser uniquement le message de résultat expurgé, jamais les journaux.");
  const lines=input.replace(/\r\n/g,"\n").trim().split("\n");
  const head=/^Roll-call: (\d+) devices? detected \((\d+) known, (\d+) unknown\)$/.exec(lines[0]);
  if(!head||Number(head[1])>24||Number(head[1])!==Number(head[2])+Number(head[3]))return fail("Format de rapport Scan Paired Devices non reconnu.");
  let section="",current=null,truncated=false;const records=[];
  const row=/^\s{2}([0-9A-Fa-f]{6}): .+? \(0x([0-9a-f]{1,2})\/(\d+)\)(.*?) \[(known|unknown)\]$/i;
  for(const line of lines.slice(1)){
    if(line==="Known:"||line==="Unknown:"){section=line.slice(0,-1).toLowerCase();current=null;continue}
    if(/^NOTE: more than 24 devices answered/.test(line))truncated=true;
    const m=row.exec(line);
    if(m){
      if(section!==m[5].toLowerCase()||records.length>=24)return fail("Rapport incohérent.");
      const rssi=/\brssi=(-?\d+)dBm\b/.exec(m[4]);
      current={id:m[1].toUpperCase(),typeCode:parseInt(m[2],16),subtype:Number(m[3]),known:section==="known",privateKey:/\bkey=/.test(m[4]),rssi:rssi?Number(rssi[1]):null,power:/\bpower_save=low_power\b/.test(m[4]),platform:null,fields:Object.create(null),invalid:false,started:false};
      records.push(current);continue;
    }
    if(!current||current.known||current.privateKey)continue;
    if(/^    Paste this into your YAML to register it:$/.test(line))continue;
    const p=/^  (cover|light|switch):$/.exec(line);
    if(p){if(current.platform||current.started)current.invalid=true;current.platform=p[1];continue}
    if(/^  - platform: home_io_control$/.test(line)){if(!current.platform||current.started)current.invalid=true;current.started=true;continue}
    const field=/^    ([a-z_]+): (.*)$/.exec(line);
    if(field&&current.started){
      const k=field[1];
      if(Object.hasOwn(current.fields,k)||!["name","io_device_id","io_device_type","io_subtype","io_model","low_power","battery","invert_position","dimmable"].includes(k)){current.invalid=true;continue}
      current.fields[k]=field[2];continue;
    }
    if(line.trim()&&current.platform)current.invalid=true;
  }
  if(records.length!==Number(head[1])||records.filter(r=>r.known).length!==Number(head[2])||new Set(records.map(r=>r.id)).size!==records.length)return fail("Rapport incomplet ou doublons détectés.");
  const devices=records.map(r=>{
    const item={id:r.id,known:r.known,rssi:r.rssi,subtype:r.subtype,status:"manual",draft:null};
    if(r.known){item.status="known";return item}
    if(r.privateKey){item.status="private-key";return item}
    if(!r.platform||!r.started||r.invalid)return item;
    const f=r.fields, type=/^"([a-z0-9_]+)"$/.exec(f.io_device_type??"")?.[1];
    if(!type||IMPORT_CODES[type]!==r.typeCode||f.io_device_id!=='"'+r.id+'"'||f.io_subtype!==String(r.subtype)||!Object.hasOwn(f,"name"))return item;
    const flags={};
    for(const k of ["low_power","battery","invert_position","dimmable"]){if(Object.hasOwn(f,k)){if(f[k]!=="true")return item;flags[k]=true}}
    if(r.power&&!flags.low_power)return item;
    const originalName=decodeImportName(f.name),draft={id:r.id,platform:r.platform,type,subtype:r.subtype,name:originalName??"Appareil "+r.id,flags};
    if(Object.hasOwn(f,"io_model"))draft.model=f.io_model;
    if(!validDraft(draft))return item;
    item.status="draft";item.draft=draft;item.needsName=originalName===null;return item;
  });
  return {devices,error:null,truncated};
}
export function generateDeviceYaml(drafts){
  if(!Array.isArray(drafts)||drafts.length>24||drafts.some(d=>!validDraft(d))||new Set(drafts.map(d=>d.id)).size!==drafts.length||new Set(drafts.map(d=>normalizeName(d.name))).size!==drafts.length)return null;
  const lines=[];
  for(const platform of Object.keys(IMPORT_TYPES)){
    const list=drafts.filter(d=>d.platform===platform);
    if(!list.length)continue;
    lines.push(platform+":");
    for(const d of list){
      lines.push("  - platform: home_io_control","    name: "+JSON.stringify(d.name),'    io_device_id: "'+d.id+'"','    io_device_type: "'+d.type+'"',"    io_subtype: "+d.subtype);
      if(d.model)lines.push("    io_model: "+d.model);
      for(const k of IMPORT_FLAGS[platform])if(d.flags[k])lines.push("    "+k+": true");
    }
  }
  return lines.length?lines.join("\n")+"\n":"";
}


export const RADIO_FIELDS=Object.freeze([
  {key:"rssi",domain:"sensor",suffix:"RSSI",label:"Signal radio IO",unit:"dBm"},
  {key:"contact",domain:"sensor",suffix:"Last Contact",label:"Âge du dernier contact",unit:"s"},
  {key:"failures",domain:"sensor",suffix:"Exchange Failures",label:"Échanges sans réponse valide",unit:"count"},
  {key:"unconfirmed",domain:"sensor",suffix:"Unconfirmed Exchanges",label:"Échanges sans confirmation finale",unit:"count"},
  {key:"issue",domain:"text_sensor",suffix:"Active Issue",label:"Problème actif",unit:"issue"},
  {key:"source",domain:"text_sensor",suffix:"Last Command Source",label:"Dernière source de commande",unit:"source"},
  {key:"controller",domain:"text_sensor",suffix:"Last Commanded By",label:"Dernier contrôleur",unit:"controller"}
].map(Object.freeze));
function radioNames(e){const p=entityParts(e?.id);return p?[...new Set([normalizeName(p.name),normalizeName(e.name)].filter(Boolean))]:[]}
export function radioMetric(e){
  const p=entityParts(e?.id);if(!p||category(e)!=="diagnostic"||systemField(e))return null;
  const matches=[];
  for(const field of RADIO_FIELDS){
    if(p.domain!==field.domain)continue;
    const suffix=" "+normalizeName(field.suffix);
    for(const name of radioNames(e))if(name.endsWith(suffix)&&name.length>suffix.length)matches.push({field,stem:name.slice(0,-suffix.length)});
  }
  if(!matches.length||matches.some(m=>m.field.key!==matches[0].field.key))return null;
  return {field:matches[0].field,stems:[...new Set(matches.map(m=>m.stem))],device:p.device};
}
// Never infer an association from a substring, a different device namespace or an ambiguous name.
export function groupRadioDiagnostics(entities){
  if(!Array.isArray(entities))return {groups:[],unmatched:0};
  const parents=entities.filter(e=>e&&category(e)==="equipment").map(e=>({id:e.id,name:e.name||entityParts(e.id).name,device:entityParts(e.id).device,names:radioNames(e),fields:Object.create(null),ambiguous:new Set()}));
  let unmatched=0;
  for(const e of entities){
    if(!e)continue;
    const m=radioMetric(e);if(!m)continue;
    const candidates=parents.filter(p=>p.device===m.device&&p.names.some(n=>m.stems.includes(n)));
    if(candidates.length!==1){unmatched++;continue}
    const p=candidates[0],k=m.field.key;
    if(p.ambiguous.has(k)){unmatched++;continue}
    if(Object.hasOwn(p.fields,k)){delete p.fields[k];p.ambiguous.add(k);unmatched+=2;continue}
    p.fields[k]=e;
  }
  return {groups:parents.filter(p=>Object.keys(p.fields).length||p.ambiguous.size),unmatched};
}
export function radioValue(field,e,online=true){
  if(!online||!field||!e)return null;
  const v=e.value??e.state;
  if(field.unit==="issue"){
    if(typeof v!=="string")return null;
    if(v==="")return "Aucun problème actif signalé";
    return /^[A-Z][A-Z0-9_]{0,63}$/.test(v)&&v!=="UNKNOWN"&&v!=="UNAVAILABLE"?translateState(v):null;
  }
  if(field.unit==="source"){
    if(typeof v!=="string"||!(/^[a-z_]{1,40}\(0x[0-9a-f]{2}\)$/i.test(v)))return null;
    return v;
  }
  if(field.unit==="controller"){
    if(typeof v!=="string"||!(/^[0-9a-f]{6}(?: \(this hub\)| \(this device\))?$/i.test(v)))return null;
    return v.replace(" (this hub)"," (cette passerelle)").replace(" (this device)"," (cet appareil)");
  }
  if(typeof v!=="number"&&typeof v!=="string")return null;
  if(typeof v==="string"){
    const re=field.unit==="dBm"?/^-?\d+(?:\.\d+)?(?:\s*dBm)?$/:field.unit==="s"?/^\d+(?:\.\d+)?(?:\s*s)?$/:/^\d+(?:\.0+)?$/;
    if(!re.test(v.trim()))return null;
  }
  const n=typeof v==="number"?v:parseFloat(v);
  if(!Number.isFinite(n)||Math.abs(n)>Number.MAX_SAFE_INTEGER)return null;
  if(field.unit==="dBm")return n>=-200&&n<=0?n:null;
  if(n<0||(field.unit==="count"&&!Number.isSafeInteger(n)))return null;
  return n;
}
export function formatRadioValue(field,e,online=true){
  const v=radioValue(field,e,online);
  if(v===null)return "—";
  if(typeof v==="string")return v;
  if(field.unit==="s"){
    const s=Math.floor(v);
    if(s>=86400)return Math.floor(s/86400)+" j "+Math.floor(s%86400/3600)+" h";
    if(s>=3600)return Math.floor(s/3600)+" h "+Math.floor(s%3600/60)+" min";
    if(s>=60)return Math.floor(s/60)+" min "+s%60+" s";
    return s+" s";
  }
  return v.toLocaleString("fr-FR",{maximumFractionDigits:1})+(field.unit==="dBm"?" dBm":"");
}
// Diagnostic snapshot: no raw entity names, identifiers, addresses, text or commands.
export function buildDiagnosticReport(entities,online,metadataAvailable,uptime){
  const all=Array.isArray(entities)?entities:[];
  const cleanNumber=(v,min,max)=>typeof v==="number"&&Number.isFinite(v)&&v>=min&&v<=max?Math.round(v*10)/10:null;
  const report={schema:1,web_version:"1.0.0-rc.21",connected:online===true,metadata_available:online===true&&metadataAvailable===true,device_count:null,uptime_seconds:null,system:{},radio:[]};
  if(online!==true)return report;
  report.device_count=all.filter(e=>e&&category(e)==="equipment").length;
  report.uptime_seconds=cleanNumber(uptime,0,Number.MAX_SAFE_INTEGER);
  for(const [key,min,max] of [["heap",0,100000000],["minHeap",0,100000000],["block",0,100000000],["fragmentation",0,100],["loop",0,1000000],["wifi",-200,0]]){
    const matches=all.filter(e=>systemField(e)?.key===key);
    const raw=matches.length===1?(matches[0].value??matches[0].state):null;
    const value=typeof raw==="string"&&/^-?\d+(?:\.\d+)?(?:\s*(?:B|%|ms|dBm))?$/.test(raw.trim())?parseFloat(raw):raw;
    report.system[key]=cleanNumber(value,min,max);
  }
  const {groups,unmatched}=groupRadioDiagnostics(all);
  report.unmatched_radio_metrics=unmatched;
  report.radio=groups.map((g,i)=>{
    const metrics={index:i+1};
    for(const key of ["rssi","contact","failures","unconfirmed"]){
      const f=RADIO_FIELDS.find(f=>f.key===key);
      metrics[key]=g.ambiguous.has(key)?null:cleanNumber(radioValue(f,g.fields[key]),key==="rssi"?-200:0,key==="rssi"?0:Number.MAX_SAFE_INTEGER);
    }
    return metrics;
  });
  return report;
}
export function radioIssueAdvice(e,online=true){
  if(!online||!e)return null;
  const v=e.value??e.state;
  const messages={
    BAD_MAC:"Authentification refusée. Vérifier la configuration IO en privé, sans afficher ni modifier la clé ici.",
    LIMITATION_BY_WIND:"Protection vent active : respecter la protection du moteur.",
    LIMITATION_BY_RAIN:"Protection pluie active : respecter la protection du moteur.",
    THERMAL_PROTECTION:"Protection thermique : attendre selon les consignes du fabricant.",
    RADIO_STOPPED_RESPONDING:"Défaut radio signalé. Vérifier la passerelle et les journaux locaux.",
    EXECUTION_ERROR:"Erreur de mouvement signalée. Vérifier physiquement l’appareil avant toute nouvelle commande.",
    NODE_WAITING_FOR_POWER:"Appareil en attente d’alimentation.",
    NOT_EXECUTING:"Commande non exécutée dans les conditions actuelles."
  };
  return typeof v==="string"&&Object.hasOwn(messages,v)?messages[v]:null;
}



const COVER_CLASSES=Object.freeze({
  roller_shutter:"shutter",dual_roller_shutter:"shutter",swinging_shutter:"shutter",
  gate_opener:"gate",garage_opener:"garage",rolling_door_opener:"door",window_opener:"window",sliding_window:"window",
  interior_venetian_blind:"blind",exterior_venetian_blind:"blind",louvre_blind:"blind",
  vertical_interior_blind:"shade",curtain_track:"curtain",horizontal_awning:"awning",vertical_exterior_awning:"awning"
});
const ACCESS_CLASSES=new Set(["gate","garage","door","window"]);
// RC.18: metadata are not public ESPHome entities. This authenticated local snapshot
// is the only source accepted by the browser for command eligibility and evidence.
export function isLocalMetadataMarker(id){
  const p=entityParts(id);
  return !!p&&p.domain==="text_sensor"&&/(?: HIOC (?:Cover|Load) Kind)$/.test(p.name);
}
export function parseLocalMetadata(payload){
  if(!payload||payload.schema!==1||!Array.isArray(payload.entries)||payload.entries.length>64)return null;
  const ids=new Set(),entries=[];
  for(const e of payload.entries){
    if(!e||!isLocalMetadataMarker(e.id)||new TextEncoder().encode(e.id).length>272||
       /[\u0000-\u001f\u007f]/.test(e.id)||ids.has(e.id)||typeof e.state!=="string"||e.state.length>240)return null;
    const split=splitEvidence(e.state);
    if(!split)return null;
    const cover=e.id.endsWith(" HIOC Cover Kind");
    if(cover?!/^hioc-cover-v[23]:[a-z_]+:(0|[1-9]\d?):[a-z_]+:(group|solo):(pending|seen|conflict):(unknown|moving|closed|not_closed)$/.test(split.kind):
      !/^hioc-load-v1:(light|on_off_switch):(0|[1-9]\d?):(pending|seen|conflict)$/.test(split.kind))return null;
    if(cover&&split.kind.startsWith("hioc-cover-v3:")&&!split.kind.startsWith("hioc-cover-v3:gate_opener:58:gate:solo:"))return null;
    if(!split.kind.includes(":seen")&&split.evidence!==null)return null;
    ids.add(e.id);entries.push({id:e.id,state:e.state,value:e.state});
  }
  return entries;
}
export function coverKindMarkerId(e){
  const p=entityParts(e?.id);
  if(!p||p.domain!=="cover")return null;
  return "text_sensor/"+(p.device?p.device+"/":"")+p.name+" HIOC Cover Kind";
}
export function splitEvidence(value){
  if(typeof value!=="string"||value.length>240)return null;
  const parts=value.split("|");
  if(parts.length===1)return {kind:value,evidence:null};
  if(parts.length!==2||!parts[1])return null;
  const m=/^(0|[1-9]\d{0,9}):(0|[1-9]\d{0,9}):(0|[1-9]\d{0,2}):(0|[1-9]\d{0,4}):(0|[1-9]\d{0,4})$/.exec(parts[1]);
  if(!m)return null;
  const [stamp,errorAt,code,timeouts,unconfirmed]=m.slice(1).map(Number);
  if(stamp>0xffffffff||errorAt>0xffffffff||code>255||timeouts>65535||unconfirmed>65535)return null;
  return {kind:parts[0],evidence:{stamp,errorAt,code,timeouts,unconfirmed}};
}
export function coverMetadata(e,entities){
  const id=coverKindMarkerId(e);
  if(!id||!Array.isArray(entities)||entities.filter(x=>x?.id===e.id).length!==1)return null;
  const markers=entities.filter(x=>x?.id===id);
  if(markers.length!==1)return null;
  const marker=markers[0],value=marker.value??marker.state;
  if(typeof value!=="string"||(marker.value!==undefined&&marker.state!==undefined&&marker.value!==marker.state))return null;
  const split=splitEvidence(value);
  if(!split)return null;
  const m=/^hioc-cover-v[23]:([a-z_]+):(0|[1-9]\d?):([a-z_]+):(group|solo):(pending|seen|conflict):(unknown|moving|closed|not_closed)$/.exec(split.kind);
  if(!m||Number(m[2])>63||!Object.hasOwn(COVER_CLASSES,m[1])||COVER_CLASSES[m[1]]!==m[3])return null;
  if(e.device_class!==undefined&&e.device_class!==m[3])return null;
  if(m[5]!=="seen"&&(m[6]!=="unknown"||split.evidence!==null))return null;
  if(m[4]==="group"&&(m[1]!=="roller_shutter"||Number(m[2])!==0||m[3]!=="shutter"))return null;
  const pedestrianVerified=split.kind.startsWith("hioc-cover-v3:");
  if(pedestrianVerified&&(m[1]!=="gate_opener"||m[2]!=="58"||m[3]!=="gate"||m[4]!=="solo"))return null;
  return {type:m[1],subtype:Number(m[2]),klass:m[3],group:m[4]==="group",status:m[5],observation:m[6],evidence:split.evidence,pedestrianVerified};
}
export function isAccessCover(e,entities){
  const m=coverMetadata(e,entities);
  return !!m&&ACCESS_CLASSES.has(m.klass);
}
export function groupEligible(e,entities){
  const m=coverMetadata(e,entities);
  return !!m&&m.type==="roller_shutter"&&m.subtype===0&&m.klass==="shutter"&&m.group===true&&m.status==="seen"&&category(e)==="equipment"&&!!localCommandPath(e,"stop");
}
export function groupCommandPath(e,action,entities,selected){
  return selected instanceof Set&&selected.has(e?.id)&&["open","close"].includes(action)&&groupEligible(e,entities)?localCommandPath(e,action,undefined,false,coverMetadata(e,entities)):null;
}
// Read the observed register fields, not the ESPHome discrete cover's assumed-state flag.
// A cached radio observation is NOT a fresh physical position or a command receipt.
export function accessState(e,online=true,metadata=null){
  if(!online||!e||!metadata||metadata.status!=="seen")return "État non confirmé";
  return {closed:"Fermé (dernière position reçue)",not_closed:"Non fermé (dernière position reçue)",moving:"Mouvement signalé",unknown:"Position inconnue"}[metadata.observation]??"État non confirmé";
}
export function loadKindMarkerId(e){
  const p=entityParts(e?.id);
  if(!p||!["light","switch"].includes(p.domain))return null;
  return "text_sensor/"+(p.device?p.device+"/":"")+p.name+" HIOC Load Kind";
}
export function loadMetadata(e,entities){
  const id=loadKindMarkerId(e);
  if(!id||!Array.isArray(entities)||entities.filter(x=>x?.id===e.id).length!==1||category(e)!=="equipment")return null;
  const markers=entities.filter(x=>x?.id===id);
  if(markers.length!==1)return null;
  const marker=markers[0],value=marker.value??marker.state;
  if(typeof value!=="string"||(marker.value!==undefined&&marker.state!==undefined&&marker.value!==marker.state))return null;
  const split=splitEvidence(value);
  if(!split)return null;
  const m=/^hioc-load-v1:(light|on_off_switch):(0|[1-9]\d?):seen$/.exec(split.kind);
  return m&&Number(m[2])<=63&&m[1]===(entityParts(e.id).domain==="light"?"light":"on_off_switch")?{evidence:split.evidence}:null;
}
export function loadEligible(e,entities){return loadMetadata(e,entities)!==null}
export function evidenceFor(e,entities){
  return coverMetadata(e,entities)?.evidence??loadMetadata(e,entities)?.evidence??null;
}
// Uptime is seconds (SSE ping), device status stamp is uint32 milliseconds.
// Refuse ambiguous ages after a millis() wrap rather than invent a recent report.
export function statusAge(stamp,uptimeSeconds){
  if(!Number.isInteger(stamp)||stamp<=0||stamp>0xffffffff||!Number.isFinite(uptimeSeconds)||uptimeSeconds<0||uptimeSeconds*1000>=0x100000000)return null;
  const difference=uptimeSeconds*1000-stamp;
  return difference < -1000?null:Math.max(0,Math.floor(difference/1000));
}
export function evidenceChanges(before,after){
  if(!before||!after)return {status:false,error:false,timeout:false,unconfirmed:false};
  // Comparisons only: no inferred counter delta across resets/wrap and no command correlation.
  return {status:after.stamp!==0&&after.stamp!==before.stamp,
    error:after.errorAt!==0&&after.errorAt!==before.errorAt&&after.code!==0,
    timeout:after.timeouts!==before.timeouts,unconfirmed:after.unconfirmed!==before.unconfirmed};
}
export function trackingText(record,now,epoch,online){
  if(!record)return "";
  const http={sending:"Envoi HTTP…",accepted:"HTTP accepté",uncertain:"HTTP non confirmé"}[record.http]??"HTTP inconnu";
  const evidence=[];
  if(record.flags.status)evidence.push("nouveau statut observé");
  if(record.flags.error)evidence.push("nouveau refus IO observé");
  if(record.flags.timeout)evidence.push("compteur sans réponse modifié");
  if(record.flags.unconfirmed)evidence.push("compteur sans confirmation modifié");
  const ended=record.epoch!==epoch||!online||now>=record.until;
  return http+" · "+(evidence.length?evidence.join(", ")+" (non corrélé à la commande)":!record.baseline?"télémétrie initiale absente":ended?"aucune nouvelle preuve radio observée":"observation radio en cours")+(ended?" · suivi clos":"")+" · exécution non confirmée";
}
export function validatedMovement(metadata){
  return !!metadata&&metadata.status==="seen"&&Object.hasOwn(COVER_CLASSES,metadata.type)&&COVER_CLASSES[metadata.type]===metadata.klass;
}

export function explicitPosition(e){
  if(!e||entityParts(e.id)?.domain!=="cover"||!Object.hasOwn(e,"position"))return null;
  const n=e.position;
  return typeof n==="number"&&Number.isFinite(n)&&n>=0&&n<=1?Math.round(n*100):null;
}
export function localCommandPath(e,action,percent,authorized=false,metadata=null){
  const p=entityParts(e?.id);
  if(!p||category(e)!=="equipment"||e.id.split("/").some(s=>/[\u0000-\u001f\u007f\\?#]/.test(s)))return null;
  const path="/"+e.id.split("/").map(encodeURIComponent).join("/");
  if(p.domain==="cover"){
    if(["open","close","stop"].includes(action))return action==="stop"||validatedMovement(metadata)?path+"/"+action:null;
    if(action==="position"&&validatedMovement(metadata)&&metadata.subtype!==58&&!ACCESS_CLASSES.has(metadata.klass)&&explicitPosition(e)!==null&&Number.isInteger(percent)&&percent>=0&&percent<=100)return path+"/set?position="+String(percent/100);
    return null;
  }
  if(authorized===true&&metadata?.loadVerified===true&&["light","switch"].includes(p.domain)&&["turn_on","turn_off"].includes(action))return path+"/"+action;
  return null;
}
// Only the existing generated button of the same cover, never an arbitrary button ID.
// The fresh closed indication is a conservative UI prerequisite, not a physical safety proof.
export function pedestrianCommandPath(e,entities,uptimeSeconds){
  const m=coverMetadata(e,entities),p=entityParts(e?.id);
  if(!p||!validatedMovement(m)||!m.pedestrianVerified||m.observation!=="closed"||
     (e.current_operation!==undefined&&e.current_operation!=="IDLE")||
     !localCommandPath(e,"open",undefined,false,m))return null;
  const age=statusAge(m.evidence?.stamp,uptimeSeconds);
  if(age===null||age>120)return null;
  return "/"+["button",...(p.device?[p.device]:[]),p.name+" Pedestrian Position"].map(encodeURIComponent).join("/")+"/press";
}
export function groupCoverTargets(entities,selected){
  if(!Array.isArray(entities)||!(selected instanceof Set))return [];
  return entities.filter(e=>selected.has(e?.id)&&groupEligible(e,entities));
}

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
.controls{display:flex;flex-wrap:wrap;gap:7px;margin-top:12px}button{font:inherit;font-weight:600;cursor:pointer;padding:9px 11px;background:var(--soft);color:var(--ink);border:1px solid var(--line);border-radius:9px}button.primary{background:var(--accent);border-color:var(--accent);color:var(--panel)}button:disabled{opacity:.45;cursor:not-allowed}button:focus-visible,input:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.notice{color:var(--sub);font-size:13px;min-height:22px;margin-top:10px}.empty{padding:18px;border:1px dashed var(--line);border-radius:12px;color:var(--sub);grid-column:1/-1}.hioc footer{margin-top:24px;border-top:1px solid var(--line);padding-top:12px}.stale{opacity:.68}
.hioc [hidden]{display:none!important}.nav{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0 20px}.nav button[aria-current="page"]{background:var(--accent);color:var(--panel)}.system-note{margin:12px 0 20px}.system-grid .tile strong{font-size:clamp(17px,2.4vw,25px)}
.migration-step{margin:9px 0;padding:13px;border:1px solid var(--line);border-radius:11px;background:var(--panel)}.migration-step.current{border-color:var(--accent)}.migration-step p{margin:7px 0 0}.migration-step label{display:flex;gap:8px;align-items:flex-start;margin-top:12px}.migration-step input{margin-top:5px}.migration-info{border-left:3px solid var(--accent);padding:10px 12px;background:var(--panel);margin-bottom:16px}.migration-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px}
.manager-input{width:100%;min-height:120px;padding:12px;border:1px solid var(--line);border-radius:10px;background:var(--panel);color:var(--ink);font:13px/1.5 monospace;resize:vertical}.manager-row{padding:12px;border:1px solid var(--line);border-radius:10px;margin:8px 0;background:var(--panel)}.manager-row input[type=text]{width:100%;padding:8px;margin:8px 0;background:var(--panel);color:var(--ink);border:1px solid var(--line);border-radius:8px;font:inherit}.manager-row label{display:block}.manager-row p{margin:4px 0}.manager-error{color:var(--warn)}
.radio-metrics{margin:12px 0 0}.radio-metrics div{display:flex;justify-content:space-between;align-items:baseline;gap:12px;border-bottom:1px solid var(--line);padding:7px 0}.radio-metrics dt{font-size:12px;color:var(--sub);flex:1}.radio-metrics dd{margin:0;text-align:right;font-size:13px;font-weight:650;overflow-wrap:anywhere;max-width:55%}.radio-advice{font-size:13px;color:var(--warn);margin-top:12px}
.control-note{display:block;font-size:12px;color:var(--sub);margin-top:10px}.control-note input{margin-right:7px}.position-control{margin:12px 0}.position-control input{width:100%;accent-color:var(--accent)}.position-control p{margin:3px 0}.position-control button{margin-top:5px}
.access-card{border:1px solid var(--line);border-radius:14px;padding:15px;background:var(--panel)}.access-card .kind{letter-spacing:.04em}.access-graphic{display:block;width:100%;height:100px;margin:12px auto;color:var(--accent)}.access-graphic svg{width:100%;height:100%}.access-card h3{margin:4px 0}.access-card .controls{margin-top:12px}
 .add-entry{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:17px 19px;margin-bottom:16px;border:1px solid var(--line);border-radius:15px;background:var(--panel)}.add-entry p{margin:4px 0 0}.wizard{border:1px solid var(--line);border-radius:16px;padding:clamp(15px,3vw,26px);background:var(--panel);margin:12px 0 22px}.wizard h2{margin:0 0 6px;font-size:23px}.wizard h3{margin:0 0 5px}.wizard-routes{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr));gap:10px;margin:17px 0}.wizard-route{display:flex;flex-direction:column;align-items:flex-start;text-align:left;gap:6px;min-height:110px;padding:15px;background:var(--panel);border-radius:12px}.wizard-route[aria-pressed=true]{border:2px solid var(--accent);background:var(--soft);padding:14px}.wizard-route strong{font-size:15px}.wizard-route span{font-size:13px;font-weight:400;color:var(--sub)}.wizard-progress{display:flex;gap:5px;flex-wrap:wrap;margin:15px 0 18px;font-size:12px;color:var(--sub)}.wizard-progress span{padding:6px 9px;border-radius:20px;border:1px solid var(--line)}.wizard-progress [aria-current=step]{background:var(--soft);color:var(--accent);font-weight:750;border-color:var(--accent)}.wizard-step{padding:13px 0;border-top:1px solid var(--line)}.wizard-step p{margin:5px 0;font-size:14px;overflow-wrap:anywhere}.wizard-note{padding:12px;background:var(--soft);border-radius:10px;margin:12px 0;font-size:13px}.wizard-actions{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-top:16px}.wizard-actions button{min-height:40px}.manager-result{display:flex;justify-content:space-between;align-items:start;gap:10px;flex-wrap:wrap}.manager-result p{margin:4px 0}.manager-row .badge-state{font-size:12px;font-weight:650;color:var(--ok);background:var(--soft);padding:3px 8px;border-radius:20px}.manager-row .badge-state.review{color:var(--warn)}
.mode-bar{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 15px;border:1px solid var(--line);border-radius:13px;background:var(--panel)}.mode-bar strong,.mode-bar span{display:block}.mode-switch{display:flex;gap:4px;padding:4px;border-radius:12px;background:var(--bg)}.mode-switch button{border:0;background:transparent;min-width:80px}.mode-switch button[aria-pressed=true]{background:var(--accent);color:var(--panel)}.hioc[data-mode=simple] .pro-only{display:none!important}.hioc[data-mode=simple] .summary{grid-template-columns:1fr}.hioc[data-mode=simple] .summary .tile{grid-column:auto}.hioc[data-mode=simple] .nav button{padding:10px 15px}.hioc[data-mode=simple] .device .controls button{flex:1;min-height:44px}.setup-routes .wizard-route{min-height:118px}.wizard-step ol{padding-left:22px}.wizard-step li{margin:8px 0}.pro-tools{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr));gap:10px;margin:12px 0}.pro-tools .wizard-route{min-height:90px}.pro-report{margin-top:20px}.pro-report textarea{margin-top:10px}.pro-report h3{margin-bottom:5px}
@media(max-width:550px){.mode-bar{align-items:flex-start;flex-direction:column}.mode-switch{width:100%}.mode-switch button{flex:1}.add-entry{align-items:flex-start;flex-direction:column}.add-entry button,.wizard-actions button{width:100%}.hioc{padding:16px 12px}.summary{grid-template-columns:1fr 1fr}.summary .tile:last-child{grid-column:1/-1}.device{padding:13px}}
`;
const labels={cover:"Volet / store",light:"Éclairage",climate:"Chauffage",water_heater:"Chauffe-eau",switch:"Interrupteur",lock:"Serrure",fan:"Ventilation",valve:"Vanne",sensor:"Capteur",binary_sensor:"État",text_sensor:"Diagnostic"};
function node(tag,cls,text){const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el}
function mount(){
  document.documentElement.lang="fr";document.title="Home IO Control • Passerelle locale";
  const style=node("style");style.textContent=CSS;document.head.append(style);
  const root=node("main","hioc");
  // Static template only. All data from the device enters through textContent.
  root.innerHTML='<header><div><div class="eyebrow">Passerelle io-homecontrol</div><h1>Home IO Control</h1><p class="muted">Votre domotique, en local</p></div><div id="hioc-status" class="status" role="status">Connexion…</div></header><div class="mode-bar" role="group" aria-label="Niveau de l’interface"><div><strong>Mode d’utilisation</strong><span class="muted" id="hioc-mode-help">Les fonctions essentielles pour votre maison.</span></div><div class="mode-switch"><button id="hioc-mode-simple" type="button" aria-pressed="true">Simple</button><button id="hioc-mode-pro" type="button" aria-pressed="false">Avancé</button></div></div><nav class="nav" aria-label="Navigation"><button type="button" data-page="overview" aria-current="page">Accueil</button><button type="button" data-page="equipment">Équipements</button><button type="button" data-page="add">Ajouter un appareil</button><button type="button" data-page="setup">Première installation</button><button type="button" data-page="access">Portails et accès</button><button type="button" data-page="diagnostics" class="pro-only">Diagnostics</button><button type="button" data-page="radio" class="pro-only">Radio IO</button><button type="button" data-page="commands" class="pro-only">Commandes</button><button type="button" data-page="system" class="pro-only">Système</button><button type="button" data-page="migration" class="pro-only">Migration</button><button type="button" data-page="manager" class="pro-only">Configuration</button><button type="button" data-page="pro" class="pro-only">Outils avancés</button></nav><section id="hioc-summary" class="summary" aria-label="Résumé"><div class="tile"><span class="muted">Équipements visibles</span><strong id="hioc-count">—</strong></div><div class="tile pro-only"><span class="muted">Diagnostics visibles</span><strong id="hioc-diags">—</strong></div><div class="tile pro-only"><span class="muted">Durée de fonctionnement</span><strong id="hioc-uptime">—</strong></div></section><div id="hioc-toolbar" class="toolbar"><input id="hioc-search" type="search" aria-label="Rechercher un équipement" placeholder="Rechercher un appareil"><button id="hioc-reconnect" type="button">Reconnecter</button></div><p id="hioc-notice" class="notice" role="status">En attente des données ESPHome.</p><section id="hioc-equipment-page"><h2>Équipements</h2><div class="add-entry"><div><h3>Un nouvel appareil io-homecontrol ?</h3><p class="muted">Laissez-vous guider, sans changer les appareils déjà installés.</p></div><button id="hioc-start-add" class="primary" type="button">+ Ajouter un appareil</button></div><p class="muted pro-only">Les groupes sont réservés aux volets roulants de sous-type 0 dont le type déclaré est cohérent et qui ont été vus par la radio depuis le démarrage. Aucun portail, garage, fenêtre ou type inconnu ne peut être sélectionné. Les commandes HTTP acceptées ne prouvent pas le mouvement.</p><div id="hioc-group" class="migration-info pro-only"><strong>Groupe temporaire</strong><p id="hioc-group-count" class="muted">0 volet sélectionné</p><div class="controls"><button id="hioc-group-open" type="button">Ouvrir la sélection</button><button id="hioc-group-close" type="button">Fermer la sélection</button><button id="hioc-group-stop" type="button">Interrompre la série</button><button id="hioc-group-clear" type="button">Vider la sélection</button></div><p id="hioc-group-result" role="status" class="muted"></p><p class="muted">Interrompre la série empêche les prochains envois ; cela n’arrête pas un moteur déjà en mouvement. Utiliser Arrêter sur son appareil.</p></div><section id="hioc-devices" class="cards"></section></section><section id="hioc-access-page" hidden><h2>Portails et accès</h2><p class="migration-info">Commandes individuelles uniquement, hors des groupes de volets. Garder la zone de mouvement dégagée et les protections du fabricant actives. Les états publiés ne sont pas une preuve de position physique. Ouverture piétonne disponible uniquement pour les portails explicitement vérifiés dans le YAML et récemment signalés fermés. Éclairage dédié à vérifier séparément.</p><div id="hioc-access" class="cards"></div></section><section id="hioc-diagnostics-page"><h2>Diagnostics et capteurs</h2><section id="hioc-diagnostics" class="cards"></section></section><section id="hioc-radio-page" hidden><h2>Qualité des communications IO</h2><p class="migration-info">Mesures des entités natives effectivement publiées. Activer les diagnostics souhaités dans Home Assistant si disponibles. Le dernier contact est un âge publié, pas une heure ni une preuve de disponibilité. Aucun sondage radio supplémentaire ni taux de réussite calculé. Les compteurs peuvent repartir à zéro après redémarrage.</p><div id="hioc-radio-summary" class="muted" role="status"></div><div id="hioc-radio" class="cards"></div><p class="muted">Un compteur sans confirmation peut être normal pour certains appareils. Les défauts de protection ne sont pas nécessairement des défauts de la passerelle. Vérifier les retours réels et les journaux privés.</p></section><section id="hioc-commands-page" hidden><h2>Suivi des commandes</h2><p class="migration-info">Journal de cette session (32 requêtes au maximum). Les nouveaux statuts et compteurs radio sont des observations de l’appareil, pas des accusés liés à une commande. Aucun sondage ni réessai automatique. Vérifier le mouvement réel.</p><div id="hioc-commands"></div></section><section id="hioc-system-page" hidden><h2>État de la passerelle</h2><p class="muted system-note">Mesures réelles publiées par ESPHome, actualisées périodiquement. La RAM disponible correspond au tas libre, pas au pourcentage de RAM utilisé lors de la compilation.</p><div id="hioc-system" class="cards system-grid"></div><p class="muted system-note">Aucune commande système ni donnée de clé IO sur cette page. Signal Wi-Fi et signal radio IO sont deux mesures distinctes.</p><h2>Versions et mises à jour</h2><p class="migration-info">Module web 1.0.0-rc.21 (candidat). La version déclarée du firmware est affichée ci-dessus lorsqu’elle est publiée. Pour rechercher une version, utiliser scripts/check_io_updates.py sur un ordinateur de confiance. Aucun accès Internet ni téléchargement de firmware par cette interface. Mettre à jour et revenir en arrière via ESPHome OTA natif, après sauvegarde et validation. Ne jamais flasher un firmware CI.</p><h2>Assistant d’installation</h2><p class="migration-info">La rc.12 fournit scripts/install_io.py sur ordinateur : préparation locale des profils, des fichiers et des secrets dans un dossier neuf. Ne jamais saisir de secret dans cette interface. La migration, la validation ESPHome et le flash restent manuels.</p><h2>Sauvegarde de la passerelle</h2><p class="migration-info">La rc.6 fournit un outil local de sauvegarde chiffrée sur ordinateur : scripts/io_backup.py. Conserver les fichiers ESPHome et les secrets sur un stockage protégé. Aucun import de clé ni de sauvegarde par HTTP. La passerelle ne peut pas vérifier ici l’existence ou la fraîcheur d’une sauvegarde.</p></section><section id="hioc-migration-page" hidden><h2>Remplacer TaHoma</h2><p class="migration-info">Assistant de préparation et de contrôle manuel. Aucune clé à saisir, aucun journal lu et aucune commande radio déclenchée par cette page. Les étapes cochées ne prouvent pas la réussite matérielle. La progression n’est gardée que dans cette page ouverte.</p><div id="hioc-migration"></div></section><section id="hioc-setup-page" hidden><div class="wizard"><h2>Première installation</h2><p class="muted">Choisissez votre situation. Vous n’avez pas besoin de connaître les clés IO.</p><div class="wizard-routes setup-routes"><button type="button" class="wizard-route" id="hioc-setup-new"><strong>Je n’ai pas de TaHoma</strong><span>Je veux créer ma propre installation, avec des appareils neufs ou sur télécommande.</span></button><button type="button" class="wizard-route" id="hioc-setup-migrate"><strong>Je possède déjà une TaHoma</strong><span>Je veux conserver mes appareils et migrer ma clé IO.</span></button></div><article id="hioc-setup-details" class="wizard-step" hidden><h3 id="hioc-setup-title"></h3><div id="hioc-setup-text"></div><button id="hioc-setup-next" type="button" class="primary">Continuer</button></article><p class="wizard-note">Sur un ordinateur Windows, le fichier Demarrer_installation_Windows.cmd ouvre un assistant privé qui prépare les profils et les clés. Il ne flashe pas la carte. Si cette passerelle fonctionne déjà, conservez toujours son YAML et son identité.</p></div></section><section id="hioc-pro-page" hidden><h2>Outils avancés</h2><p class="muted">Inspection locale et configuration manuelle. Les mêmes protections radio restent actives.</p><div class="pro-tools" id="hioc-pro-tools"></div><section class="wizard pro-report"><h3>Rapport de diagnostic anonymisé</h3><p class="muted">Crée un instantané des mesures numériques disponibles. Pas de noms, d’adresses IP, d’identifiants radio, de clés, de journaux ni de contenu YAML. Relisez le rapport avant de le partager.</p><div class="controls"><button type="button" id="hioc-pro-generate" class="primary">Générer le rapport</button><button type="button" id="hioc-pro-copy" disabled>Copier le rapport</button><button type="button" id="hioc-pro-clear">Effacer</button></div><textarea class="manager-input" id="hioc-pro-report" readonly aria-label="Rapport de diagnostic anonymisé" rows="9"></textarea><p class="notice" role="status" id="hioc-pro-status">Aucune donnée exportée.</p></section></section><section id="hioc-add-page" hidden><div id="hioc-wizard" class="wizard"></div></section><section id="hioc-manager-page" hidden><div id="hioc-manager-guided" hidden class="wizard-note"><strong>Étape Importer et nommer les appareils</strong><p>Collez le rapport du scan ci-dessous, puis sélectionnez uniquement les nouveaux appareils que vous reconnaissez.</p><button id="hioc-return-add" type="button">Revoir les étapes du guide</button></div><h2>Ajouter les appareils détectés</h2><p class="migration-info">Importer uniquement le champ message du résultat Scan Paired Devices obtenu dans Home Assistant. Ne jamais coller les journaux ni les clés. Analyse locale, sans transmission ni stockage persistant. Volets, lumières et interrupteurs uniquement pour cette version.</p><label for="hioc-report">Rapport de découverte expurgé</label><textarea id="hioc-report" class="manager-input" autocomplete="off" spellcheck="false" maxlength="65536" placeholder="Roll-call: ..."></textarea><div class="controls"><button type="button" id="hioc-import">Analyser le rapport</button><button type="button" id="hioc-clear-manager">Effacer</button></div><p id="hioc-import-status" class="notice" role="status"></p><div id="hioc-drafts"></div><h3>Étape finale — Installer dans ESPHome</h3><p class="muted">Ce brouillon ne modifie pas le firmware. Sauvegarder le YAML existant, ajouter les nouveaux éléments sous les sections existantes (cover, light ou switch), sans doubler une section ou un identifiant. Valider dans ESPHome, compiler, installer en OTA native, puis vérifier chaque commande et son retour d’état dans Home Assistant.</p><textarea id="hioc-export" class="manager-input" readonly spellcheck="false" aria-label="Configuration générée"></textarea><button type="button" id="hioc-select-export" class="primary">Copier le YAML</button><p id="hioc-copy-status" class="muted" role="status"></p></section><footer class="muted">Réseau local uniquement · Les états sont ceux publiés par ESPHome (ils peuvent être estimés en 1W). Aucun journal ni secret affiché. La configuration et l’appairage restent dans ESPHome / Home Assistant.</footer>';
  document.body.replaceChildren(root);
  const $=id=>root.querySelector("#hioc-"+id);
  const entities=new Map();let es=null,connected=false,lastEvent=0,uptime=null,scheduled=null,page="overview",migration=0;let imported=[],addRoute=null,addStep=1,guidedImport=false,mode="simple",guideIndex=0,setupChoice=null;const pending=new Set(),checking=new Map(),selectedCovers=new Set(),authorizedPower=new Set(),positionDrafts=new Map();let batch=null,connectionEpoch=0,uptimeAt=0;const commandLog=[],cardCaches=new WeakMap(),sectionKeys=new WeakMap();
  const notice=t=>{$("notice").textContent=t};
  function active(){return connected&&performance.now()-lastEvent<35000}
  let metadataRequest=null,metadataAt=null,metadataFailed=false;
  function clearMetadata(){
    metadataAt=null;
    for(const id of entities.keys())if(isLocalMetadataMarker(id))entities.delete(id);
    pruneGroupSelection();schedule();
  }
  function resetMetadata(){
    const request=metadataRequest;metadataRequest=null;request?.controller.abort();
    metadataFailed=false;clearMetadata();
  }
  async function refreshMetadata(){
    if(!active())return false;
    if(metadataRequest)return metadataRequest.promise;
    const epoch=connectionEpoch,controller=new AbortController(),request={controller,promise:null};
    metadataRequest=request;
    request.promise=(async()=>{
      const timeout=setTimeout(()=>controller.abort(),3000);
      try{
        const response=await fetch("/hioc/metadata",{method:"GET",credentials:"same-origin",signal:controller.signal,cache:"no-store",redirect:"error"});
        if(!response.ok)throw new Error("metadata HTTP");
        const body=await response.text();
        if(body.length>120000)throw new Error("metadata size");
        const data=parseLocalMetadata(JSON.parse(body));
        if(!data)throw new Error("metadata format");
        if(epoch!==connectionEpoch||metadataRequest!==request||!active())return false;
        // Replace atomically. Missing or conflicting markers must not leave an old authorization.
        for(const id of entities.keys())if(isLocalMetadataMarker(id))entities.delete(id);
        for(const entry of data)entities.set(entry.id,entry);
        metadataAt=performance.now();metadataFailed=false;
        for(const entry of data)observeEvidence(entry.id);
        pruneGroupSelection();schedule();return true;
      }catch{
        if(epoch===connectionEpoch&&metadataRequest===request){metadataFailed=true;clearMetadata()}
        return false;
      }finally{
        clearTimeout(timeout);
        if(metadataRequest===request)metadataRequest=null;
      }
    })();
    return request.promise;
  }

  function currentUptime(){return uptime===null?null:uptime+Math.max(0,(performance.now()-uptimeAt)/1000)}
  function schedule(){if(scheduled===null)scheduled=setTimeout(()=>{scheduled=null;render()},180)}
  function fmtUptime(n){if(!Number.isFinite(n)||n<0)return "—";const h=Math.floor(n/3600),m=Math.floor(n%3600/60);return h>=24?Math.floor(h/24)+" j "+h%24+" h":h+" h "+m+" min"}
  function stateText(e){if(!active())return "Données périmées";const p=entityParts(e.id);if(p.domain==="cover"){const v=positionPercent(e);return v===null?translateState(e.state):v+" %"}return translateState(e.state??e.value)}
  function makeCard(e,all=[...entities.values()]){
    const p=entityParts(e.id),box=node("article","device");box.append(node("div","kind",labels[p.domain]??p.domain),node("h3","",e.name||p.name));
    if(p.device)box.append(node("p","muted",p.device));
    box.append(node("div","value",p.domain==="cover"&&!validatedMovement(coverMetadata(e,all))?"État non confirmé":stateText(e)));
    const online=active(),busy=pending.has(e.id)||!!batch;
    function control(action,label,disabled=false){
      const b=node("button","",label);b.type="button";b.disabled=disabled;
      b.addEventListener("click",()=>send(e.id,action));return b;
    }
    if(category(e)==="equipment"&&p.domain==="cover"){
      const metadata=coverMetadata(e,all);
      const v=online&&validatedMovement(metadata)&&metadata.subtype!==58&&!ACCESS_CLASSES.has(metadata.klass)?explicitPosition(e):null;
      if(v!==null){const bar=node("div","bar"),fill=node("span");fill.style.width=v+"%";bar.setAttribute("role","progressbar");bar.setAttribute("aria-label","Position publiée");bar.setAttribute("aria-valuenow",String(v));bar.setAttribute("aria-valuemin","0");bar.setAttribute("aria-valuemax","100");bar.append(fill);box.append(bar)}
      if(online&&validatedMovement(metadata))box.append(node("p","muted",translateState(e.current_operation??e.state)));
      const controls=node("div","controls");
      for(const [action,label] of [["open","Ouvrir"],["stop","Arrêter"],["close","Fermer"]]){
        // Stop is always available on a connected card, including during a batch.
        controls.append(control(action,label,!online||(action!=="stop"&&(busy||!validatedMovement(metadata)))));
      }
      box.append(controls);
      if(v!==null){
        const field=node("div","position-control"),target=node("input"),out=node("p","muted");
        target.type="range";target.min="0";target.max="100";target.step="1";target.value=String(positionDrafts.get(e.id)??v);target.disabled=!online||busy;
        target.setAttribute("aria-label","Position cible de "+p.name);
        out.textContent="Cible : "+target.value+" % ouvert";
        target.addEventListener("input",()=>{positionDrafts.set(e.id,Number(target.value));out.textContent="Cible : "+target.value+" % ouvert"});
        const apply=node("button","","Appliquer la position");apply.type="button";apply.disabled=!online||busy;
        apply.addEventListener("click",()=>send(e.id,"position",Number(target.value)));
        field.append(out,target,apply);box.append(field);
      }
      if(groupEligible(e,all)){
        const label=node("label","control-note pro-only"),check=node("input");check.type="checkbox";check.checked=selectedCovers.has(e.id);check.disabled=!online||!!batch;
        check.addEventListener("change",()=>{
          if(check.checked){
            if(active()&&!batch&&groupEligible(entities.get(e.id),[...entities.values()])&&window.confirm("Confirmer que "+p.name+" est bien un volet roulant et que son mouvement groupé est sûr."))selectedCovers.add(e.id);
            else check.checked=false;
          }else selectedCovers.delete(e.id);
          renderGroupControls();
        });
        label.append(check,node("span","","Inclure dans le groupe de volets"));box.append(label);
      }else box.append(node("p","control-note pro-only","Hors groupe : type, contact ou autorisation YAML non vérifiés."));
      if(!validatedMovement(metadata))box.append(node("p","radio-advice","Type IO non vérifié : mouvement bloqué dans ce tableau de bord. Arrêt individuel possible."));
    }else if(category(e)==="equipment"&&["light","switch"].includes(p.domain)&&loadEligible(e,all)){
      const label=node("label","control-note"),check=node("input");check.type="checkbox";check.checked=authorizedPower.has(e.id);check.disabled=!online||busy;
      check.addEventListener("change",()=>{if(check.checked){if(active()&&loadEligible(entities.get(e.id),[...entities.values()])&&window.confirm("Confirmer que "+p.name+" est un éclairage ou interrupteur de charge ordinaire, pas une fonction technique, de sécurité ou d’appairage."))authorizedPower.add(e.id);else check.checked=false}else authorizedPower.delete(e.id);schedule()});
      label.append(check,node("span","","Autoriser le pilotage de cette charge (session)"));box.append(label);
      if(authorizedPower.has(e.id)){
        const controls=node("div","controls");controls.append(control("turn_on","Allumer",!online||busy),control("turn_off","Éteindre",!online||busy));box.append(controls);
      }
    }else if(["light","switch"].includes(p.domain))box.append(node("p","control-note","Lecture seule : charge non autorisée dans le YAML ou contact non vérifié."));
    appendTracking(box,e.id);
    return box
  }
  function pedestrianPath(e,all){
    const path=pedestrianCommandPath(e,all,currentUptime());
    if(!path)return null;
    const record=commandLog.find(r=>r.id===e.id&&r.action==="Ouverture piétonne"&&r.epoch===connectionEpoch);
    if(record&&performance.now()<record.until&&record.baseline?.stamp===coverMetadata(e,all)?.evidence?.stamp)return null;
    return path;
  }
  function makeAccessCard(e,all,online,group){
    const p=entityParts(e.id),m=coverMetadata(e,all),box=node("article","access-card");
    const label={gate:"Portail",garage:"Porte de garage",door:"Porte",window:"Fenêtre"}[m?.klass]??"Accès";
    box.append(node("div","kind",label),node("h3","",e.name||p.name));
    if(p.device)box.append(node("p","muted",p.device));
    const graphic=node("div","access-graphic");
    graphic.innerHTML='<svg viewBox="0 0 240 90" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.5"><rect x="10" y="12" width="18" height="70" rx="2"/><rect x="212" y="12" width="18" height="70" rx="2"/><path d="M28 28L120 12 212 28V77H28Z M120 12V77 M28 51H212 M45 27V77 M64 24V77 M83 21V77 M102 17V77 M138 17V77 M157 21V77 M176 24V77 M195 27V77"/></g></svg>';
    if(m?.klass==="gate")box.append(graphic);
    const age=online?statusAge(m?.evidence?.stamp,currentUptime()):null;
    const stale=age===null||age>120;
    const shown=accessState(e,online,m);
    box.append(node("div","value",online&&stale&&shown!=="État non confirmé"?"Observation non récente : "+shown:shown),node("p","muted","Commande individuelle · Aucun groupe de volets"));
    box.append(node("p","muted",age===null?"Âge du statut radio inconnu":age>120?"Statut ancien (plus de 2 min)":"Statut radio reçu il y a moins de 2 min"));
    if(m?.status==="conflict")box.append(node("p","radio-advice","Type déclaré incohérent avec le registre. Vérifier la configuration."));
    const controls=node("div","controls");
    for(const [action,label] of [["open","Ouvrir"],["stop","Arrêter"],["close","Fermer"]]){
      const b=node("button","",label);b.type="button";
      b.disabled=!online||(action!=="stop"&&(!validatedMovement(m)||pending.has(e.id)||!!batch));
      b.addEventListener("click",()=>send(e.id,action));controls.append(b);
    }
    if(m?.pedestrianVerified){
      const b=node("button","","Ouvrir en mode piéton");b.type="button";
      b.disabled=!online||pending.has(e.id)||!!batch||!pedestrianPath(e,all);
      b.addEventListener("click",()=>send(e.id,"pedestrian"));controls.append(b);
    }
    box.append(controls);

    for(const f of RADIO_FIELDS.filter(f=>["rssi","contact","issue"].includes(f.key))){
      box.append(node("p","muted",f.label+" : "+formatRadioValue(f,group?.fields[f.key],online)));
    }
    const advice=radioIssueAdvice(group?.fields.issue,online);
    if(advice)box.append(node("p","radio-advice",advice));
    if(m?.pedestrianVerified)box.append(node("p","control-note","Mode piéton : ouverture d’un vantail selon la motorisation. Disponible uniquement avec un statut fermé récent. La fermeture reste gérée par le portail."));
    box.append(node("p","control-note","Aucun curseur de position."));
    appendTracking(box,e.id);
    return box;
  }
  // Reconcile visible cards; unchanged cards retain identity and input focus.
  function reconcile(el,items,empty,keyFor,make){
    let previous=cardCaches.get(el)??new Map(),next=new Map();
    if(!items.length){
      if(previous.size||el.children.length!==1||el.firstElementChild.textContent!==empty)el.replaceChildren(node("p","empty",empty));
      cardCaches.set(el,next);return;
    }
    let at=el.firstChild;
    for(const e of items){
      const key=keyFor(e),cached=previous.get(e.id);
      const item=cached?.key===key?cached.node:make(e);
      if(item!==at)el.insertBefore(item,at);
      at=item.nextSibling;
      next.set(e.id,{key,node:item});
    }
    const keep=new Set([...next.values()].map(entry=>entry.node));
    for(const child of [...el.children])if(!keep.has(child))child.remove();
    cardCaches.set(el,next);
  }
  function trackLine(id){
    const r=commandLog.find(x=>x.id===id);
    return r?trackingText(r,performance.now(),connectionEpoch,active()):"";
  }
  function appendTracking(box,id){
    const t=trackLine(id);if(t)box.append(node("p","control-note",t));
  }
  function cardKey(e,all,online){
    return JSON.stringify([e,online,!!batch,pending.has(e.id),selectedCovers.has(e.id),authorizedPower.has(e.id),
      coverMetadata(e,all),loadMetadata(e,all),trackLine(e.id)]);
  }
  function renderGroup(el,items,empty,all,online){
    reconcile(el,items,empty,e=>cardKey(e,all,online),e=>makeCard(e,all));
  }
  function renderAccess(items,all,online,q){
    const byId=new Map(groupRadioDiagnostics(all).groups.map(g=>[g.id,g]));
    const ageKey=e=>{const a=statusAge(coverMetadata(e,all)?.evidence?.stamp,currentUptime());return a===null?"unknown":a>120?"stale":"recent"};
    reconcile($("access"),items,q?"Aucun accès correspondant.":"Aucun accès identifié. Déclarer le type et sous-type réellement détectés dans ESPHome.",
      e=>JSON.stringify([cardKey(e,all,online),ageKey(e),!!pedestrianPath(e,all),byId.get(e.id)?.fields]),e=>makeAccessCard(e,all,online,byId.get(e.id)));
  }
  function renderCommands(){
    const el=$("commands"),now=performance.now(),online=active();
    const lines=commandLog.map(r=>[r.name,r.action,trackingText(r,now,connectionEpoch,online)]);
    const key=JSON.stringify(lines);
    if(sectionKeys.get(el)===key)return;
    const f=document.createDocumentFragment();
    for(const [name,action,detail] of lines){const item=node("article","migration-step");item.append(node("h3","",name+" · "+action),node("p","muted",detail));f.append(item)}
    if(!lines.length)f.append(node("p","empty","Aucune commande envoyée dans cette session."));
    el.replaceChildren(f);sectionKeys.set(el,key);
  }
  function renderSystem(all,online){
    const tiles=document.createDocumentFragment();
    for(const field of [{key:"uptime",label:"Durée de fonctionnement"},...SYSTEM_FIELDS]){
      const tile=node("div","tile");
      const entity=all.find(e=>systemField(e)?.key===field.key);
      const value=online?(field.key==="uptime"?fmtUptime(uptime):formatSystemValue(field,entity)):"—";
      tile.append(node("span","muted",field.label),node("strong","",value));tiles.append(tile);
    }
    $("system").replaceChildren(tiles);
  }
  function renderMigration(){
    const area=$("migration"),content=document.createDocumentFragment(),n=migrationProgress(migration);
    content.append(node("p","muted",n+" / "+MIGRATION_STEPS.length+" étapes déclarées par vous"));
    MIGRATION_STEPS.forEach((step,i)=>{
      const item=node("article","migration-step"+(i===n?" current":""));
      item.append(node("h3","",(i+1)+". "+step.title),node("p","muted",i<n?"Déclarée effectuée":i===n?"Étape actuelle":"À effectuer"));
      if(i===n){
        item.append(node("p","",step.description));
        const label=node("label"),check=node("input");check.type="checkbox";
        label.append(check,node("span","","Je confirme avoir effectué et vérifié cette étape."));
        const b=node("button","","Confirmer et continuer");b.type="button";b.disabled=true;
        check.addEventListener("change",()=>{b.disabled=!check.checked});
        b.addEventListener("click",()=>{if(check.checked&&migration===i){migration=migrationTransition(migration,"confirm");renderMigration()}});
        const actions=node("div","migration-actions");actions.append(b);item.append(label,actions);
      }
      content.append(item);
    });
    if(n===MIGRATION_STEPS.length)content.append(node("p","migration-info","Checklist terminée selon vos confirmations. Le firmware ne certifie pas l’autonomie réelle. Conserver une sauvegarde et le retour arrière."));
    const actions=node("div","migration-actions");
    for(const [action,label] of [["back","Étape précédente"],["reset","Recommencer"]]){
      const b=node("button","",label);b.type="button";b.disabled=n===0;
      b.addEventListener("click",()=>{migration=migrationTransition(migration,action);renderMigration()});actions.append(b);
    }content.append(actions);area.replaceChildren(content);
  }
  const advancedPages=new Set(["diagnostics","radio","commands","system","pro"]);
  function setMode(next){
    if(next!=="simple"&&next!=="advanced")return;
    if(next==="simple"){
      if(batch)batch.cancelled=true;
      selectedCovers.clear();
      $("pro-report").value="";$("pro-copy").disabled=true;$("pro-status").textContent="Aucune donnée exportée.";
    }
    mode=next;root.dataset.mode=mode;
    $("mode-simple").setAttribute("aria-pressed",String(mode==="simple"));
    $("mode-pro").setAttribute("aria-pressed",String(mode==="advanced"));
    $("mode-help").textContent=mode==="simple"?"Les fonctions essentielles pour votre maison.":"Diagnostics, groupes de volets et configuration technique.";
    if(mode==="simple"&&(advancedPages.has(page)||page==="manager"&&!guidedImport))navigate("overview");
    else if(page==="add"){renderAddWizard();render()}
    else render();
  }
  function selectSetup(choice){
    setupChoice=choice;
    $("setup-new").setAttribute("aria-pressed",String(choice==="new"));
    $("setup-migrate").setAttribute("aria-pressed",String(choice==="migration"));
    $("setup-details").hidden=false;
    $("setup-title").textContent=choice==="new"?"Créer ma propre installation IO":"Migrer mon installation TaHoma";
    const list=node("ol");
    const steps=choice==="new"?[
      "Pour une Heltec neuve, l’assistant Windows prépare votre Wi-Fi et génère une identité et une clé IO uniques. Aucune récupération TaHoma.",
      "Installez le profil privé appairage dans ESPHome et conservez ses secrets. Si cette passerelle est déjà installée, ne régénérez rien.",
      "Associez un seul équipement IO compatible à la fois avec sa notice et Discover & Pair dans Home Assistant.",
      "Récupérez le résultat du scan, remettez le profil quotidien et importez le rapport pour nommer vos appareils."
    ]:[
      "Gardez la TaHoma et les télécommandes. Inventoriez les appareils et sauvegardez votre configuration.",
      "Suivez le parcours de migration privée via ESPHome : aucune clé ne doit être saisie dans ce site.",
      "Après vérification, retournez au profil quotidien et importez le rapport des appareils."
    ];
    for(const step of steps)list.append(node("li","",step));
    $("setup-text").replaceChildren(list);
    $("setup-next").textContent=choice==="new"?"Ajouter mon premier appareil":"Ouvrir le guide de migration";
  }
  function navigate(target){if(mode==="simple"&&advancedPages.has(target))return;page=target;if(page==="migration")renderMigration();if(page==="add")renderAddWizard();render();if(page==="add")$("wizard").querySelector("h2")?.focus()}
  function renderAddWizard(){
    const area=$("wizard"),route=addDeviceRoute(addRoute);const f=document.createDocumentFragment(),title=node("h2","","Ajouter un appareil");
    title.tabIndex=-1;f.append(title,node("p","muted","Un assistant pas à pas pour votre passerelle locale, sans réinitialisation ni manipulation de clé dans le navigateur."));
    const progress=node("div","wizard-progress");
    for(const [i,label] of [[1,"1. Situation"],[2,"2. Préparer et détecter"],[3,"3. Importer et installer"]]){
      const item=node("span","",label);if(i===addStep)item.setAttribute("aria-current","step");progress.append(item);
    }
    f.append(progress);
    if(addStep===1||!route){
      const prompt=node("h3","","Dans quelle situation se trouve votre appareil ?");f.append(prompt);
      const routes=node("div","wizard-routes");
      for(const r of ADD_DEVICE_ROUTES){
        const b=node("button","wizard-route");b.type="button";b.setAttribute("aria-pressed",String(r.id===addRoute));b.append(node("strong","",r.title),node("span","",r.description));
        b.addEventListener("click",()=>{addRoute=r.id;guideIndex=0;renderAddWizard();area.querySelector('[aria-pressed="true"]')?.focus()});routes.append(b);
      }
      f.append(routes,node("p","wizard-note","Un appareil RTS n’est pas un appareil IO. Si vous avez un doute, identifiez d’abord son modèle. Aucun appairage n'est déclenché depuis cette interface."));
      const actions=node("div","wizard-actions"),next=node("button","primary","Continuer");next.type="button";next.disabled=!route;
      next.addEventListener("click",()=>{if(addDeviceRoute(addRoute)){addStep=2;guideIndex=0;renderAddWizard();area.querySelector("h2")?.focus()}});const resume=node("button","","J’ai déjà le résultat du scan");resume.type="button";resume.addEventListener("click",()=>{guidedImport=true;navigate("manager");$("report").focus()});actions.append(next,resume);f.append(actions);
    }else{
      f.append(node("h3","",route.title),node("p","muted",route.description));
      route.steps.forEach((step,i)=>{if(mode==="simple"&&i!==guideIndex)return;const a=node("article","wizard-step");a.append(node("h3","",mode==="simple"?"Étape "+(i+1)+" sur "+route.steps.length+" · "+step.title:(i+1)+". "+step.title),node("p","",step.description));f.append(a)});
      if(route.id==="new")f.append(node("p","wizard-note","Cette phase nécessite un profil privé ESPHome temporaire. Affichez ou conservez les instructions avant de désactiver le site web. Aucun flash ni appairage n’est lancé ici."));
      const keep=node("details","wizard-step"),summary=node("summary","","Conserver les instructions hors ligne");
      const instructions=node("textarea","manager-input");instructions.readOnly=true;instructions.rows=5;instructions.value=formatAddDeviceGuide(route.id);instructions.setAttribute("aria-label","Instructions du parcours à conserver");
      const select=node("button","","Sélectionner les instructions");select.type="button";
      select.addEventListener("click",()=>{instructions.focus();instructions.select()});
      keep.append(summary,node("p","muted","Copiez ce texte dans un document local pour retrouver les étapes même lorsque l’interface web est arrêtée."),instructions,select);f.append(keep);
      const more=mode==="simple"&&guideIndex<route.steps.length-1;
      const actions=node("div","wizard-actions"),back=node("button","","Retour"),next=node("button","primary",more?"Étape suivante":route.destination==="import"?"J’ai récupéré le rapport":route.destination==="migration"?"Ouvrir le guide de migration":"Choisir une autre situation");
      for(const b of [back,next])b.type="button";
      back.addEventListener("click",()=>{if(mode==="simple"&&guideIndex>0)guideIndex--;else addStep=1;renderAddWizard();area.querySelector("h2")?.focus()});
      next.addEventListener("click",()=>{if(more){guideIndex++;renderAddWizard();area.querySelector("h2")?.focus();return}if(route.destination==="import"){guidedImport=true;navigate("manager");$("report").focus()}else if(route.destination==="migration")navigate("migration");else{addRoute=null;addStep=1;renderAddWizard();area.querySelector("h2")?.focus()}});
      actions.append(back,next);f.append(actions);
    }
    area.replaceChildren(f);
  }
  function updateExport(){
    const drafts=imported.filter(r=>r.selected&&r.draft).map(r=>r.draft);
    const yaml=generateDeviceYaml(drafts);
    $("export").value=yaml??"";$("copy-status").textContent="";
    $("select-export").disabled=!yaml;
    $("import-status").textContent=yaml===null?"Vérifier les noms : noms invalides ou doublons.":drafts.length+" équipement(s) sélectionné(s). Vérifier avant installation.";
  }
  function renderDrafts(){
    const f=document.createDocumentFragment();
    for(const r of imported){
      const item=node("article","manager-row");
      const heading=node("div","manager-result"),detail=node("div"),status=node("span","badge-state"+(r.draft?"":" review"),r.draft?"À ajouter":r.status==="known"?"Déjà configuré":"À vérifier");
      detail.append(node("h3","",r.draft?deviceTypeLabel(r.draft.type):"Appareil "+r.id),node("p","muted pro-only","ID "+r.id+" · Signal IO "+(r.rssi===null?"non mesuré":r.rssi+" dBm")));
      heading.append(detail,status);item.append(heading);
      if(!r.draft){
        item.append(node("p","muted",r.status==="known"?"Déjà configuré — ne pas ajouter une seconde fois.":r.status==="private-key"?"Clé propre à cet équipement — traitement privé manuel nécessaire.":"Configuration manuelle nécessaire (type ou options non pris en charge)."));
      }else{
        const check=node("input");check.type="checkbox";check.checked=r.selected;
        const label=node("label");label.append(check,node("span",""," Ajouter cet appareil"));
        const name=node("input");name.type="text";name.maxLength=80;name.value=r.draft.name;name.autocomplete="off";name.setAttribute("aria-label","Nom pour "+r.id);
        if(r.needsName)item.append(node("p","muted","Nom proposé générique : choisir un nom explicite."));
        const nameLabel=node("label","muted","Nom dans Home Assistant");
        name.id="hioc-draft-"+r.id;nameLabel.htmlFor=name.id;
        const technical=node("details","pro-only");technical.append(node("summary","muted","Détails techniques"),node("p","muted","Type "+r.draft.type+" · sous-type "+r.subtype+" · "+r.draft.platform));
        item.append(label,nameLabel,name,technical);
        check.addEventListener("change",()=>{r.selected=check.checked;updateExport()});
        name.addEventListener("input",()=>{r.draft.name=name.value;updateExport()});
      }f.append(item);
    }
    $("drafts").replaceChildren(f);updateExport();
  }
  function renderRadio(all,online,q){
    const {groups,unmatched}=groupRadioDiagnostics(all);
    const f=document.createDocumentFragment();
    const filtered=groups.filter(g=>[g.name,g.id].some(v=>String(v).toLocaleLowerCase("fr").includes(q))).sort((a,b)=>a.name.localeCompare(b.name,"fr"));
    $("radio-summary").textContent=online?groups.length+" appareil(s) avec diagnostics associés · "+unmatched+" mesure(s) non rattachée(s) ou ambiguë(s).":"Flux local déconnecté : mesures masquées.";
    for(const g of filtered){
      const card=node("article","device");
      card.append(node("h3","",g.name),node("p","muted","Diagnostics associés par nom et espace appareil"));
      const dl=node("dl","radio-metrics");
      for(const field of RADIO_FIELDS){
        const row=node("div");row.append(node("dt","",field.label),node("dd","",g.ambiguous.has(field.key)?"Ambigu":formatRadioValue(field,g.fields[field.key],online)));dl.append(row);
      }
      card.append(dl);
      const advice=radioIssueAdvice(g.fields.issue,online);
      if(advice)card.append(node("p","radio-advice",advice));
      f.append(card);
    }
    if(!filtered.length)f.append(node("p","empty",q?"Aucun appareil correspondant.":"Aucun diagnostic radio associé. Vérifier la publication des entités RSSI, Last Contact et Exchange Failures. Les mesures non rattachées restent dans Diagnostics."));
    $("radio").replaceChildren(f);
  }
  function showPage(){
    for(const b of root.querySelectorAll("nav button[data-page]")){
      if(b.dataset.page===page)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current");
    }
    $("summary").hidden=page!=="overview";$("toolbar").hidden=page==="system"||page==="migration"||page==="manager"||page==="commands"||page==="add"||page==="setup"||page==="pro";
    $("equipment-page").hidden=page!=="overview"&&page!=="equipment";$("access-page").hidden=page!=="access";
    $("diagnostics-page").hidden=(mode!=="advanced"||page!=="overview")&&page!=="diagnostics";
    $("commands-page").hidden=page!=="commands";$("radio-page").hidden=page!=="radio";$("system-page").hidden=page!=="system";$("migration-page").hidden=page!=="migration";$("manager-page").hidden=page!=="manager";$("add-page").hidden=page!=="add";$("manager-guided").hidden=!guidedImport;$("setup-page").hidden=page!=="setup";$("pro-page").hidden=page!=="pro";
  }
  function render(){
    const online=active();$("status").textContent=online?("Connecté en local"+(metadataFailed?" · Métadonnées indisponibles":"")):"Déconnecté / données en attente";$("status").classList.toggle("online",online);
    const all=[...entities.values()], eq=all.filter(e=>category(e)==="equipment"),access=eq.filter(e=>isAccessCover(e,all)),ordinary=eq.filter(e=>!isAccessCover(e,all)),diag=all.filter(e=>category(e)==="diagnostic"&&!systemField(e)&&!isLocalMetadataMarker(e.id));
    $("count").textContent=online?String(eq.length):"—";$("diags").textContent=online?String(diag.length):"—";$("uptime").textContent=online?fmtUptime(uptime):"—";
    const q=$("search").value.trim().toLocaleLowerCase("fr");const match=e=>[e.name,e.id,e.state].some(v=>String(v??"").toLocaleLowerCase("fr").includes(q));const sort=(a,b)=>String(a.name??a.id).localeCompare(String(b.name??b.id),"fr");
    for(const el of [$("devices"),$("diagnostics")])el.classList.toggle("stale",!online);
    renderGroupControls();
    if(page==="overview"||page==="equipment")renderGroup($("devices"),ordinary.filter(match).sort(sort),q?"Aucun résultat.":"Aucun équipement publié. Ajouter les appareils au YAML ESPHome.",all,online);
    if((mode==="advanced"&&page==="overview")||page==="diagnostics")renderGroup($("diagnostics"),diag.filter(match).sort(sort),q?"Aucun résultat.":"Aucun diagnostic publié pour le moment.",all,online);
    if(page==="access")renderAccess(access.filter(match).sort(sort),all,online,q);
    if(page==="system")renderSystem(all,online);
    if(page==="radio")renderRadio(all,online,q);
    if(page==="commands")renderCommands();
    showPage();
  }
  function pruneGroupSelection(){
    const all=[...entities.values()];
    for(const id of authorizedPower)if(!loadEligible(entities.get(id),all))authorizedPower.delete(id);
    for(const id of selectedCovers){
      if(!groupEligible(entities.get(id),all)){
        selectedCovers.delete(id);
        if(batch)batch.cancelled=true;
      }
    }
  }
  function renderGroupControls(){
    pruneGroupSelection();
    const n=groupCoverTargets([...entities.values()],selectedCovers).length;
    $("group-count").textContent=n+" volet(s) sélectionné(s) (même hors filtre de recherche)";
    for(const action of ["open","close"])$("group-"+action).disabled=!active()||!n||n>12||!!batch||pending.size>0;
    $("group-stop").disabled=!batch||batch.cancelled;
    $("group-clear").disabled=!!batch||!n;
  }
  async function postCommand(path){
    const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),8000);
    try{
      const r=await fetch(path,{method:"POST",credentials:"same-origin",signal:controller.signal,cache:"no-store",redirect:"error"});
      return r.ok;
    }catch{return false}finally{clearTimeout(timeout)}
  }
  async function trackedPost(id,action,path){
    const now=performance.now(),epoch=connectionEpoch,entity=entities.get(id);
    const record={id,name:entity?.name||entityParts(id)?.name||id,
      action:({open:"Ouvrir",close:"Fermer",stop:"Arrêter",pedestrian:"Ouverture piétonne",position:"Positionner",turn_on:"Allumer",turn_off:"Éteindre"})[action]??action,
      baseline:evidenceFor(entity,[...entities.values()]),epoch,until:now+30000,http:"sending",
      flags:{status:false,error:false,timeout:false,unconfirmed:false}};
    commandLog.unshift(record);if(commandLog.length>32)commandLog.pop();schedule();
    const ok=await postCommand(path);
    record.http=ok?"accepted":"uncertain";schedule();return ok;
  }
  function observeEvidence(markerId){
    const now=performance.now();
    const relevant=commandLog.filter(r=>r.epoch===connectionEpoch&&now<r.until&&r.baseline);
    if(!active()||!relevant.length)return;
    const all=[...entities.values()];
    for(const r of relevant){
      const entity=entities.get(r.id);
      if(!entity||![coverKindMarkerId(entity),loadKindMarkerId(entity)].includes(markerId))continue;
      const after=evidenceFor(entity,all);
      if(!after)continue;
      const change=evidenceChanges(r.baseline,after);
      for(const field of Object.keys(change))r.flags[field] ||= change[field];
    }
  }
  async function send(id,action,percent){
    const commandPath=()=>{
      const entity=entities.get(id),all=[...entities.values()];
      if(action==="pedestrian")return pedestrianPath(entity,all);
      const metadata=coverMetadata(entity,all)??{loadVerified:loadEligible(entity,all)};
      return localCommandPath(entity,action,percent,authorizedPower.has(id),metadata);
    };
    const epoch=connectionEpoch;
    let path=commandPath();
    if(!path||!active()||((pending.has(id)||batch)&&action!=="stop"))return;
    if(action!=="stop"){
      const label={open:"Ouvrir",close:"Fermer",pedestrian:"Ouvrir en mode piéton (vérifier que la zone est dégagée)",position:"Positionner à "+percent+" % ouvert",turn_on:"Allumer",turn_off:"Éteindre"}[action];
      if(!window.confirm(label+" : "+entityParts(id).name+" ?"))return;
    }
    // A stop can cancel movement still waiting for its metadata check.
    if(action==="stop") {
      checking.delete(id);
    }else{
      const token={};
      pending.add(id);checking.set(id,token);schedule();
      let valid=false;
      try{
        valid=await refreshMetadata();
        if(checking.get(id)!==token)return;
        if(!valid){notice("Métadonnées locales indisponibles : commande non envoyée.");return}
      }finally{
        checking.delete(id);pending.delete(id);schedule();
      }
    }
    if(epoch!==connectionEpoch||!active()||!(path=commandPath())||((pending.has(id)||batch)&&action!=="stop"))return;
    // Stop cancels subsequent group dispatches. A separate stop request must
    // not clear a still-pending movement request's guard.
    if(action==="stop"&&batch)batch.cancelled=true;
    const wasPending=pending.has(id);
    if(wasPending&&action==="stop"){
      notice("Arrêt demandé ; vérifier le mouvement réel.");
      const ok=await trackedPost(id,action,path);
      notice(ok?"Arrêt accepté par ESPHome ; vérifier le moteur.":"Arrêt non confirmé ; utiliser la commande physique si nécessaire.");
      schedule();return;
    }
    pending.add(id);schedule();notice("Envoi de la commande…");
    try{
      const ok=await trackedPost(id,action,path);
      if(ok&&action==="position")positionDrafts.delete(id);
      notice(ok?"Requête acceptée par ESPHome. Vérifier le retour d’état réel.":"Requête non confirmée. Vérifier l’appareil avant de réessayer.");
    }finally{pending.delete(id);schedule()}
  }
  async function sendGroup(action){
    if(!["open","close"].includes(action)||batch||pending.size||!active())return;
    pruneGroupSelection();
    const targets=groupCoverTargets([...entities.values()],selectedCovers);
    if(!targets.length||targets.length>12)return;
    const names=targets.map(e=>e.name||entityParts(e.id).name);
    if(!window.confirm((action==="open"?"Ouvrir":"Fermer")+" les "+targets.length+" volets sélectionnés ?\n"+names.join("\n")+"\nVérifier que tous les mouvements sont sûrs."))return;
    if(!active()||batch||pending.size||targets.some(e=>!groupCommandPath(entities.get(e.id),action,[...entities.values()],selectedCovers)))return;
    const job={cancelled:false,epoch:connectionEpoch};batch=job;schedule();
    let accepted=0,failed=0;
    try{
      for(const e of targets){
        if(job.cancelled||!active()||job.epoch!==connectionEpoch)break;
        if(!(await refreshMetadata())||job.cancelled||!active()||job.epoch!==connectionEpoch)break;
        pruneGroupSelection();
        if(job.cancelled)break;
        const path=groupCommandPath(entities.get(e.id),action,[...entities.values()],selectedCovers);
        if(!path)break
        if(await trackedPost(e.id,action,path))accepted++;else{failed++;break}
        $("group-result").textContent=accepted+" requête(s) acceptée(s), "+failed+" non confirmée(s).";
        // Sequential HTTP calls, not simultaneous RF or movement confirmation.
        if(accepted+failed<targets.length&&!job.cancelled)await new Promise(resolve=>setTimeout(resolve,1500));
      }
    }finally{
      $("group-result").textContent=accepted+" acceptée(s) par ESPHome, "+failed+" non confirmée(s), "+(targets.length-accepted-failed)+" non envoyée(s). Vérifier les mouvements réels.";
      batch=null;schedule();
    }
  }
  function connect(){
    if(es)es.close();connectionEpoch++;if(batch)batch.cancelled=true;resetMetadata();selectedCovers.clear();authorizedPower.clear();positionDrafts.clear();connected=false;lastEvent=0;uptime=null;notice("Connexion au flux local…");schedule();
    const source=new EventSource("/events");es=source;
    source.onopen=()=>{if(es!==source)return;connectionEpoch++;if(batch)batch.cancelled=true;resetMetadata();entities.clear();selectedCovers.clear();authorizedPower.clear();positionDrafts.clear();uptime=null;uptimeAt=0;connected=true;lastEvent=performance.now();notice("Flux local connecté. Les états arrivent progressivement.");schedule();void refreshMetadata()};
    source.addEventListener("ping",event=>{if(es!==source)return;lastEvent=performance.now();try{const p=JSON.parse(event.data);if(Number.isFinite(p.uptime)&&p.uptime>=0){uptime=p.uptime;uptimeAt=performance.now()}}catch{}schedule()});
    source.addEventListener("state",event=>{if(es!==source)return;lastEvent=performance.now();try{const e=JSON.parse(event.data);if(isLocalMetadataMarker(e?.id))return;const previous=entities.get(e.id),next=mergeState(previous,e);if(next&&JSON.stringify(previous)!==JSON.stringify(next)){entities.set(e.id,next);observeEvidence(e.id);pruneGroupSelection()}}catch{}schedule()});
    source.onerror=()=>{if(es!==source)return;connectionEpoch++;if(batch)batch.cancelled=true;connected=false;resetMetadata();selectedCovers.clear();authorizedPower.clear();positionDrafts.clear();notice("Flux interrompu. Reconnexion automatique en cours ; les états affichés peuvent être périmés.");schedule()}
  }
  for(const b of root.querySelectorAll("nav button[data-page]"))b.addEventListener("click",()=>{if(b.dataset.page==="manager")guidedImport=false;navigate(b.dataset.page)});
  $("mode-simple").addEventListener("click",()=>setMode("simple"));
  $("mode-pro").addEventListener("click",()=>setMode("advanced"));
  $("setup-new").addEventListener("click",()=>selectSetup("new"));
  $("setup-migrate").addEventListener("click",()=>selectSetup("migration"));
  $("setup-next").addEventListener("click",()=>{if(setupChoice==="new"){addRoute="new";addStep=2;guideIndex=0;navigate("add")}else if(setupChoice==="migration")navigate("migration")});
  for(const [target,title,desc] of [
    ["radio","Radio IO","Signal, dernier contact, échanges en défaut"],
    ["commands","Commandes","Historique de la session et états observés"],
    ["diagnostics","Diagnostics","Entités et capteurs publiés"],
    ["system","Système","RAM, Wi-Fi, versions et sauvegarde"],
    ["manager","Configuration","Importer un scan et générer un brouillon YAML"]
  ]){
    const b=node("button","wizard-route");b.type="button";b.append(node("strong","",title),node("span","",desc));b.addEventListener("click",()=>{guidedImport=false;navigate(target)});$("pro-tools").append(b);
  }
  $("pro-generate").addEventListener("click",()=>{
    if(mode!=="advanced")return;
    $("pro-report").value=JSON.stringify(buildDiagnosticReport([...entities.values()],active(),!metadataFailed&&metadataAt!==null,uptime),null,2);
    $("pro-copy").disabled=false;$("pro-status").textContent="Instantané local créé. Relisez-le avant de le partager.";
  });
  $("pro-copy").addEventListener("click",async()=>{
    const field=$("pro-report"),value=field.value;if(mode!=="advanced"||!value)return;
    try{if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(value);if(field.value===value)$("pro-status").textContent="Rapport copié.";return}}catch{}
    if(field.value===value){field.focus();field.select();$("pro-status").textContent="Rapport sélectionné : Ctrl+C (Cmd+C sur Mac) ou Copier sur mobile."}
  });
  $("pro-clear").addEventListener("click",()=>{$("pro-report").value="";$("pro-copy").disabled=true;$("pro-status").textContent="Aucune donnée exportée."});
  $("start-add").addEventListener("click",()=>navigate("add"));
  $("return-add").addEventListener("click",()=>navigate("add"));
  $("import").addEventListener("click",()=>{
    const result=parseScanReport($("report").value);
    $("report").value="";
    imported=result.devices.map(r=>({...r,selected:false}));
    renderDrafts();
    if(result.error)$("import-status").textContent=result.error;
    else {
      const known=imported.filter(r=>r.status==="known").length,ready=imported.filter(r=>r.draft).length,review=imported.length-known-ready;
      $("import-status").textContent=imported.length===0?"Aucun appareil n’a répondu. Vérifiez la situation et consultez le guide (un moteur sur batterie peut rester silencieux).":
        known+" déjà configuré(s) · "+ready+" à ajouter · "+review+" à vérifier. "+(result.truncated?"Rapport tronqué : compléter l’inventaire par un autre scan. ":"")+(ready?"Sélectionner les nouveaux appareils reconnus.":"Aucun nouvel appareil pris en charge à exporter.");
    }
  });
  $("clear-manager").addEventListener("click",()=>{$("report").value="";imported=[];renderDrafts()});
  $("select-export").addEventListener("click",async()=>{
    const field=$("export"),yaml=field.value;if(!yaml)return;
    try{if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(yaml);if(field.value===yaml)$("copy-status").textContent="Configuration copiée. Ouvrir ESPHome pour l’intégrer.";return}}catch{}
    if(field.value===yaml){field.focus();field.select();$("copy-status").textContent="Configuration sélectionnée : appuyer sur Ctrl+C (Cmd+C sur Mac), ou utiliser Copier sur votre téléphone."}
  });
  $("select-export").disabled=true;
  for(const action of ["open","close"])$("group-"+action).addEventListener("click",()=>sendGroup(action));
  $("group-stop").addEventListener("click",()=>{if(batch){batch.cancelled=true;renderGroupControls()}});
  $("group-clear").addEventListener("click",()=>{if(!batch){selectedCovers.clear();schedule()}});
  $("search").addEventListener("input",schedule);$("reconnect").addEventListener("click",connect);window.addEventListener("pagehide",()=>{connected=false;connectionEpoch++;if(batch)batch.cancelled=true;resetMetadata();es?.close()});window.addEventListener("pageshow",e=>{if(e.persisted)connect()});
  setInterval(()=>{
    if(metadataAt!==null&&performance.now()-metadataAt>8000){metadataFailed=true;clearMetadata()}
    if(active()&&!document.hidden)void refreshMetadata();
  },3000);
  document.addEventListener("visibilitychange",()=>{if(!document.hidden&&active())void refreshMetadata()});
  setInterval(()=>{if(!active()&&connected){connected=false;notice("Flux sans réponse. Reconnexion…");connect()}else schedule()},5000);
  setMode("simple");connect()
}
if(typeof document!=="undefined"){if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mount,{once:true});else mount()}

