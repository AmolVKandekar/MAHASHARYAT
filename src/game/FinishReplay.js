import * as THREE from 'three';
import { MAX_TEAMS } from './Grid.js';

const fields = ['distance', 'lateral', 'lateralVel', 'speed', 'jumpY', 'jumpVel',
  'stumbleTimer', 'motionTime', 'isAirborne', 'boosting', 'nitroActive'];
const stride = fields.length + 3;
const capacity = 240;
const angles = ['CHASE', 'TRACKSIDE', 'FINISH LINE'];
const { lerp } = THREE.MathUtils;
const cycleAt = (a, b, t) => lerp(a, b < a ? b+1 : b, t) % 1;

// Record physics samples rather than video. A bounded history includes all
// opponents, both hoof cycles, the wheels and airborne state. Seeking never
// runs AI, collisions, rewards or event handlers.
export class FinishReplay {
  constructor() {
    this.times = new Float64Array(capacity);
    this.frames = new Float64Array(capacity * MAX_TEAMS * stride);
    this.target = new THREE.Vector3();
    this.reset();
  }

  reset() {
    this.count = 0;
    this.elapsed = 0;
    this.last = -Infinity;
    this.index = -1;
    this.hold = 0;
    this.atLine = false;
  }

  record(racers, time) {
    if (!racers[0].finished && time - this.last < 1/90) return;
    const slot = this.count++ % capacity;
    this.times[slot] = this.last = time;
    let n = slot * MAX_TEAMS * stride;
    for (const r of racers) {
      for (const key of fields) this.frames[n++] = r[key];
      this.frames[n++] = r.leftRig.cycle;
      this.frames[n++] = r.rightRig.cycle;
      this.frames[n++] = r.wheelL?.rotation.x || 0;
    }
  }

  start(player, teamCount) {
    if (this.count < 2) return false;
    this.first = Math.max(0, this.count - capacity);
    this.crossing = Math.min(this.last, player.finishTime);
    this.span = Math.min(2.1, this.crossing - this.times[this.first % capacity]);
    this.finishLane = player.lateral;
    this.side = player.lateral > 0 ? 1 : -1;
    // Pick one side for the whole tracking shot. A rival alongside can
    // occupy almost the entire frame from a low camera in the next lane.
    const clearance = [6, 6];
    const finalGap = [6, 6];
    for (let i = this.first; i < this.count; i++) {
      const slot = i % capacity;
      const t = this.crossing - this.times[slot];
      if (t > this.span * 2/3) continue;
      const gap = t < this.span/3 ? finalGap : clearance;
      const base = slot * MAX_TEAMS * stride;
      gap[0] = Math.min(gap[0], 7.8 - this.frames[base+1]);
      gap[1] = Math.min(gap[1], 7.8 + this.frames[base+1]);
      for (let j = 1; j < teamCount; j++) {
        const rival = base + j*stride;
        if (Math.abs(this.frames[rival] - this.frames[base]) > 6) continue;
        const lane = this.frames[rival+1] - this.frames[base+1];
        const side = lane < 0 ? 1 : 0;
        gap[side] = Math.min(gap[side], Math.abs(lane));
      }
    }
    this.trackingSide = clearance[0] === clearance[1] ? this.side : clearance[1] > clearance[0] ? 1 : -1;
    this.crowding = 1 - THREE.MathUtils.smoothstep(Math.max(...clearance), 3.4, 5.9);
    this.finishSide = finalGap[0] === finalGap[1] ? -this.trackingSide : finalGap[1] > finalGap[0] ? 1 : -1;
    if (Math.abs(this.finishLane) > 2.5) this.finishSide = Math.sign(this.finishLane);
    this.duration = this.span * 3;
    return this.span > .5;
  }

  seek(racers, track, progress) {
    const t = this.crossing - (1 - progress)*this.span;
    let lo = this.first, hi = this.count - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (this.times[mid % capacity] < t) lo = mid;
      else hi = mid;
    }
    const t0 = this.times[lo % capacity], t1 = this.times[hi % capacity];
    const span = t1 - t0;
    const alpha = span > 0 ? THREE.MathUtils.clamp((t - t0) / span, 0, 1) : 0;
    const data = this.frames;
    let a = (lo % capacity) * MAX_TEAMS * stride;
    let b = (hi % capacity) * MAX_TEAMS * stride;
    for (const r of racers) {
      for (const key of fields) {
        r[key] = typeof r[key] === 'boolean' ? Boolean(data[alpha < .5 ? a : b]) : lerp(data[a], data[b], alpha);
        a++; b++;
      }
      r.leftRig.cycle = cycleAt(data[a++], data[b++], alpha);
      r.rightRig.cycle = cycleAt(data[a++], data[b++], alpha);
      const wheel = lerp(data[a++], data[b++], alpha);
      if (r.wheelL) r.wheelL.rotation.x = wheel;
      if (r.wheelR) r.wheelR.rotation.x = wheel;
      r.syncTransformToTrack(track);
      r._animateRig(0);
    }
  }

  update(dt, racers, track, camera) {
    if (this.atLine) {
      this.hold += dt;
      return this.hold >= 1.35;
    }
    this.elapsed = Math.min(this.duration, this.elapsed + dt);
    const progress = this.elapsed / this.duration;
    this.atLine = progress >= 1;
    this.seek(racers, track, progress);
    const index = Math.min(2, Math.floor(progress * 3));
    const p = progress * 3 - index;
    const player = racers[0];
    const root = player.root;
    const yaw = track.sampleAtDistance(track.startDist + player.distance).yaw;
    const sin = Math.sin(yaw), cos = Math.cos(yaw);
    // Stay on the road side of the fence, including on a banked turn.
    let forward, across, height, lookHeight, lookAhead, fov;
    if (index === 0) {
      forward = -8.5 + p*2.4;
      across = this.side * (2.8 - p*1.4);
      height = 5.7 - p*2.4;
      lookHeight = 1.2; lookAhead = 1.7; fov = 44;
    } else if (index === 1) {
      forward = 2.75 - p*3.7;
      across = this.trackingSide * (4.4 - 1.5*this.crowding);
      height = 1.35 + .65*p + this.crowding * 2.75;
      lookHeight = 1.27; lookAhead = .15; fov = 51;
    } else {
      // Pan from beside the timing line. Keep the whole team and the
      // chequered strip in the shot at the crossing, even in portrait.
      const edge = THREE.MathUtils.clamp(this.finishLane - this.finishSide * 5.6,
        -track.halfWidth + 1.8, track.halfWidth - 1.8);
      const mount = track.getWorldTransform(track.finishDist, edge);
      camera.position.copy(mount.position).addScaledVector(mount.tangentXZ, 1.45);
      camera.position.y += 4.65;
      this.target.copy(root.position).addScaledVector(mount.tangentXZ, .24);
      this.target.y += 1.06;
      camera.lookAt(this.target);
      const dist = camera.position.distanceTo(this.target);
      const frameHeight = Math.max(5.1, 7.1/camera.aspect);
      camera.fov = THREE.MathUtils.radToDeg(2*Math.atan2(frameHeight/2, dist));
      camera.updateProjectionMatrix();
      this.index = index;
      this.angle = angles[index];
      return false;
    }
    const extra = Math.min(1.6, Math.max(1, 1.18 / camera.aspect));
    const pos = root.position;
    // Account for the track's lateral axis pointing left in camera space.
    across = THREE.MathUtils.clamp(across * extra, player.lateral - 6.2, player.lateral + 6.2) / extra;
    camera.position.set(pos.x + (sin*forward + cos*across)*extra,
      pos.y + height, pos.z + (cos*forward - sin*across)*extra);
    this.target.set(pos.x + sin*lookAhead, pos.y + lookHeight, pos.z + cos*lookAhead);
    camera.lookAt(this.target);
    if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    this.index = index;
    this.angle = angles[index];
    return false;
  }
}
