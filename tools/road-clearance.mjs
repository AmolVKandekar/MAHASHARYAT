// Audit a cross-section of the driving surface without a browser or model loads.
// Run with node tools/road-clearance.mjs. Units are metres.
import { getGridLanes } from '../src/game/Grid.js';
import { PlaygroundBuilder } from '../src/tracks/PlaygroundBuilder.js';
import { applySeasonToPlayground, getLevelConfig } from '../src/game/LevelSystem.js';

// Match the two inner vertices of _buildTrackRibbon. Revisit if the road changes.
const roadOffset = 0.045;
const tolerance = 0.01;

function measure(track, geometry, rivals) {
  const offsets = new Set([-4.6, -1.6, 0, 1.6, 4.6, ...getGridLanes(rivals)]);
  const vertices = geometry.attributes.position;
  const { width, widthSegments: n, heightSegments } = geometry.parameters;
  if (!n || n !== heightSegments) throw Error('Expected a square terrain grid');
  const step = width / n;
  const x0 = vertices.getX(0), z0 = vertices.getZ(0);

  // Interpolate on the actual PlaneGeometry triangles instead of evaluating the
  // continuous height function, which does not account for mesh resolution.
  function groundY(x, z) {
    const u = (x - x0) / step, v = (z - z0) / step;
    const i = Math.floor(u), j = Math.floor(v);
    if (i < 0 || j < 0 || i >= n || j >= n) throw Error('Road outside terrain');
    const f = u - i, g = v - j, k = j * (n + 1) + i;
    const a = vertices.getY(k), b = vertices.getY(k + n + 1);
    const c = vertices.getY(k + n + 2), d = vertices.getY(k + 1);
    return f + g < 1 ? a * (1 - f - g) + d * f + b * g : c * (f + g - 1) + b * (1 - f) + d * (1 - g);
  }

  let hits = 0, samples = 0, peak = 0, centerHits = 0;
  for (const s of track.samples) {
    if (s.dist < track.startDist || s.dist > track.finishDist) continue;
    for (const lateral of offsets) {
      const p = s.point.clone().addScaledVector(s.right, lateral);
      const gap = groundY(p.x, p.z) - (p.y + roadOffset);
      if (gap > tolerance) {
        hits++;
        if (lateral === 0) centerHits++;
        peak = Math.max(peak, gap);
      }
      samples++;
    }
  }
  return { hits, samples, centerHits, peakCm: Math.round(peak * 100) };
}

function inspect(level, isMobile) {
  const lv = getLevelConfig(level);
  const config = applySeasonToPlayground(lv.playground, lv.season);
  // Use build's real length, curve and terrain choices. Skip browser-only sky
  // and texture work, then stop once terrain is available.
  const builder = Object.create(PlaygroundBuilder.prototype);
  builder.groundDetail = { map: null, bumpMap: null };
  builder._buildAtmosphere = () => ({});
  const done = Symbol();
  let result;
  builder._buildTrackRibbon = (_, track, lanes, group) => {
    const mesh = group.children[0];
    result = measure(track, mesh.geometry, lanes - 1);
    mesh.geometry.dispose();
    mesh.material.dispose();
    throw done;
  };
  try {
    builder.build(config, {}, { level, isMobile, fastGround:isMobile, numLanes: lv.rivalCount + 1 });
  } catch (err) {
    if (err !== done) throw err;
  }
  return { level, map: config.id, ...result };
}

for (const isMobile of [false, true]) {
  const rows = Array.from({ length: 100 }, (_, i) => inspect(i + 1, isMobile));
  const total = key => rows.reduce((sum, row) => sum + row[key], 0);
  console.log(isMobile ? 'Touch mesh' : 'Desktop mesh', {
    samples: total('samples'), hits: total('hits'), affectedLevels: rows.filter(r => r.hits).length,
    centerAffectedLevels: rows.filter(r => r.centerHits).length,
  });
  console.table(rows.filter(r => r.hits || [1, 5, 19, 28, 29].includes(r.level)));
  if (process.argv.includes('--strict') && total('hits')) process.exitCode = 1;
}
