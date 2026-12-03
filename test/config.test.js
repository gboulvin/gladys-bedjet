import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('the address is trimmed and upper-cased: the external id stays stable', () => {
  assert.equal(normalizeConfig({ address: ' aa:bb:cc:dd:ee:ff ' }).address, 'AA:BB:CC:DD:EE:FF');
});

test('a poll frequency below one minute falls back to the default', () => {
  assert.equal(normalizeConfig({ poll_frequency: '10' }).poll_frequency, 60);
  assert.equal(normalizeConfig({ poll_frequency: '300' }).poll_frequency, 300);
  assert.equal(normalizeConfig({ poll_frequency: 'abc' }).poll_frequency, 60);
});
