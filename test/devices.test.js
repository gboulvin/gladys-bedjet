import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { MODES, bedjet } from '../src/bedjet.js';
import {
  buildDiscoveredDevices,
  createPoller,
  findBlueprintByDevice,
} from '../src/devices/index.js';
import {
  CONNECTION_LOST_TRIGGER,
  FEATURE,
  MODE_CHANGED_TRIGGER,
  bedjetDevice,
  resetObservations,
} from '../src/devices/bedjet.js';
import { normalizeConfig } from '../src/config.js';
import { fakeLink } from './helpers.js';

const config = normalizeConfig({ address: 'aa:bb:cc:dd:ee:ff' });
let gladys;
let link;

beforeEach(() => {
  gladys = createFakeGladys();
  link = fakeLink();
  bedjet.use(link);
  resetObservations();
});

const featureOf = (key) => ({
  external_id: gladys.externalIds('bedjet', config.address).feature(key),
});
const lastState = (key) =>
  gladys.fake.states.findLast((s) => s.device_feature_external_id === featureOf(key).external_id)
    ?.state;

test('no device is published until the address is set', () => {
  assert.deepEqual(buildDiscoveredDevices(gladys, normalizeConfig()), []);
});

test('Gladys accepts the discovery payload', async () => {
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
  assert.equal(gladys.fake.discoveredDevices.length, 1);
});

test('the external id comes from the Bluetooth address', () => {
  const [device] = buildDiscoveredDevices(gladys, config);
  assert.ok(device.external_id.includes('AA:BB:CC:DD:EE:FF'));
});

test('every feature carries the columns Gladys needs to create it', () => {
  for (const device of buildDiscoveredDevices(gladys, config)) {
    for (const feature of device.features) {
      const where = feature.name;
      assert.ok(typeof feature.name === 'string' && feature.name.length > 0, `${where}: name`);
      assert.ok(Number.isFinite(feature.min), `${where}: min`);
      assert.ok(Number.isFinite(feature.max), `${where}: max`);
      assert.ok(feature.min <= feature.max, `${where}: min <= max`);
      assert.equal(typeof feature.read_only, 'boolean', `${where}: read_only`);
      assert.equal(typeof feature.has_feedback, 'boolean', `${where}: has_feedback`);
    }
  }
});

test('the blueprint is found from the device external id only', () => {
  const [device] = buildDiscoveredDevices(gladys, config);
  assert.equal(findBlueprintByDevice(gladys, device, config), bedjetDevice);
  assert.equal(findBlueprintByDevice(gladys, { external_id: 'other' }, config), undefined);
});

test('a poll publishes the states of the BedJet', async () => {
  link.status.mode = MODES.HEAT;
  await bedjetDevice.onPoll(gladys, config);
  assert.equal(lastState(FEATURE.POWER), 1);
  assert.equal(lastState(FEATURE.MODE), 2);
  assert.equal(lastState(FEATURE.AMBIENT_TEMPERATURE), 21.5);
  assert.equal(lastState(FEATURE.TARGET_TEMPERATURE), 30);
});

test('a mode change seen on a poll fires mode_changed, the first read does not', async () => {
  await bedjetDevice.onPoll(gladys, config);
  assert.equal(gladys.fake.sceneEvents.length, 0);
  link.status.mode = MODES.TURBO;
  await bedjetDevice.onPoll(gladys, config);
  assert.equal(gladys.fake.sceneEvents.length, 1);
  assert.equal(gladys.fake.sceneEvents[0].key, MODE_CHANGED_TRIGGER);
  assert.equal(gladys.fake.sceneEvents[0].data.mode, MODES.TURBO);
  await bedjetDevice.onPoll(gladys, config);
  assert.equal(gladys.fake.sceneEvents.length, 1, 'unchanged: no new event');
});

test('a command from Gladys does not fire a scene event', async () => {
  await bedjetDevice.onPoll(gladys, config);
  await bedjetDevice.onSetValue(gladys, { feature: featureOf(FEATURE.MODE), value: 1, config });
  link.status.mode = MODES.COOL; // the device confirms
  await bedjetDevice.onPoll(gladys, config);
  assert.equal(gladys.fake.sceneEvents.length, 0);
  assert.deepEqual(link.frames[0], [0x01, 0x02]);
});

test('commands map to the right frames', async () => {
  await bedjetDevice.onSetValue(gladys, { feature: featureOf(FEATURE.POWER), value: 1, config });
  await bedjetDevice.onSetValue(gladys, { feature: featureOf(FEATURE.POWER), value: 0, config });
  await bedjetDevice.onSetValue(gladys, {
    feature: featureOf(FEATURE.TARGET_TEMPERATURE),
    value: 28,
    config,
  });
  await bedjetDevice.onSetValue(gladys, { feature: featureOf(FEATURE.FAN), value: 60, config });
  assert.deepEqual(link.frames, [
    [0x01, 0x03],
    [0x01, 0x01],
    [0x03, 56],
    [0x07, 11],
  ]);
  assert.equal(lastState(FEATURE.FAN), 60);
});

test('read-only features and unknown mode values are refused', async () => {
  await assert.rejects(
    bedjetDevice.onSetValue(gladys, {
      feature: featureOf(FEATURE.AMBIENT_TEMPERATURE),
      value: 1,
      config,
    }),
    /read-only/,
  );
  await assert.rejects(
    bedjetDevice.onSetValue(gladys, { feature: featureOf(FEATURE.MODE), value: 9, config }),
    /Unsupported/,
  );
});

test('an unreachable BedJet fires connection_lost once and flags the status', async () => {
  await bedjetDevice.onPoll(gladys, config);
  link.down = true;
  await bedjetDevice.onPoll(gladys, config);
  await bedjetDevice.onPoll(gladys, config);
  const lost = gladys.fake.sceneEvents.filter((e) => e.key === CONNECTION_LOST_TRIGGER);
  assert.equal(lost.length, 1);
  link.down = false;
  await bedjetDevice.onPoll(gladys, config);
  link.down = true;
  await bedjetDevice.onPoll(gladys, config);
  assert.equal(gladys.fake.sceneEvents.filter((e) => e.key === CONNECTION_LOST_TRIGGER).length, 2);
});

test('the poller applies the refresh interval of the config', async () => {
  const [device] = buildDiscoveredDevices(gladys, config);
  const poll = createPoller();
  const slow = { ...config, poll_frequency: 300 };
  assert.equal(await poll(gladys, device, slow), true);
  assert.equal(await poll(gladys, device, slow), false);
  assert.equal(await createPoller()(gladys, { external_id: 'other' }, slow), false);
});
