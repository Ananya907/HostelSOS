import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizePhone, validateContact, mapsLink, emergencyMessage, whatsappLink, defaults, removeContact, recordActivity } from '../src/domain.ts';

test('international phone number normalization', () => {
  assert.equal(normalizePhone('+91 98765-43210'), '+919876543210');
  assert.equal(normalizePhone('9876543210'), null);
  assert.equal(normalizePhone('+0123456789'), null);
  assert.equal(normalizePhone('+91 abc'), null);
  assert.equal(normalizePhone('+1234567890123456'), null);
});
test('contact validation', () => {
  assert.equal(validateContact('Warden', '+919876543210'), null);
  assert.ok(validateContact('  ', '+919876543210'));
  assert.ok(validateContact('Friend', '123'));
});
test('maps links use coordinates and reject impossible positions', () => {
  assert.equal(mapsLink(19.01234567, 72.1234567), 'https://www.google.com/maps/search/?api=1&query=19.012346%2C72.123457');
  assert.throws(() => mapsLink(91, 12));
  assert.throws(() => mapsLink(NaN, 12));
});
test('message says when location is unavailable or captured', () => {
  assert.match(emergencyMessage(), /location is currently unavailable/);
  assert.match(emergencyMessage('map-link'), /location when I prepared this message: map-link/);
});
test('WhatsApp link encodes user text and normalizes destination', () => {
  assert.equal(whatsappLink('+91 98765 43210', 'Help & call me'), 'https://wa.me/919876543210?text=Help%20%26%20call%20me');
  assert.throws(() => whatsappLink('123', 'help'));
});
test('deleting active contact selects next contact or clears selection', () => {
  const a = { id: 'a', name: 'A', phone: '+919876543210' };
  const b = { id: 'b', name: 'B', phone: '+919876543211' };
  const state = { ...defaults, contacts: [a, b], primaryId: 'a' };
  assert.equal(removeContact(state, 'a').primaryId, 'b');
  assert.equal(removeContact(removeContact(state, 'a'), 'b').primaryId, null);
  assert.equal(state.contacts.length, 2);
});
test('activity is newest-first and limited to 50 entries', () => {
  let state = defaults;
  for (let i = 0; i < 55; i++) {
    state = recordActivity(state, { id: String(i), date: '2026-12-20', label: 'Test', detail: '', demo: true });
  }
  assert.equal(state.activity.length, 50);
  assert.equal(state.activity[0].id, '54');
  assert.equal(state.activity[49].id, '5');
  assert.equal(defaults.activity.length, 0);
});

import { validateMessage, mapEmbedUrl, contactPayload, decodeContacts, toPublicPreferences, MAX_CONTACTS, DEFAULT_MESSAGE } from '../src/domain.ts';

test('custom alert message is validated and kept separate from GPS link', () => {
  assert.equal(validateMessage('Please call me.'), null);
  assert.ok(validateMessage(''));
  assert.ok(validateMessage('x'.repeat(181)));
  assert.equal(emergencyMessage('map-link','  Please call me.  '),'Please call me.\n\nMy location when I prepared this message: map-link');
  assert.ok(emergencyMessage(undefined,'  ').startsWith(DEFAULT_MESSAGE));
});
test('map viewer uses fixed provider, encoded coordinates, bounded valid positions', () => {
  const link=mapEmbedUrl(19.076,72.8777);
  assert.ok(link.startsWith('https://www.openstreetmap.org/export/embed.html?'));
  assert.match(link,/marker=19.076000%2C72.877700/);
  assert.equal(mapEmbedUrl(86,10),null);
  assert.equal(mapEmbedUrl(NaN,10),null);
  assert.equal(mapEmbedUrl(0,180),null);
});
test('only non-sensitive settings are included in ordinary storage', () => {
  const prefs={...defaults,contacts:[{id:'a',name:'Private name',phone:'+12025550101'}],primaryId:'a',message:'Private message',onboarded:true};
  const json=JSON.stringify(toPublicPreferences(prefs));
  assert.ok(!json.includes('Private'));
  assert.ok(!json.includes('+12025550101'));
  assert.ok(!json.includes('primaryId'));
  assert.equal(decodeContacts(contactPayload(prefs)).contacts[0].name,'Private name');
});
test('secure contact records reject invalid or oversized data', () => {
  assert.throws(()=>decodeContacts(JSON.stringify({contacts:[{id:'a',name:'X',phone:'123'}]})));
  assert.throws(()=>decodeContacts(JSON.stringify({contacts:Array(MAX_CONTACTS+1).fill({id:'a',name:'X',phone:'+12025550101'})})));
  assert.deepEqual(decodeContacts(null),{contacts:[],primaryId:null});
});

import {restorePracticeMode} from '../src/domain.ts';
test('live mode persists only when explicitly enabled and a contact remains',()=>{
 assert.equal(restorePracticeMode(undefined,'a',false),true);
 assert.equal(restorePracticeMode(true,'a',false),true);
 assert.equal(restorePracticeMode(false,'a',false),false);
 assert.equal(restorePracticeMode(false,null,false),true);
 assert.equal(restorePracticeMode(false,'a',true),true);
 assert.equal(removeContact({...defaults,demo:false,primaryId:'a',contacts:[{id:'a',name:'Test',phone:'+12025550101'}]},'a').demo,true);
});

import { usableSnapshot, composeAlert } from '../src/domain.ts';
import { captureLocation } from '../src/location.ts';

const fix = (overrides={}) => ({latitude:19.0123,longitude:72.1234,accuracy:35,timestamp:Date.now(),...overrides});
const provider = (overrides={}) => ({requestPermission:async()=>true,servicesEnabled:async()=>true,current:async()=>fix(),recent:async()=>null,...overrides});

test('fresh GPS snapshot includes coordinates, timestamp and accuracy in alert',()=>{
  const snapshot=fix();
  const message=composeAlert({snapshot,source:'fresh',custom:'Please contact me',test:false,landmark:'  Hostel B  '});
  assert.match(message,/Please contact me/);
  assert.match(message,/maps\/search/);
  assert.match(message,/Captured:/);
  assert.match(message,/35 m/);
  assert.match(message,/Landmark \/ room: Hostel B/);
});

test('test alert is unmistakably a test and does not use emergency text',()=>{
  const msg=composeAlert({snapshot:null,source:'unavailable',custom:'Emergency! Send help now!',test:true,landmark:''});
  assert.match(msg,/^TEST ONLY/);
  assert.match(msg,/no emergency assistance is needed/);
  assert.doesNotMatch(msg,/Send help now|maps\/search/);
});

test('unavailable and malformed coordinates never generate a map link',()=>{
  assert.doesNotMatch(composeAlert({snapshot:fix({latitude:100}),source:'fresh',custom:'Help',test:false,landmark:''}),/maps\/search/);
  assert.doesNotMatch(composeAlert({snapshot:fix(),source:'unavailable',custom:'Help',test:false,landmark:''}),/maps\/search/);
});

test('cached location rejects old, inaccurate, future and malformed snapshots',()=>{
  const now=Date.now();
  assert.ok(usableSnapshot(fix(),now,120000,500));
  for(const bad of [fix({timestamp:now-121000}),fix({accuracy:501}),fix({accuracy:null}),fix({timestamp:now+6000}),fix({accuracy:-1}),fix({longitude:181})]) {
    assert.equal(usableSnapshot(bad,now,120000,500),false);
  }
});

test('permission denied and location disabled never read device coordinates',async()=>{
  const forbidden=async()=>{throw new Error('must not be called');};
  const denied=await captureLocation(provider({requestPermission:async()=>false,current:forbidden,recent:forbidden}));
  assert.match(denied.note,/permission denied/);
  assert.equal(denied.location,null);
  const off=await captureLocation(provider({servicesEnabled:async()=>false,current:forbidden,recent:forbidden}));
  assert.match(off.note,/location is off/);
  assert.equal(off.location,null);
});

test('fresh location takes priority over cached location',async()=>{
  let fallbackCalls=0;
  const result=await captureLocation(provider({recent:async()=>{fallbackCalls++;return fix();}}));
  assert.equal(result.source,'fresh');
  assert.equal(fallbackCalls,0);
});

test('failed fresh GPS uses recent acceptable fix and labels it as last-known',async()=>{
  const result=await captureLocation(provider({current:async()=>{throw Error('no GPS');},recent:async()=>fix({timestamp:Date.now()-60000})}));
  assert.equal(result.source,'recent');
  assert.match(result.note,/last-known/);
  assert.match(composeAlert({snapshot:result.location,source:result.source,custom:'Help',test:false,landmark:''}),/Last known location \(may have changed\)/);
});

test('stale fresh response and unusable fallback permit a message without GPS',async()=>{
  const result=await captureLocation(provider({current:async()=>fix({timestamp:Date.now()-180000}),recent:async()=>fix({accuracy:1000})}));
  assert.equal(result.source,'unavailable');
  assert.equal(result.location,null);
});

test('cancellation after permission does not start a coordinate request',async()=>{
  let calls=0;
  const result=await captureLocation(provider({current:async()=>{calls++;return fix();}}),()=>true);
  assert.equal(result.location,null);
  assert.equal(calls,0);
});

test('landmark is optional and bounded',()=>{
  const msg=composeAlert({snapshot:null,source:'unavailable',custom:'Help',test:false,landmark:'x'.repeat(140)});
  assert.equal(msg.split('Landmark / room: ')[1].length,100);
});
