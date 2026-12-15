import test from "node:test";
import assert from "node:assert/strict";
import {entityParts, coverPath, positionPercent, translateState, category, mergeState, systemField, formatSystemValue, normalizeName, MIGRATION_STEPS, migrationProgress, migrationTransition, parseScanReport, generateDeviceYaml, validDeviceName} from "../../config/examples/io-web-dashboard.mjs";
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
