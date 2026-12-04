// The one star system: five locations, their lanes, and what each discovery
// teaches the player. Coordinates are fixed by the design (Yuuki + Mecha):
// Haven at the origin, Cinder close, Vesper mid-range, Morrow a detour off
// Vesper, the Veil far along the Haven-Vesper line.
export const LOCATIONS = {
  haven: {
    id: 'haven', name: 'HAVEN STATION', short: 'HAVEN',
    x: 0, y: 0, radius: 64,
    kind: 'station',
    blurb: 'Home base. Bring the data back here.',
    scanTime: 0, data: 0,
  },
  cinder: {
    id: 'cinder', name: 'CINDER', short: 'CINDER',
    x: 520, y: -200, radius: 52,
    kind: 'rock',
    blurb: 'A scorched rock world, close to home.',
    scanTime: 3, data: 10,
    discovery: {
      title: 'ION LANE CHARTED',
      text: 'Cinder survey reveals a stable ion lane: Haven — Vesper. Fuel cost home drops.',
      unlockLane: 'haven-vesper',
    },
  },
  vesper: {
    id: 'vesper', name: 'VESPER', short: 'VESPER',
    x: 1150, y: 350, radius: 68,
    kind: 'ringed',
    blurb: 'A ringed giant. Something sings in its storm.',
    scanTime: 4, data: 25,
    discovery: {
      title: 'VEIL SIGNAL FOUND',
      text: 'Vesper anomaly triangulates a far signal: THE VEIL. A second lane opens.',
      unlockLane: 'vesper-veil',
      reveal: 'veil',
    },
  },
  morrow: {
    id: 'morrow', name: 'MORROW', short: 'MORROW',
    x: 1400, y: 80, radius: 38,
    kind: 'ice',
    blurb: "Vesper's ice moon. Cryo-fuel sleeps under the frost.",
    scanTime: 4, harvestTime: 6, data: 20,
    discovery: {
      title: 'CRYO-FUEL LOCATED',
      text: 'Cryo-fuel deposit mapped under the ice. Hold E to harvest.',
    },
  },
  veil: {
    id: 'veil', name: 'THE VEIL', short: 'VEIL',
    x: 2300, y: 700, radius: 88,
    kind: 'anomaly',
    blurb: 'A far anomaly region. The prize — and the risk.',
    scanTime: 8, data: 60,
    hidden: true, // unknown until Vesper's discovery reveals it
    discovery: {
      title: 'VEIL DATA SECURED',
      text: 'The anomaly answers back. Sixty units of research data. Now: get home.',
    },
  },
};

export const LOCATION_LIST = ['haven', 'cinder', 'vesper', 'morrow', 'veil'];

// Lanes are straight corridors between two locations. A lane only helps once
// unlocked: drag inside it drops from dust drag to lane drag, so the same
// distance costs roughly 40% less fuel.
export const LANES = {
  'haven-vesper': {
    id: 'haven-vesper', from: 'haven', to: 'vesper',
    halfWidth: 90, unlockedBy: 'cinder',
  },
  'vesper-veil': {
    id: 'vesper-veil', from: 'vesper', to: 'veil',
    halfWidth: 90, unlockedBy: 'vesper',
  },
};

export const LANE_LIST = ['haven-vesper', 'vesper-veil'];

// Score data values, for the normalised score in resources.js.
export const DATA_VALUES = { cinder: 10, vesper: 25, morrow: 20, veil: 60 };
