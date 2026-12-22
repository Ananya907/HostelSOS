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
