// -----------------------------------------------------------------------------
// BedJet driver: the commands, the state model and the link abstraction.
//
// The BedJet is controlled locally over Bluetooth Low Energy (the Home
// Assistant integration does the same: no cloud). The code is split so that
// everything but the radio is plain, testable logic:
//   - frames   : the bytes written to the command characteristic;
//   - a LINK   : `{ write(frame), readStatus(), close() }`, the radio side;
//   - BedJet   : the state model and the high-level commands used by devices,
//                scene actions and widgets.
//
// A container does not reach the Bluetooth adapter by default: until a link is
// installed with `bedjet.use(link)`, every operation fails with a clear
// error, which the integration reports as "disconnected".
// -----------------------------------------------------------------------------

export const MODES = {
  OFF: 'off',
  COOL: 'cool',
  HEAT: 'heat',
  DRY: 'dry',
  TURBO: 'turbo',
  EXTENDED_HEAT: 'extended_heat',
};

export const PRESETS = ['m1', 'm2', 'm3'];

// Button ids of the BedJet command protocol (command 0x01).
const BUTTONS = {
  [MODES.OFF]: 0x01,
  [MODES.COOL]: 0x02,
  [MODES.HEAT]: 0x03,
  [MODES.TURBO]: 0x04,
  [MODES.DRY]: 0x05,
  [MODES.EXTENDED_HEAT]: 0x06,
  m1: 0x20,
  m2: 0x21,
  m3: 0x22,
};

const COMMAND = { BUTTON: 0x01, SET_RUNTIME: 0x02, SET_TEMPERATURE: 0x03, SET_FAN: 0x07 };

export const LIMITS = {
  MIN_TEMPERATURE: 19, // °C
  MAX_TEMPERATURE: 43,
  MIN_FAN: 5, // %, steps of 5
  MAX_FAN: 100,
  MAX_RUNTIME_MINUTES: 600,
};

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

/** Frame of a button press: a mode or a memory preset. */
export function buttonFrame(name) {
  if (!(name in BUTTONS)) {
    throw new Error(`Unknown BedJet button: ${name}`);
  }
  return Uint8Array.from([COMMAND.BUTTON, BUTTONS[name]]);
}

/** Frame of a target temperature, in °C (half-degree resolution). */
export function temperatureFrame(celsius) {
  const value = clamp(celsius, LIMITS.MIN_TEMPERATURE, LIMITS.MAX_TEMPERATURE);
  return Uint8Array.from([COMMAND.SET_TEMPERATURE, Math.round(value * 2)]);
}

/** Frame of a fan speed, in percent (steps of 5 %, sent as step 0..19). */
export function fanFrame(percent) {
  const value = clamp(Math.round(percent / 5) * 5, LIMITS.MIN_FAN, LIMITS.MAX_FAN);
  return Uint8Array.from([COMMAND.SET_FAN, value / 5 - 1]);
}

/** Frame of a session length, in minutes. */
export function runtimeFrame(minutes) {
  const total = clamp(Math.round(minutes), 1, LIMITS.MAX_RUNTIME_MINUTES);
  return Uint8Array.from([COMMAND.SET_RUNTIME, Math.floor(total / 60), total % 60]);
}

/** Link used while no radio is available (the default). */
export const unavailableLink = {
  async write() {
    throw new Error('No Bluetooth adapter is available to this container');
  },
  async readStatus() {
    throw new Error('No Bluetooth adapter is available to this container');
  },
  async close() {},
};

export class BedJet {
  constructor(link = unavailableLink) {
    this.link = link;
    this.status = null;
  }

  /** Install the radio link (and drop the state read from the previous one). */
  use(link) {
    this.link = link;
    this.status = null;
  }

  /**
   * Read the device: { mode, targetTemperature, ambientTemperature (°C),
   * fanPercent, minutesLeft }. Rejects when the BedJet is out of reach.
   */
  async refresh() {
    this.status = { ...(await this.link.readStatus()) };
    return this.status;
  }

  async #send(frame, patch) {
    await this.link.write(frame);
    // The device confirms on the next read; meanwhile keep the commanded value.
    this.status = { ...this.status, ...patch };
    return this.status;
  }

  /** Start a mode, or stop with MODES.OFF. */
  setMode(mode) {
    if (!Object.values(MODES).includes(mode)) {
      throw new Error(`Unknown BedJet mode: ${mode}`);
    }
    return this.#send(buttonFrame(mode), { mode });
  }

  setTargetTemperature(celsius) {
    const value = clamp(celsius, LIMITS.MIN_TEMPERATURE, LIMITS.MAX_TEMPERATURE);
    return this.#send(temperatureFrame(value), { targetTemperature: value });
  }

  setFanPercent(percent) {
    const value = clamp(Math.round(percent / 5) * 5, LIMITS.MIN_FAN, LIMITS.MAX_FAN);
    return this.#send(fanFrame(value), { fanPercent: value });
  }

  setRuntime(minutes) {
    return this.#send(runtimeFrame(minutes), { minutesLeft: Math.round(minutes) });
  }

  /** Run a memory preset (m1..m3): the device then reports what it runs. */
  async runPreset(name) {
    if (!PRESETS.includes(name)) {
      throw new Error(`Unknown BedJet preset: ${name}`);
    }
    await this.link.write(buttonFrame(name));
    return this.refresh();
  }
}

export const bedjet = new BedJet();
