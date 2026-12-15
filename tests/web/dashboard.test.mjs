import test from "node:test";
import assert from "node:assert/strict";
import {entityParts, coverPath, positionPercent, translateState, category, mergeState, systemField, formatSystemValue, normalizeName, MIGRATION_STEPS, migrationProgress, migrationTransition} from "../../config/examples/io-web-dashboard.mjs";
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
