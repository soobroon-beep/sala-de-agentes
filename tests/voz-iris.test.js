'use strict';
const test = require('node:test'), assert = require('node:assert');
const {alignScript, speakable} = require('../server/tts');
const {irisPatch, IRIS_FIXES} = require('../server/crew');

test('la voz lee texto limpio (sin emojis, hashtags ni abreviaturas)', () => {
  const t = speakable('Escríbeme *KOI* por DM 📩 #tattoo, son 15 cm y 4 hrs.');
  assert.ok(!/[📩#*]/u.test(t)); assert.match(t, /mensaje/); assert.match(t, /centímetros/); assert.match(t, /horas/);
});

test('los tiempos de Whisper se pegan a las palabras del guion, también las que no se oyeron', () => {
  const sc = 'Dos koi, nadando contra la corriente.'.split(' ');
  const heard = [{w: 'dos', start: .1, end: .3}, {w: 'koi', start: .32, end: .6}, {w: 'nadando', start: .7, end: 1.1}, {w: 'la', start: 1.4, end: 1.5}, {w: 'corriente', start: 1.5, end: 2}];
  const out = alignScript(sc, heard);
  assert.strictEqual(out.length, sc.length); assert.strictEqual(out[1].w, 'koi,');
  assert.ok(out[3].start >= 1.1 && out[3].end <= 1.4, '«contra» cae entre sus vecinas');
  for (let i = 1; i < out.length; i++) assert.ok(out[i].start >= out[i - 1].start);
});

test('Iris: sus arreglos se vuelven opciones del editor', () => {
  const o = irisPatch({fixes: ['abrir con el resultado', 'menos efectos', 'quita los stickers'], primer: 4}, {hookMode: 'order', style: 'viral'});
  assert.strictEqual(o.hookMode, 'teaser'); assert.strictEqual(o.lookPatch.fx, 'suave'); assert.ok(o.lookPatch.toolsDel.includes('contador'));
  const o2 = irisPatch({fixes: [], primer: 4}, {hookMode: 'teaser', style: 'cine'});
  assert.strictEqual(o2.hookMode, 'order', 'primer segundo flojo: prueba la otra apertura'); assert.strictEqual(o2.lookPatch, null);
  const o3 = irisPatch({fixes: ['otro estilo'], primer: 8}, {hookMode: 'order', style: 'viral'});
  assert.notStrictEqual(o3.style, 'viral'); assert.ok(IRIS_FIXES.length > 10);
});
