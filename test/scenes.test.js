import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { MODES, bedjet } from '../src/bedjet.js';
import {
  MODE_CHANGED_TRIGGER,
  CONNECTION_LOST_TRIGGER,
  bedjetDevice,
  resetObservations,
} from '../src/devices/bedjet.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { normalizeConfig } from '../src/config.js';
import { fakeLink } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const config = normalizeConfig({ address: 'AA:BB:CC:DD:EE:FF' });
const declarationOf = (list, key) => manifest[list].find((entry) => entry.key === key);
const keysOf = (list) => (list ?? []).map((entry) => entry.key);

let gladys;
let link;
beforeEach(() => {
  gladys = createFakeGladys();
  link = fakeLink();
  bedjet.use(link);
  resetObservations();
});

const checkOutputs = (key, outputs) => {
  const declared = keysOf(declarationOf('scene_actions', key).outputs);
  for (const name of Object.keys(outputs)) {
    assert.ok(declared.includes(name), `output "${name}" is not declared, the core would drop it`);
  }
};

test('set_mode sends the mode, then the optional settings', async () => {
  const outputs = await SCENE_ACTIONS.set_mode(gladys, {
    fields: { mode: MODES.HEAT, temperature: 31, fan: 40, duration: 90 },
    config,
  });
  assert.deepEqual(link.frames, [
    [0x01, 0x03],
    [0x03, 62],
    [0x07, 7],
    [0x02, 1, 30],
  ]);
  assert.deepEqual(outputs, { mode: MODES.HEAT });
  checkOutputs('set_mode', outputs);
});

test('set_mode off ignores the settings, an unknown mode fails', async () => {
  await SCENE_ACTIONS.set_mode(gladys, { fields: { mode: MODES.OFF, temperature: 30 }, config });
  assert.deepEqual(link.frames, [[0x01, 0x01]]);
  await assert.rejects(
    SCENE_ACTIONS.set_mode(gladys, { fields: { mode: 'x' }, config }),
    /Unknown/,
  );
});

test('run_preset runs the memory and reports the mode', async () => {
  link.status.mode = MODES.HEAT;
  const outputs = await SCENE_ACTIONS.run_preset(gladys, { fields: { preset: 'm1' }, config });
  assert.deepEqual(link.frames, [[0x01, 0x20]]);
  checkOutputs('run_preset', outputs);
  await assert.rejects(SCENE_ACTIONS.run_preset(gladys, { fields: { preset: 'x' }, config }));
});

test('refresh_status returns the declared outputs, and fails when out of reach', async () => {
  const outputs = await SCENE_ACTIONS.refresh_status(gladys, { config });
  assert.equal(outputs.air_temperature, 21.5);
  checkOutputs('refresh_status', outputs);
  link.down = true;
  await assert.rejects(SCENE_ACTIONS.refresh_status(gladys, { config }), /out of reach/);
});

test('trigger data only carries keys the triggers declare', async () => {
  await bedjetDevice.onPoll(gladys, config);
  link.status.mode = MODES.COOL;
  await bedjetDevice.onPoll(gladys, config);
  link.down = true;
  await bedjetDevice.onPoll(gladys, config);
  const events = gladys.fake.sceneEvents;
  assert.deepEqual(
    events.map((e) => e.key),
    [MODE_CHANGED_TRIGGER, CONNECTION_LOST_TRIGGER],
  );
  for (const { key, data } of events) {
    const trigger = declarationOf('scene_triggers', key);
    const declared = [...keysOf(trigger.fields), ...keysOf(trigger.variables)];
    for (const [name, value] of Object.entries(data)) {
      assert.ok(declared.includes(name), `data.${name} would be dropped by the core`);
      assert.ok(typeof value !== 'object');
    }
  }
  const options = declarationOf('scene_triggers', MODE_CHANGED_TRIGGER).fields.find(
    (f) => f.key === 'mode',
  ).options;
  assert.ok(options.some((o) => o.value === events[0].data.mode));
});
