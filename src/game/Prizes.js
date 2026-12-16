// IDs and podium order are part of the career save format.
export const PRIZES = {
  thar:    { name: 'Thar',    paint: '#ef433d' },
  bullet:  { name: 'Bullet',  paint: '#dda342' },
  scooty:  { name: 'Scooty',  paint: '#4ed9bc' },
  tractor: { name: 'Tractor', paint: '#8ac954' },
  coupe:   { name: 'Coupe',   paint: '#ffb419' },
  pickup:  { name: 'Pickup',  paint: '#539bff' },
};

const podiums = [
  ['thar', 'bullet', 'scooty'],
  ['bullet', 'scooty', 'tractor'],
  ['scooty', 'pickup', 'bullet'],
  ['tractor', 'thar', 'scooty'],
  ['pickup', 'tractor', 'bullet'],
  ['coupe', 'bullet', 'thar'],
  ['thar', 'scooty', 'pickup'],
  ['pickup', 'bullet', 'tractor'],
  ['tractor', 'coupe', 'scooty'],
  ['coupe', 'thar', 'bullet'],
];

export function podiumFor(level) {
  return podiums[(level - 1) % podiums.length];
}

// Recover podium awards from older saves, even if the player later
// improves the record. Replays can earn another place once per level.
export function prizePlaces(record) {
  if (Array.isArray(record?.prizePlaces)) return record.prizePlaces;
  return record?.bestRank >= 1 && record.bestRank <= 3 ? [record.bestRank] : [];
}

export function prizeCollection(records) {
  const collection = Object.fromEntries(Object.keys(PRIZES).map(id => [id, 0]));
  for (let level = 1; level <= 100; level++) {
    for (const place of prizePlaces(records[level])) {
      const id = podiumFor(level)[place - 1];
      if (id) collection[id]++;
    }
  }
  return collection;
}
