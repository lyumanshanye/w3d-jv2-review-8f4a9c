import assert from 'node:assert/strict';
import { DEFAULT_SETTINGS, roundedNormal } from './src/normal-model.js';

const allOff = { scaleBias: false, flipX: false, flipY: false, flipZ: false, generateZ: false, objectSpace: false };

assert.deepEqual(DEFAULT_SETTINGS, { ...allOff, scaleBias: true });
assert.deepEqual(roundedNormal(0, 0, DEFAULT_SETTINGS), { x: 0, y: 0, z: 1 });
assert.deepEqual(roundedNormal(0.25, 0.5, DEFAULT_SETTINGS), { x: -0.6247, y: 0, z: 0.7809 });
assert.deepEqual(roundedNormal(0.25, 0.5, { ...DEFAULT_SETTINGS, flipX: true }), { x: 0.6247, y: 0, z: 0.7809 });
const flippedZ = roundedNormal(0, 0, { ...allOff, scaleBias: true, flipZ: true });
assert.deepEqual(flippedZ, { x: 0, y: 0, z: -1 });
const generated = roundedNormal(0.25, 0.5, { ...allOff, scaleBias: true, generateZ: true });
assert.deepEqual(generated, { x: -0.8, y: 0, z: 0.6 });
const allOn = roundedNormal(0.25, 0.5, { scaleBias: false, flipX: true, flipY: true, flipZ: true, generateZ: true, objectSpace: true });
assert.deepEqual(allOn, { x: -0.1, y: -0.5, z: 0.8602 });
console.log('normal model tests passed');
