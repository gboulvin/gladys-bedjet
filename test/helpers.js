import { MODES } from '../src/bedjet.js';

// Fake radio link: records the frames, answers a scripted status.
export function fakeLink(initial = {}) {
  const link = {
    frames: [],
    status: {
      mode: MODES.OFF,
      targetTemperature: 30,
      ambientTemperature: 21.5,
      fanPercent: 50,
      minutesLeft: 0,
      ...initial,
    },
    down: false,
    async write(frame) {
      if (link.down) throw new Error('out of reach');
      link.frames.push([...frame]);
    },
    async readStatus() {
      if (link.down) throw new Error('out of reach');
      return link.status;
    },
    async close() {},
  };
  return link;
}
