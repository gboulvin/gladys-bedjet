import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { MODES, bedjet } from '../src/bedjet.js';
import { buildDiscoveredDevices } from '../src/devices/index.js';
import { resetObservations } from '../src/devices/bedjet.js';
import { BEDJET_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { normalizeConfig } from '../src/config.js';
import { fakeLink } from './helpers.js';

const config = normalizeConfig({ address: 'AA:BB:CC:DD:EE:FF' });
const widget = WIDGETS[BEDJET_WIDGET];
let gladys;
let link;

beforeEach(() => {
  gladys = createFakeGladys();
  link = fakeLink();
  bedjet.use(link);
  resetObservations();
});

const getContent = (cfg = config) =>
  widget.get(gladys, { settings: {}, language: 'en', units: 'metric', config: cfg });

test('the content is rendered exactly as sent, before and after a read', async () => {
  assert.deepEqual(validateWidgetContent(await getContent()), []);
  await bedjet.refresh();
  assert.deepEqual(validateWidgetContent(await getContent()), []);
});

test('without an address the widget asks for it', async () => {
  const content = await getContent(normalizeConfig());
  assert.deepEqual(validateWidgetContent(content), []);
  assert.equal(content.components.length, 1);
});

test('the live tiles reference features the integration publishes', async () => {
  const ids = new Set(
    buildDiscoveredDevices(gladys, config).flatMap((d) => d.features.map((f) => f.external_id)),
  );
  const tiles = (await getContent()).components.filter((c) => c.device_feature);
  assert.ok(tiles.length > 0);
  for (const tile of tiles) {
    assert.ok(ids.has(tile.device_feature), `unknown feature ${tile.device_feature}`);
  }
});

test('every button action is handled and answers a short toast', async () => {
  const buttons = (await getContent()).components.filter((c) => c.type === 'button');
  assert.ok(buttons.length > 0);
  for (const { action } of buttons) {
    const message = await widget.action(gladys, {
      actionKey: action.key,
      params: action.params,
      settings: {},
      config,
    });
    assert.ok(message.en && message.en.length <= 200);
  }
  assert.equal(bedjet.status.mode, MODES.OFF, 'the last button is "off"');
});

test('an unknown widget action fails, so the user sees the error', async () => {
  await assert.rejects(
    widget.action(gladys, { actionKey: 'unknown', params: {}, settings: {}, config }),
    /Unknown widget action/,
  );
});

test('refreshWidgets nudges every widget', () => {
  refreshWidgets(gladys);
  assert.deepEqual(gladys.fake.widgetRefreshes, Object.keys(WIDGETS));
});
