import { test } from 'node:test';
import assert from 'node:assert/strict';
import { alerteCarburant, caseCarburant } from './carburantVue.js';

test('case du carburant : verte, avertie sous 40 %, en alerte rouge sous 25 % ou sans boucliers', () => {
  assert.equal(caseCarburant(null), null);
  const ok = caseCarburant({ pct: 97, boucliers: true, alerte: null, attention: false });
  assert.deepEqual([ok.value, ok.color, ok.alert, ok.warn, ok.sub], ['97 %', '#5fd38d', false, false, '']);
  assert.equal(caseCarburant({ pct: 38, boucliers: true, alerte: null, attention: true }).warn, true);
  const bas = caseCarburant({ pct: 12, boucliers: false, alerte: 'carburant', attention: false });
  assert.deepEqual([bas.alert, bas.color, bas.sub], [true, '#ff4d4d', 'sans boucliers']);
});

test('alerte : carburant bas, à sec, ou boucliers tombés', () => {
  assert.equal(alerteCarburant({ pct: 97, boucliers: true, alerte: null }), null);
  assert.equal(alerteCarburant(null), null);
  assert.match(alerteCarburant({ pct: 12, boucliers: true, alerte: 'carburant' }), /12 %\. Plein/);
  assert.match(alerteCarburant({ pct: 3, boucliers: false, alerte: 'carburant' }), /boucliers tombés/);
  assert.match(alerteCarburant({ pct: 0, boucliers: false, alerte: 'carburant' }), /à sec/);
  assert.match(alerteCarburant({ pct: 80, boucliers: false, alerte: 'boucliers' }), /Boucliers du Rhino tombés/);
});
