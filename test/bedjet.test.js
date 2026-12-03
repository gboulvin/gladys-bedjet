import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fakeLink } from './helpers.js';
import {
  BedJet,
  MODES,
  buttonFrame,
  fanFrame,
  runtimeFrame,
  temperatureFrame,
} from '../src/bedjet.js';

test('frames encode the commands', () => {
  assert.deepEqual([...buttonFrame(MODES.HEAT)], [0x01, 0x03]);
  assert.deepEqual([...temperatureFrame(30)], [0x03, 60]);
  assert.deepEqual([...fanFrame(5)], [0x07, 0]);
  assert.deepEqual([...fanFrame(100)], [0x07, 19]);
  assert.deepEqual([...runtimeFrame(90)], [0x02, 1, 30]);
  assert.throws(() => buttonFrame('nope'), /Unknown/);
});

test('values are clamped to the device range', () => {
  assert.deepEqual([...temperatureFrame(10)], [0x03, 38]);
  assert.deepEqual([...temperatureFrame(99)], [0x03, 86]);
  assert.deepEqual([...fanFrame(0)], [0x07, 0]);
  assert.deepEqual([...fanFrame(333)], [0x07, 19]);
});

test('commands write a frame and keep the commanded value', async () => {
  const link = fakeLink();
  const bedjet = new BedJet(link);
  await bedjet.refresh();
  await bedjet.setMode(MODES.COOL);
  await bedjet.setTargetTemperature(25);
  await bedjet.setFanPercent(42);
  assert.equal(link.frames.length, 3);
  assert.equal(bedjet.status.mode, MODES.COOL);
  assert.equal(bedjet.status.targetTemperature, 25);
  assert.equal(bedjet.status.fanPercent, 40);
  await assert.rejects(async () => bedjet.setMode('nope'), /Unknown BedJet mode/);
});

test('without a radio link every operation fails clearly', async () => {
  const bedjet = new BedJet();
  await assert.rejects(bedjet.refresh(), /No Bluetooth adapter/);
  await assert.rejects(bedjet.setMode(MODES.HEAT), /No Bluetooth adapter/);
});

test('a preset is run then read back', async () => {
  const link = fakeLink({ mode: MODES.HEAT });
  const bedjet = new BedJet(link);
  const status = await bedjet.runPreset('m2');
  assert.deepEqual(link.frames, [[0x01, 0x21]]);
  assert.equal(status.mode, MODES.HEAT);
  await assert.rejects(bedjet.runPreset('m9'), /Unknown BedJet preset/);
});
