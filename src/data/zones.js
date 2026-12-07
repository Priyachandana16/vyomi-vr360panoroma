export const ZONES = [
  {
    id: 'reception',
    name: 'Reception',
    shortName: 'Reception',
    subtitle: 'Grand Arrival Lounge · 15,000 sq. ft.',
    initialYaw: 0,
    nextZone: 'cardio',
  },
  {
    id: 'cardio',
    name: 'Cardio Zone',
    shortName: 'Cardio',
    subtitle: 'Endurance & Performance Deck',
    initialYaw: 0,
    nextZone: 'strength',
  },
  {
    id: 'strength',
    name: 'Panatta Strength',
    shortName: 'Strength',
    subtitle: 'Italian Biomechanics & Free Weights',
    initialYaw: 0,
    nextZone: 'hyrox',
  },
  {
    id: 'hyrox',
    name: 'HYROX Arena',
    shortName: 'HYROX',
    subtitle: 'Official Conditioning Turf & Sleds',
    initialYaw: 0,
    nextZone: 'pilates',
  },
  {
    id: 'pilates',
    name: 'Pilates Studio',
    shortName: 'Pilates',
    subtitle: 'Reformer Alignment & Core Sanctuary',
    initialYaw: 0,
    nextZone: 'zumba',
  },
  {
    id: 'zumba',
    name: 'Zumba Studio',
    shortName: 'Zumba',
    subtitle: 'Acoustic Rhythm & Movement Floor',
    initialYaw: 0,
    nextZone: 'wellness',
  },
  {
    id: 'wellness',
    name: 'Wellness Suite',
    shortName: 'Wellness Suite',
    subtitle: 'Recovery, Contrast & Restoration',
    initialYaw: 0,
    nextZone: 'cardio',
  },
];

export const ZONE_MAP = Object.fromEntries(ZONES.map((z) => [z.id, z]));

/**
 * Floor-level Matterport-style "Step" ring definitions per room.
 * Placed flat on the floor plane (y = 0.05m, radius = 4.6m) along natural walkways
 * and entrances so they sit cleanly below eye-level and never obstruct wall logos or desks.
 */
export const HOTSPOTS_BY_ZONE = {
  reception: [
    { target: 'cardio', label: 'Cardio Zone', angleDeg: -52, radius: 4.6 },
    { target: 'strength', label: 'Panatta Strength', angleDeg: 8, radius: 4.6 },
    { target: 'hyrox', label: 'HYROX Arena', angleDeg: 62, radius: 4.6 },
    { target: 'pilates', label: 'Pilates Studio', angleDeg: 118, radius: 4.6 },
    { target: 'zumba', label: 'Zumba Studio', angleDeg: 174, radius: 4.6 },
    { target: 'wellness', label: 'Wellness Suite', angleDeg: -114, radius: 4.6 },
  ],
  cardio: [
    { target: 'reception', label: 'Back to Reception', angleDeg: -145, radius: 4.6 },
    { target: 'strength', label: 'Next Zone · Strength', angleDeg: 20, radius: 4.6 },
  ],
  strength: [
    { target: 'reception', label: 'Back to Reception', angleDeg: -145, radius: 4.6 },
    { target: 'hyrox', label: 'Next Zone · HYROX', angleDeg: 20, radius: 4.6 },
  ],
  hyrox: [
    { target: 'reception', label: 'Back to Reception', angleDeg: -145, radius: 4.6 },
    { target: 'pilates', label: 'Next Zone · Pilates', angleDeg: 20, radius: 4.6 },
  ],
  pilates: [
    { target: 'reception', label: 'Back to Reception', angleDeg: -145, radius: 4.6 },
    { target: 'zumba', label: 'Next Zone · Zumba', angleDeg: 20, radius: 4.6 },
  ],
  zumba: [
    { target: 'reception', label: 'Back to Reception', angleDeg: -145, radius: 4.6 },
    { target: 'wellness', label: 'Next Zone · Wellness Suite', angleDeg: 20, radius: 4.6 },
  ],
  wellness: [
    { target: 'reception', label: 'Back to Reception', angleDeg: -145, radius: 4.6 },
    { target: 'cardio', label: 'Next Zone · Cardio Zone', angleDeg: 20, radius: 4.6 },
  ],
};
