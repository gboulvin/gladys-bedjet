// -----------------------------------------------------------------------------
// Scene actions, declared in the manifest `scene_actions` and registered by
// index.js with `gladys.onSceneAction(key, ...)`. Fields arrive resolved; the
// returned object holds the declared scalar `outputs`. Throwing fails this
// action only. Scene triggers are fired by the device (src/devices/bedjet.js),
// never as a consequence of an action received here (it would loop).
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { MODES, PRESETS, bedjet } from './bedjet.js';
import { bedjetDevice } from './devices/bedjet.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Start a mode, optionally with a temperature, a fan speed and a duration.
  async set_mode(gladys, { fields, config }) {
    logger.info(`Scene action set_mode <- ${fields.mode}`);
    if (!Object.values(MODES).includes(fields.mode)) {
      throw new Error(`Unknown mode: ${fields.mode}`);
    }
    await bedjet.setMode(fields.mode);
    if (fields.mode !== MODES.OFF) {
      if (fields.temperature !== undefined && fields.temperature !== '') {
        await bedjet.setTargetTemperature(Number(fields.temperature));
      }
      if (fields.fan !== undefined && fields.fan !== '') {
        await bedjet.setFanPercent(Number(fields.fan));
      }
      if (fields.duration !== undefined && fields.duration !== '') {
        await bedjet.setRuntime(Number(fields.duration));
      }
    }
    await bedjetDevice.publishCurrent(gladys, config);
    return { mode: bedjet.status.mode };
  },

  async run_preset(gladys, { fields, config }) {
    logger.info(`Scene action run_preset <- ${fields.preset}`);
    if (!PRESETS.includes(fields.preset)) {
      throw new Error(`Unknown preset: ${fields.preset}`);
    }
    const status = await bedjet.runPreset(fields.preset);
    await bedjetDevice.publishCurrent(gladys, config);
    return { mode: status.mode };
  },

  async refresh_status(gladys, { config }) {
    const status = await bedjet.refresh();
    await bedjetDevice.publishCurrent(gladys, config);
    return {
      mode: status.mode,
      air_temperature: status.ambientTemperature,
      minutes_left: status.minutesLeft,
    };
  },
};
