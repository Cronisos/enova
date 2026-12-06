// Avertissement du constructeur : grade qui ne se fait qu'hors de la Bulle.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { avertissementPortee, gradeBulle, indexPortee } from './portee.js';

const LISTE = [
  { blueprint: 'LifeSupport_LightWeight', grp: 'ls', label: 'Allégé', bulleMax: 4, max: 5, ailleurs: [{ name: 'Etienne Dorn', system: 'Los', region: 'Colonia', al: 22000.4, maxGrade: 5 }] },
  { blueprint: 'ShieldCellBank_Specialised', grp: 'scb', label: 'Spécialisé', bulleMax: 3, max: 4, ailleurs: [{ name: 'Mel Brandon', system: 'Luchtaine', region: 'Colonia', al: 22010, maxGrade: 4 }] },
  { blueprint: 'Test_Nulle_Part', grp: 'x', label: 'Test', bulleMax: 0, max: 3, ailleurs: [{ name: 'A', system: 'S', region: 'Colonia', al: 22000, maxGrade: 3 }, { name: 'B', system: 'S', region: 'Colonia', al: 22001, maxGrade: 3 }] },
];
const fr = (n) => n.toLocaleString('fr-FR');

test('grade au-dessus de ce que fait la Bulle : où, qui, à quelle distance, et le repli', () => {
  const idx = indexPortee(LISTE);
  const a = avertissementPortee(idx, 'ls', 'Misc_LightWeight', 5);
  assert.equal(a.bulleMax, 4);
  assert.equal(a.court, 'Colonia seulement');
  assert.equal(a.texte, `G5 possible seulement à Colonia (Etienne Dorn, à ${fr(22000)} al de la Bulle). Dans la Bulle : G4 au mieux.`);
  assert.equal(gradeBulle(idx, 'ls', 'lifesupport_lightweight'), 4);
});

test('grade que la Bulle fait, modification sans limite, liste absente : rien', () => {
  const idx = indexPortee(LISTE);
  assert.equal(avertissementPortee(idx, 'ls', 'LifeSupport_LightWeight', 4), null);
  assert.equal(avertissementPortee(idx, 'mc', 'MC_Overcharged', 5), null);
  assert.equal(avertissementPortee(indexPortee(null), 'ls', 'LifeSupport_LightWeight', 5), null);
  assert.equal(avertissementPortee(null, 'ls', 'LifeSupport_LightWeight', 5), null);
  assert.equal(gradeBulle(idx, 'mc', 'MC_Overcharged'), null);
});

test('personne dans la Bulle ; plusieurs ingénieurs ailleurs : tous nommés', () => {
  const a = avertissementPortee(indexPortee(LISTE), 'x', 'Test_Nulle_Part', 1);
  assert.equal(a.texte, `G1 possible seulement à Colonia (A, B, à ${fr(22000)} al de la Bulle). Personne ne la propose dans la Bulle.`);
});

test('même fin de nom dans un autre groupe : pas confondu (détecteurs « Allégé » : la Bulle va au bout)', () => {
  const idx = indexPortee(LISTE);
  assert.equal(avertissementPortee(idx, 's', 'Sensor_LightWeight', 5), null);
  assert.equal(avertissementPortee(idx, null, 'Misc_LightWeight', 5), null);
});
