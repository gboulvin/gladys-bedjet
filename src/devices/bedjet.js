// -----------------------------------------------------------------------------
// Device type: BEDJET. One device per configured Bluetooth address, with its
// features, the polling, the user commands and the scene events.
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { LIMITS, MODES, bedjet } from '../bedjet.js';

const DEVICE_TYPE = 'bedjet';

const logger = createLogger({ name: DEVICE_TYPE });

export const MODE_CHANGED_TRIGGER = 'mode_changed';
export const CONNECTION_LOST_TRIGGER = 'connection_lost';

export const FEATURE = {
  POWER: 'power',
  MODE: 'mode',
  TARGET_TEMPERATURE: 'target-temperature',
  FAN: 'fan-speed',
  AMBIENT_TEMPERATURE: 'ambient-temperature',
  TIME_LEFT: 'time-left',
};

// Values of the standard Gladys air-conditioning mode feature. Turbo and
// extended heat have no standard value: they are reached from scenes and the
// dashboard widget.
export const GLADYS_MODE = { [MODES.COOL]: 1, [MODES.HEAT]: 2, [MODES.DRY]: 3 };

// What the previous read said, to fire a trigger on a CHANGE only.
let lastMode = null;
let wasConnected = true;

/** Forget what was seen (tests, and a new link). */
export function resetObservations() {
  lastMode = null;
  wasConnected = true;
}

const idsOf = (gladys, config) => gladys.externalIds(DEVICE_TYPE, config.address);

const gladysModeOf = (mode) => GLADYS_MODE[mode] ?? 0;

/** Publish the features that follow a status. */
function statesOf(ids, status) {
  const states = [
    {
      device_feature_external_id: ids.feature(FEATURE.POWER),
      state: status.mode === MODES.OFF ? 0 : 1,
    },
    {
      device_feature_external_id: ids.feature(FEATURE.TARGET_TEMPERATURE),
      state: status.targetTemperature,
    },
    { device_feature_external_id: ids.feature(FEATURE.FAN), state: status.fanPercent },
    {
      device_feature_external_id: ids.feature(FEATURE.AMBIENT_TEMPERATURE),
      state: status.ambientTemperature,
    },
    { device_feature_external_id: ids.feature(FEATURE.TIME_LEFT), state: status.minutesLeft },
  ];
  if (status.mode in GLADYS_MODE) {
    states.push({
      device_feature_external_id: ids.feature(FEATURE.MODE),
      state: GLADYS_MODE[status.mode],
    });
  }
  return states.filter((entry) => Number.isFinite(entry.state));
}

export const bedjetDevice = {
  key: DEVICE_TYPE,

  // Scene triggers this device fires (checked against the manifest by the tests).
  sceneTriggers: [MODE_CHANGED_TRIGGER, CONNECTION_LOST_TRIGGER],

  deviceExternalId(gladys, config) {
    return idsOf(gladys, config).device;
  },

  buildDevice(gladys, config) {
    const ids = idsOf(gladys, config);
    const feature = (name, key, extra) => ({
      name,
      external_id: ids.feature(key),
      read_only: false,
      has_feedback: true,
      keep_history: true,
      ...extra,
    });
    const ac = DEVICE_FEATURE_CATEGORIES.AIR_CONDITIONING;
    return {
      name: 'BedJet',
      external_id: ids.device,
      should_poll: true,
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: [
        feature('Power', FEATURE.POWER, {
          category: ac,
          type: DEVICE_FEATURE_TYPES.AIR_CONDITIONING.BINARY,
          min: 0,
          max: 1,
        }),
        feature('Mode', FEATURE.MODE, {
          category: ac,
          type: DEVICE_FEATURE_TYPES.AIR_CONDITIONING.MODE,
          min: 0,
          max: 4,
        }),
        feature('Target temperature', FEATURE.TARGET_TEMPERATURE, {
          category: ac,
          type: DEVICE_FEATURE_TYPES.AIR_CONDITIONING.TARGET_TEMPERATURE,
          unit: DEVICE_FEATURE_UNITS.CELSIUS,
          min: LIMITS.MIN_TEMPERATURE,
          max: LIMITS.MAX_TEMPERATURE,
        }),
        feature('Fan speed', FEATURE.FAN, {
          category: ac,
          type: DEVICE_FEATURE_TYPES.AIR_CONDITIONING.FAN_SPEED,
          unit: DEVICE_FEATURE_UNITS.PERCENT,
          min: 0,
          max: LIMITS.MAX_FAN,
        }),
        feature('Air temperature', FEATURE.AMBIENT_TEMPERATURE, {
          category: DEVICE_FEATURE_CATEGORIES.TEMPERATURE_SENSOR,
          type: DEVICE_FEATURE_TYPES.SENSOR.DECIMAL,
          unit: DEVICE_FEATURE_UNITS.CELSIUS,
          min: -20,
          max: 60,
          read_only: true,
          has_feedback: false,
        }),
        feature('Time left', FEATURE.TIME_LEFT, {
          category: DEVICE_FEATURE_CATEGORIES.DURATION,
          type: DEVICE_FEATURE_TYPES.SENSOR.INTEGER,
          unit: DEVICE_FEATURE_UNITS.MINUTES,
          min: 0,
          max: 600,
          read_only: true,
          has_feedback: false,
        }),
      ],
    };
  },

  // Read the BedJet, publish what changed and fire the scene events for the
  // changes the user did NOT cause from Gladys.
  async onPoll(gladys, config) {
    const ids = idsOf(gladys, config);
    let status;
    try {
      status = await bedjet.refresh();
    } catch (err) {
      logger.warn(`BedJet unreachable: ${err.message}`);
      if (wasConnected) {
        wasConnected = false;
        await gladys.publishSceneEvent(CONNECTION_LOST_TRIGGER, { device: ids.device });
      }
      await gladys.setConnectionStatus(false, {
        en: 'The BedJet cannot be reached over Bluetooth.',
        fr: "Le BedJet n'est pas joignable en Bluetooth.",
        de: 'Das BedJet ist über Bluetooth nicht erreichbar.',
        es: 'No se puede acceder al BedJet por Bluetooth.',
      });
      return;
    }
    if (!wasConnected) {
      wasConnected = true;
      await gladys.setConnectionStatus(true);
    }
    await gladys.publishChangedStates(statesOf(ids, status), { heartbeat: 30 * 60 * 1000 });
    if (lastMode !== null && status.mode !== lastMode) {
      await gladys.publishSceneEvent(MODE_CHANGED_TRIGGER, {
        device: ids.device,
        mode: status.mode,
        target_temperature: status.targetTemperature,
      });
    }
    lastMode = status.mode;
  },

  async onSetValue(gladys, { feature, value, config }) {
    const ids = idsOf(gladys, config);
    const key = [...Object.values(FEATURE)].find((k) => ids.feature(k) === feature.external_id);
    logger.info(`Command ${key} = ${value}`);
    switch (key) {
      case FEATURE.POWER:
        await bedjet.setMode(value === 1 ? MODES.HEAT : MODES.OFF);
        break;
      case FEATURE.MODE: {
        const mode = Object.keys(GLADYS_MODE).find((name) => GLADYS_MODE[name] === value);
        if (!mode) {
          throw new Error(`Unsupported mode value: ${value}`);
        }
        await bedjet.setMode(mode);
        break;
      }
      case FEATURE.TARGET_TEMPERATURE:
        await bedjet.setTargetTemperature(Number(value));
        break;
      case FEATURE.FAN:
        await bedjet.setFanPercent(Number(value));
        break;
      default:
        throw new Error(`Feature is read-only or unknown: ${feature.external_id}`);
    }
    // Commanded changes are not "seen" changes: no scene event for them.
    lastMode = bedjet.status.mode;
    await gladys.publishChangedStates(statesOf(ids, bedjet.status));
  },

  /** Push the state to Gladys after a command sent outside onSetValue. */
  async publishCurrent(gladys, config) {
    lastMode = bedjet.status?.mode ?? lastMode;
    if (bedjet.status) {
      await gladys.publishChangedStates(statesOf(idsOf(gladys, config), bedjet.status));
    }
  },

  gladysModeOf,
};
