export const ZONES = [
  {
    id: 'reception',
    name: 'Reception',
    shortName: 'Reception',
    subtitle: 'Grand Arrival Desk & Lobby · 15,000 sq. ft.',
    initialYaw: 32,
    nextZone: 'sofa-area',
  },
  {
    id: 'sofa-area',
    name: 'Lounge Area',
    shortName: 'Lounge',
    subtitle: 'Signature Velvet Lounge & Fitness Showcase',
    initialYaw: 0,
    nextZone: 'cabins',
  },
  {
    id: 'cabins',
    name: 'Private Cabins',
    shortName: 'Cabins',
    subtitle: 'Manager & Administrator Consultation Suites',
    initialYaw: 0,
    nextZone: 'wall',
  },
  {
    id: 'wall',
    name: 'Feature Wall',
    shortName: 'Feature Wall',
    subtitle: 'VYOMI Crest Gallery & Main Entrance',
    initialYaw: -12,
    nextZone: 'strength',
  },
  {
    id: 'strength',
    name: 'Strength Floor',
    shortName: 'Strength',
    subtitle: 'Panatta Biomechanics & Free Weights',
    initialYaw: 0,
    nextZone: 'dumbbells',
  },
  {
    id: 'dumbbells',
    name: 'Dumbbell Section',
    shortName: 'Dumbbells',
    subtitle: 'Free Weights, Benches & Mirror Gallery',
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
    shortName: 'Wellness',
    subtitle: 'Steam, Sauna, Ice Bath & Red Light Therapy',
    initialYaw: -15,
    nextZone: 'mens-locker',
  },
  {
    id: 'mens-locker',
    name: "Men's Locker Room",
    shortName: "Men's Locker",
    subtitle: 'Navy & Gold Changing Sanctuary',
    initialYaw: 4,
    nextZone: 'womens-locker',
  },
  {
    id: 'womens-locker',
    name: "Women's Locker Room",
    shortName: "Women's Locker",
    subtitle: 'Ladies Dressing & Vanity Lounge',
    initialYaw: 28,
    nextZone: 'reception',
  },
];

export const ZONE_MAP = Object.fromEntries(ZONES.map((z) => [z.id, z]));

/**
 * Floor-level Matterport-style "Step" ring definitions per room.
 * Placed flat on the floor plane (y = 0.05m, radius = 4.9m–5.2m) along open walkways
 * and entrances so they sit cleanly below eye-level with ~1m architectural breathing room
 * and never obstruct wall logos, mirrors, or the reception desk.
 *
 * Angle convention (matching <a-sky rotation="0 -90 0">):
 *   angleDeg = (0.5 - u) * 360, where u is horizontal image position [0..1].
 */
export const HOTSPOTS_BY_ZONE = {
  reception: [
    { target: 'sofa-area', label: 'Lounge Area', angleDeg: 46, radius: 5.0 },
    { target: 'strength', label: 'Strength Floor', angleDeg: -64, radius: 5.0 },
    { target: 'cabins', label: 'Private Cabins', angleDeg: -108, radius: 5.1 },
    { target: 'wellness', label: 'Wellness Suite', angleDeg: -156, radius: 5.1 },
    { target: 'wall', label: 'Feature Wall', angleDeg: 160, radius: 5.0 },
  ],
  'sofa-area': [
    { target: 'reception', label: 'Back to Reception', angleDeg: 130, radius: 5.0 },
    { target: 'strength', label: 'Strength Floor', angleDeg: -72, radius: 5.0 },
    { target: 'cabins', label: 'Next · Private Cabins', angleDeg: -118, radius: 5.1 },
    { target: 'pilates', label: 'Pilates Studio', angleDeg: -162, radius: 5.2 },
  ],
  cabins: [
    { target: 'reception', label: 'Back to Reception', angleDeg: 144, radius: 5.0 },
    { target: 'pilates', label: 'Pilates Studio', angleDeg: 75, radius: 5.0 },
    { target: 'wall', label: 'Next · Feature Wall', angleDeg: -98, radius: 5.1 },
    { target: 'strength', label: 'Strength Floor', angleDeg: -146, radius: 5.0 },
  ],
  wall: [
    { target: 'reception', label: 'Back to Reception', angleDeg: -126, radius: 5.1 },
    { target: 'mens-locker', label: "Men's Locker", angleDeg: -164, radius: 5.1 },
    { target: 'strength', label: 'Next · Strength Floor', angleDeg: 152, radius: 5.0 },
  ],
  strength: [
    { target: 'dumbbells', label: 'Next · Dumbbell Section', angleDeg: 100, radius: 5.0 },
    { target: 'hyrox', label: 'HYROX Arena', angleDeg: 0, radius: 5.1 },
    { target: 'reception', label: 'Back to Reception', angleDeg: -158, radius: 4.9 },
  ],
  dumbbells: [
    { target: 'strength', label: 'Strength Floor', angleDeg: -79, radius: 5.0 },
    { target: 'hyrox', label: 'Next · HYROX Arena', angleDeg: -115, radius: 5.1 },
    { target: 'reception', label: 'Back to Reception', angleDeg: 115, radius: 5.0 },
  ],
  hyrox: [
    { target: 'pilates', label: 'Next · Pilates Studio', angleDeg: 0, radius: 5.1 },
    { target: 'strength', label: 'Strength Floor', angleDeg: 120, radius: 5.0 },
    { target: 'reception', label: 'Back to Reception', angleDeg: -162, radius: 5.0 },
  ],
  pilates: [
    { target: 'reception', label: 'Back to Reception', angleDeg: 72, radius: 5.0 },
    { target: 'zumba', label: 'Next · Zumba Studio', angleDeg: -158, radius: 5.0 },
  ],
  zumba: [
    { target: 'pilates', label: 'Pilates Studio', angleDeg: 120, radius: 5.0 },
    { target: 'reception', label: 'Back to Reception', angleDeg: 168, radius: 5.0 },
    { target: 'wellness', label: 'Next · Wellness Suite', angleDeg: -155, radius: 5.0 },
  ],
  wellness: [
    { target: 'reception', label: 'Back to Reception', angleDeg: 70, radius: 5.2 },
    { target: 'mens-locker', label: "Next · Men's Locker", angleDeg: -152, radius: 5.0 },
  ],
  'mens-locker': [
    { target: 'reception', label: 'Back to Reception', angleDeg: 148, radius: 5.0 },
    { target: 'womens-locker', label: "Next · Women's Locker", angleDeg: -162, radius: 5.1 },
  ],
  'womens-locker': [
    { target: 'reception', label: 'Back to Reception', angleDeg: 12, radius: 5.0 },
    { target: 'sofa-area', label: 'Next · Lounge Area', angleDeg: 58, radius: 5.1 },
  ],
};
