import test from "node:test";
import assert from "node:assert/strict";
import {entityParts, coverPath, positionPercent, translateState, category, mergeState} from "../../config/examples/io-web-dashboard.mjs";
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
