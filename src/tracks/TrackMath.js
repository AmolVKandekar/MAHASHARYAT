import * as THREE from 'three';

const WORLD_UP = new THREE.Vector3(0, 1, 0);

/**
 * Generates smooth, arc-length parameterized 3D tracks for all 10 playgrounds:
 * straightaways (with Ghat slope), S-curves, riverside sweeps, coastal curves,
 * oval arenas, and highland fort runs.
 */
export class TrackPath {
  constructor(layoutConfig) {
    this.layout = layoutConfig;
    this.isClosed = Boolean(layoutConfig.isClosed);
    this.halfWidth = layoutConfig.halfWidth ?? 8.2;

    const controlPoints = buildControlPoints(layoutConfig);
    this.curve = new THREE.CatmullRomCurve3(controlPoints, this.isClosed, 'catmullrom', 0.45);

    // Pre-sample dense uniform arc-length lookup table for fast O(1) terrain & racer queries
    this.totalLength = this.curve.getLength();
    this.sampleCount = Math.max(240, Math.min(760, Math.round(this.totalLength * 0.85)));
    this.samples = [];

    for (let i = 0; i <= this.sampleCount; i++) {
      const u = i / this.sampleCount;
      const point = this.curve.getPointAt(this.isClosed ? u % 1 : Math.min(1, u));
      const tangent = this.curve.getTangentAt(this.isClosed ? u % 1 : Math.min(1, u)).normalize();
      const tangentXZ = new THREE.Vector3(tangent.x, 0, tangent.z).normalize();
      const right = new THREE.Vector3().crossVectors(tangentXZ, WORLD_UP).normalize();
      const yaw = Math.atan2(tangentXZ.x, tangentXZ.z);
      const pitch = -Math.asin(THREE.MathUtils.clamp(tangent.y, -0.5, 0.5));
      this.samples.push({
        dist: u * this.totalLength,
        u,
        point,
        tangent,
        tangentXZ,
        right,
        yaw,
        pitch,
      });
    }

    // Race start & finish distances along track
    if (this.isClosed) {
      this.startDist = 0;
      this.finishDist = this.totalLength;
      this.raceLength = this.totalLength;
    } else {
      this.startDist = 18;
      this.finishDist = this.totalLength - 28;
      this.raceLength = this.finishDist - this.startDist;
    }

    // Bounding box of track for terrain sizing
    this.bounds = new THREE.Box3();
    for (const s of this.samples) {
      this.bounds.expandByPoint(s.point);
    }
    this.center = new THREE.Vector3();
    this.bounds.getCenter(this.center);
  }

  wrapDist(dist) {
    if (this.isClosed) {
      return ((dist % this.totalLength) + this.totalLength) % this.totalLength;
    }
    return THREE.MathUtils.clamp(dist, 0, this.totalLength);
  }

  sampleAtDistance(dist) {
    const d = this.wrapDist(dist);
    const f = (d / this.totalLength) * this.sampleCount;
    const i0 = Math.min(this.sampleCount - 1, Math.floor(f));
    const i1 = i0 + 1;
    const alpha = f - i0;

    const a = this.samples[i0];
    const b = this.samples[i1];

    const point = new THREE.Vector3().lerpVectors(a.point, b.point, alpha);
    const tangent = new THREE.Vector3().lerpVectors(a.tangent, b.tangent, alpha).normalize();
    const tangentXZ = new THREE.Vector3(tangent.x, 0, tangent.z).normalize();
    const right = new THREE.Vector3().crossVectors(tangentXZ, WORLD_UP).normalize();
    const yaw = Math.atan2(tangentXZ.x, tangentXZ.z);
    const pitch = -Math.asin(THREE.MathUtils.clamp(tangent.y, -0.5, 0.5));

    return { dist: d, u: d / this.totalLength, point, tangent, tangentXZ, right, yaw, pitch };
  }

  getWorldTransform(dist, lateralOffset = 0) {
    const s = this.sampleAtDistance(dist);
    const position = s.point.clone().addScaledVector(s.right, lateralOffset);
    return {
      position,
      tangent: s.tangent,
      tangentXZ: s.tangentXZ,
      right: s.right,
      yaw: s.yaw,
      pitch: s.pitch,
      u: s.u,
    };
  }

  /**
   * Computes minimum horizontal distance from (x, z) to the track centerline,
   * returning { dist, signedLateral, trackY, u } for seamless terrain sculpting.
   */
  nearestTrackInfo(x, z) {
    let bestSq = Infinity;
    let bestIdx = 0;

    // Coarse pass (step 6) then local refine for super fast terrain building on 800m tracks
    const step = 6;
    for (let i = 0; i <= this.sampleCount; i += step) {
      const p = this.samples[i].point;
      const dx = x - p.x;
      const dz = z - p.z;
      const sq = dx * dx + dz * dz;
      if (sq < bestSq) {
        bestSq = sq;
        bestIdx = i;
      }
    }

    const start = Math.max(0, bestIdx - step - 1);
    const end = Math.min(this.sampleCount, bestIdx + step + 1);
    for (let i = start; i <= end; i++) {
      const p = this.samples[i].point;
      const dx = x - p.x;
      const dz = z - p.z;
      const sq = dx * dx + dz * dz;
      if (sq < bestSq) {
        bestSq = sq;
        bestIdx = i;
      }
    }

    const s = this.samples[bestIdx];
    const dx = x - s.point.x;
    const dz = z - s.point.z;
    const signedLateral = dx * s.right.x + dz * s.right.z;

    return {
      dist: Math.sqrt(bestSq),
      signedLateral,
      trackY: s.point.y,
      u: s.u,
    };
  }
}

function buildControlPoints(cfg) {
  const pts = [];
  const type = cfg.type;
  const len = cfg.length ?? 680;
  const extraCurve = cfg.extraCurve ?? 0; // Dynamic curviness scaling at higher difficulty levels!

  if (type === 'straight') {
    const segs = 24;
    const slopeDrop = cfg.slopeDrop ?? 0;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const z = -len * 0.5 + t * len;
      const env = Math.sin(t * Math.PI);
      // Natural organic countryside meander + rolling ghat swells (never robotic ruler-straight!)
      const organicSway = (Math.sin(t * Math.PI * 2.0) * 5.2 + Math.sin(t * Math.PI * 4.5) * 2.1) * env;
      const levelBend = extraCurve > 0 ? Math.sin(t * Math.PI * 2.5) * extraCurve * env : 0;
      const x = organicSway + levelBend;
      const rollingHills = (Math.sin(t * Math.PI * 3.0) * 1.65 + Math.cos(t * Math.PI * 5.0) * 0.65) * env;
      const y = slopeDrop * Math.cos(t * Math.PI * 0.5) * (1 - t * 0.12) + rollingHills;
      pts.push(new THREE.Vector3(x, y, z));
    }
  } else if (type === 'scurve') {
    const segs = 30;
    const amp = (cfg.curveAmp ?? 44) + extraCurve * 0.72;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const z = -len * 0.5 + t * len;
      const envelope = Math.sin(t * Math.PI);
      const x = (Math.sin(t * Math.PI * 3.0) * amp + Math.sin(t * Math.PI * 1.5) * 14) * envelope;
      const y = (Math.sin(t * Math.PI * 4.0) * 2.2 + Math.cos(t * Math.PI * 2.0) * 1.0) * envelope;
      pts.push(new THREE.Vector3(x, y, z));
    }
  } else if (type === 'gentle_curve') {
    const segs = 28;
    const bend = (cfg.curveAmp ?? 56) + extraCurve * 0.62;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const z = -len * 0.5 + t * len;
      const env = Math.sin(t * Math.PI);
      const x = Math.sin(t * Math.PI) * bend + Math.sin(t * Math.PI * 3.5) * (9 + extraCurve * 0.4) * env;
      const y = 0.8 + Math.sin(t * Math.PI * 3.0) * 1.15 * env;
      pts.push(new THREE.Vector3(x, y, z));
    }
  } else if (type === 'coastal_wind') {
    const segs = 32;
    const amp = (cfg.curveAmp ?? 42) + extraCurve * 0.65;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const z = -len * 0.5 + t * len;
      const env = Math.sin(t * Math.PI);
      const x = (Math.sin(t * Math.PI * 3.5) * amp + Math.cos(t * Math.PI * 2.0) * 16) * env;
      const y = 1.4 + (Math.sin(t * Math.PI * 3.0) * 2.4 + Math.cos(t * Math.PI * 5.0) * 0.7) * env;
      pts.push(new THREE.Vector3(x, y, z));
    }
  } else if (type === 'oval') {
    const rx = cfg.radiusX ?? 88;
    const rz = cfg.radiusZ ?? 150;
    const segs = 36;
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const pow = 0.84;
      const x = Math.sign(ca) * Math.pow(Math.abs(ca), pow) * rx;
      const z = Math.sign(sa) * Math.pow(Math.abs(sa), pow) * rz;
      const y = cfg.undulation ? Math.sin(a * 2) * cfg.undulation + Math.cos(a * 3) * (cfg.undulation * 0.35) : 0;
      pts.push(new THREE.Vector3(x, y, z));
    }
  } else if (type === 'plateau_run') {
    const segs = 32;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const z = -len * 0.5 + t * len;
      const env = Math.sin(t * Math.PI);
      const x = (Math.sin(t * Math.PI * 3.0) * (34 + extraCurve * 0.55) + Math.sin(t * Math.PI * 1.5) * 14) * env;
      const y = 4.2 * Math.sin(t * Math.PI) + Math.sin(t * Math.PI * 4.0) * 1.6 * env + t * 4.5;
      pts.push(new THREE.Vector3(x, y, z));
    }
  }

  return pts;
}
