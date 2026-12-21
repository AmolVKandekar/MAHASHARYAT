import * as THREE from 'three';
import { createPickupTruck } from '../entities/PickupTruck.js';
import { animalRig, animateAnimal } from '../entities/TeamMotion.js';

const { clamp, smoothstep, lerp } = THREE.MathUtils;

const STYLE_TIMINGS = {
  pickup:     { arriveEnd: 3.4, rampEnd: 4.3, unloadEnd: 8.2, yokeEnd: 10.6 },
  procession: { arriveEnd: 3.8, rampEnd: 4.7, unloadEnd: 8.9, yokeEnd: 11.4 },
  champion:   { arriveEnd: 2.9, rampEnd: 3.7, unloadEnd: 7.4, yokeEnd: 9.6 },
};

function groundAt(obj, targetY = 0) {
  obj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(obj);
  if (Number.isFinite(box.min.y)) obj.position.y += targetY - box.min.y;
}

/**
 * Directs the authentic Grand Entry behind the track at EVERY Maharashtra Sharyat ground:
 *  Phase 1: Decorated Bolero-style Pickup stops BEHIND the Phata start line (NEVER enters the track!)
 *  Phase 2: Tailgate ramp opens straight toward the Phata; our Gadimalak (same farmer/rider!)
 *           walks right along with his bulls/horse down the ramp and forward toward the waiting Chhakda!
 *  Phase 3: Animals step into the Chhakda yoke (जूं) beside rivals while the parked Pickup waits behind!
 */
export class EntryCutscene {
  constructor() {
    this.active = false;
    this.group = null;
    this.pickup = null;
    this.rivalPickups = [];
    this.disposables = [];
    this.extraDisposables = [];
    this.leftRig = null;
    this.rightRig = null;
    this.leftCarrier = null;
    this.rightCarrier = null;
    this.riderPivot = null;
    this.leadRope = null;
    this.helpers = [];
    this.playerRef = null;
    this.elapsed = 0;
    this.duration = 10.6;
    this.style = 'pickup';
    this.timings = STYLE_TIMINGS.pickup;
    this.fired = {};
    this.stageTf = null;
    this.onComment = null;
    this.onCheer = null;
    this.onPhaseLabel = null;
    this.tmpPos = new THREE.Vector3();
    this.tmpLook = new THREE.Vector3();
    this.dustTimer = 0;
  }

  start({
    scene,
    assets,
    track,
    config,
    player,
    racers,
    profile,
    mode,
    style = 'pickup',
    particles,
    sampleTerrainY,
    onComment,
    onCheer,
    onPhaseLabel,
  }) {
    this.stop();

    this.active = true;
    this.style = STYLE_TIMINGS[style] ? style : 'pickup';
    this.timings = STYLE_TIMINGS[this.style];
    this.duration = this.timings.yokeEnd;
    this.elapsed = 0;
    this.fired = {};
    this.playerRef = player;
    this.particles = particles;
    this.onComment = onComment;
    this.onCheer = onCheer;
    this.onPhaseLabel = onPhaseLabel;
    this.stageTf = track.getWorldTransform(track.startDist, player.lateral || 0);

    const group = new THREE.Group();
    group.name = 'GrandEntryCutscene';
    this.group = group;
    scene.add(group);

    // Build player's realistic decorated Sharyat Pickup Tempo
    const nightLights = Boolean(config?.season?.night || config?.props?.floodlights);
    const teamBanner = profile?.teamName || 'SHARYAT KING';
    this.pickup = createPickupTruck({
      bodyColor: 0xf4f2ed,
      accentColor: new THREE.Color(player.team.teamPrimary || '#ff6600').getHex(),
      bannerText: teamBanner,
      plateText: 'MH 12 · SR 01',
      nightLights,
    });
    group.add(this.pickup.root);

    // 2 Parked Rival Pickups cleanly on the flat paddock BEHIND the track (no hill/fence clipping!)
    const rivalSpecs = [
      { body: 0xe6e9ef, accent: 0xd4163c, text: 'BAKASUR', plate: 'MH 10 · BK 07', side: -1, z: -18.5 },
      { body: 0x263345, accent: 0x1a68d1, text: 'MATHUR',  plate: 'MH 14 · MT 09', side: 1,  z: -18.5 },
    ];
    this.rivalPickups = [];
    for (const spec of rivalSpecs) {
      const rp = createPickupTruck({
        bodyColor: spec.body,
        accentColor: spec.accent,
        bannerText: spec.text,
        plateText: spec.plate,
        nightLights,
      });
      const rLat = spec.side * Math.min(5.8, Math.max(4.4, track.halfWidth - 2.3));
      rp.root.position.copy(this.stageTf.position)
        .addScaledVector(this.stageTf.tangentXZ, spec.z)
        .addScaledVector(this.stageTf.right, rLat);
      if (typeof sampleTerrainY === 'function') {
        const ty = sampleTerrainY(rp.root.position.x, rp.root.position.z);
        if (Number.isFinite(ty)) rp.root.position.y = Math.max(this.stageTf.position.y, ty);
      }
      // Rear tailgate faces straight toward the Phata start area (clean parallel paddock bay!)
      rp.root.rotation.y = this.stageTf.yaw + Math.PI;
      rp.setRampOpen(0.96);
      group.add(rp.root);
      this.rivalPickups.push(rp);

      // Rival team helper tending each parked pickup's rear ramp!
      const helperSrc = assets.clone('chhakda_cart', true);
      assets.tintMaterials(helperSrc, {
        Jockey_Accent: '#' + spec.accent.toString(16).padStart(6, '0'),
        Jockey_Vest: '#262b33',
      });
      const hPivot = helperSrc.getObjectByName('Jockey_Pivot');
      const hWrap = new THREE.Group();
      if (hPivot) {
        hPivot.parent.remove(hPivot);
        hPivot.position.set(0, 0, 0);
        hPivot.rotation.set(0, 0, 0);
        hWrap.add(hPivot);
        groundAt(hWrap, rp.root.position.y);
      }
      hWrap.position.x = rp.root.position.x + this.stageTf.tangentXZ.x * 4.4 - this.stageTf.right.x * spec.side * 1.45;
      hWrap.position.z = rp.root.position.z + this.stageTf.tangentXZ.z * 4.4 - this.stageTf.right.z * spec.side * 1.45;
      hWrap.rotation.y = this.stageTf.yaw + Math.PI * 0.2 * -spec.side;
      group.add(hWrap);
      this.helpers.push({ wrap: hWrap, baseY: hWrap.position.y, phase: spec.side > 0 ? 1.4 : 0.3 });
      this.disposables.push(hWrap, helperSrc);
    }

    // Authentic Pre-Race Paddock Staging Props BEHIND the track (cones, water bucket, fodder bundle!)
    const propDisposables = [];
    const trackProp = (x) => { propDisposables.push(x); return x; };
    const coneMat = trackProp(new THREE.MeshStandardMaterial({ color: 0xff5a00, roughness: 0.55 }));
    const coneBandMat = trackProp(new THREE.MeshStandardMaterial({ color: 0xf6f6f6, roughness: 0.45 }));
    const coneGeo = trackProp(new THREE.ConeGeometry(0.22, 0.58, 10));
    const coneBandGeo = trackProp(new THREE.CylinderGeometry(0.11, 0.14, 0.12, 10));
    const bucketMat = trackProp(new THREE.MeshStandardMaterial({ color: 0x1e7ab8, roughness: 0.42, metalness: 0.25 }));
    const hayPropMat = trackProp(new THREE.MeshStandardMaterial({ color: 0xd9b34a, roughness: 0.94 }));
    for (const cx of [-2.4, 2.4]) {
      for (const cz of [-10.2, -16.8]) {
        const cone = new THREE.Mesh(coneGeo, coneMat);
        cone.position.copy(this.stageTf.position)
          .addScaledVector(this.stageTf.tangentXZ, cz)
          .addScaledVector(this.stageTf.right, cx);
        cone.position.y = this.stageTf.position.y + 0.29;
        cone.castShadow = true;
        const band = new THREE.Mesh(coneBandGeo, coneBandMat);
        band.position.y = 0.04;
        cone.add(band);
        group.add(cone);
      }
    }
    const bucket = new THREE.Mesh(trackProp(new THREE.CylinderGeometry(0.22, 0.16, 0.36, 10)), bucketMat);
    bucket.position.copy(this.stageTf.position)
      .addScaledVector(this.stageTf.tangentXZ, -11.4)
      .addScaledVector(this.stageTf.right, 2.15);
    bucket.position.y = this.stageTf.position.y + 0.18;
    bucket.castShadow = true;
    const hayBundle = new THREE.Mesh(trackProp(new THREE.CylinderGeometry(0.22, 0.22, 0.68, 8)), hayPropMat);
    hayBundle.position.copy(this.stageTf.position)
      .addScaledVector(this.stageTf.tangentXZ, -12.1)
      .addScaledVector(this.stageTf.right, 2.25);
    hayBundle.position.y = this.stageTf.position.y + 0.22;
    hayBundle.rotation.z = Math.PI / 2;
    hayBundle.castShadow = true;
    group.add(bucket, hayBundle);

    // Lead rope (वेसण/दोरी) linking Gadimalak to the near animal during ramp unload & walk to Phata!
    const ropeMat = trackProp(new THREE.MeshStandardMaterial({ color: 0xffe4b2, roughness: 0.85 }));
    this.leadRope = new THREE.Mesh(trackProp(new THREE.CylinderGeometry(0.018, 0.018, 1, 6)), ropeMat);
    this.leadRope.visible = false;
    group.add(this.leadRope);
    this.extraDisposables = propDisposables;

    // Clone player's ACTUAL equipped animals inside carrier groups (preserves cargo deck / ramp height!)
    const leftKey = mode === 'ghodabail' ? 'marwari_horse' : 'khillar_bull';
    const leftClone = assets.clone(leftKey, true);
    const rightClone = assets.clone('khillar_bull', true);
    if (leftKey === 'marwari_horse') {
      assets.tintMaterials(leftClone, {
        Horse_Coat: player.team.horseCoat,
        Horse_HarnessRed: player.team.jhulColor,
        Horse_Gold: player.team.brassColor,
      });
    } else {
      assets.tintMaterials(leftClone, {
        Bull_Coat: player.team.bullCoat,
        Bull_Saffron: player.team.jhulColor,
        Bull_FestivalRed: player.team.teamSecondary,
        Bull_HornTip: player.team.hornTip,
        Bull_Brass: player.team.brassColor,
      });
    }
    assets.tintMaterials(rightClone, {
      Bull_Coat: player.team.bullCoat2,
      Bull_Saffron: player.team.jhulColor,
      Bull_FestivalRed: player.team.teamSecondary,
      Bull_HornTip: player.team.hornTip,
      Bull_Brass: player.team.brassColor,
    });
    this.leftRig = animalRig(leftClone, leftKey === 'marwari_horse');
    this.rightRig = animalRig(rightClone, false);
    this.leftAnimal = leftClone;
    this.rightAnimal = rightClone;

    this.leftCarrier = new THREE.Group();
    this.rightCarrier = new THREE.Group();
    this.leftCarrier.add(leftClone);
    this.rightCarrier.add(rightClone);

    // Clone our exact same Gadimalak / Rider model from the player's Chhakda cart!
    const cartTemplate = assets.clone('chhakda_cart', true);
    assets.tintMaterials(cartTemplate, {
      Jockey_Accent: player.team.teamPrimary,
      Jockey_Vest: player.team.vestColor,
    });
    const jPivot = cartTemplate.getObjectByName('Jockey_Pivot');
    const riderWrap = new THREE.Group();
    if (jPivot) {
      jPivot.parent.remove(jPivot);
      jPivot.position.set(0, 0, 0);
      jPivot.rotation.set(0, 0, 0);
      riderWrap.add(jPivot);
      groundAt(riderWrap, 0);
    }
    this.riderPivot = riderWrap;
    group.add(this.riderPivot);
    this.disposables.push(leftClone, rightClone, riderWrap, cartTemplate);

    // Animals ride inside pickup bed facing -Z (toward the rear tailgate) so when the pickup
    // parks behind the track facing away (-forward), the animals face STRAIGHT down the ramp toward Phata!
    this.leftCarrier.position.set(-0.46, this.pickup.deckY + 0.04, -1.25);
    this.rightCarrier.position.set(+0.46, this.pickup.deckY + 0.04, -1.25);
    this.leftCarrier.rotation.y = Math.PI;
    this.rightCarrier.rotation.y = Math.PI;
    this.pickup.root.add(this.leftCarrier, this.rightCarrier);

    // Hide player's hitched animals/jockey until Phase 3 (Chhakda waits cleanly at Phata line!)
    if (player.leftAnimal) player.leftAnimal.visible = false;
    if (player.rightAnimal) player.rightAnimal.visible = false;
    if (player.reins) player.reins.visible = false;
    if (player.jockey) player.jockey.visible = false;

    this.racers = racers || [];
    this._fireEvents(0);
  }

  _fireEvents(t) {
    const { arriveEnd, unloadEnd } = this.timings;
    if (!this.fired.arrive && t >= 0.1) {
      this.fired.arrive = true;
      this.onPhaseLabel?.(this.style, 'ARRIVAL');
      this.onComment?.('entryArrival');
    }
    if (!this.fired.unload && t >= arriveEnd) {
      this.fired.unload = true;
      this.onPhaseLabel?.(this.style, 'UNLOAD');
      this.onComment?.('entryUnload');
      this.onCheer?.(1.1);
      if (this.particles && this.stageTf) {
        const p = this.stageTf.position;
        this.particles.spawnGulalCelebration(p.x - this.stageTf.tangentXZ.x * 6, p.y + 0.8, p.z - this.stageTf.tangentXZ.z * 6);
        if (this.style === 'procession') {
          this.particles.spawnGulalCelebration(p.x - this.stageTf.tangentXZ.x * 10 + this.stageTf.right.x * 2.8, p.y + 1.0, p.z - this.stageTf.tangentXZ.z * 10 + this.stageTf.right.z * 2.8);
          this.particles.spawnGulalCelebration(p.x - this.stageTf.tangentXZ.x * 10 - this.stageTf.right.x * 2.8, p.y + 1.0, p.z - this.stageTf.tangentXZ.z * 10 - this.stageTf.right.z * 2.8);
        }
      }
    }
    if (!this.fired.ready && t >= unloadEnd) {
      this.fired.ready = true;
      this.onPhaseLabel?.(this.style, 'READY');
      this.onComment?.('entryReady');
      this.onCheer?.(0.95);
    }
  }

  update(dt, elapsed, track, camera) {
    if (!this.active) return true;
    this.elapsed += dt;
    const t = this.elapsed;
    const { arriveEnd, rampEnd, unloadEnd, yokeEnd } = this.timings;
    const tf = this.stageTf;
    this._fireEvents(t);

    const forward = tf.tangentXZ; // points down the racing track (+Z)
    const right = tf.right;
    const basePos = tf.position;

    // Gentle idle cheer wave on parked rival helpers
    for (const h of this.helpers) {
      h.wrap.position.y = h.baseY + Math.abs(Math.sin(elapsed * 4.5 + h.phase)) * 0.035;
    }

    // Pickup stays BEHIND the track & Phata start line (NEVER enters the racing lanes past 0m!)
    // It rolls in from behind-right paddock and parks at stopZ = -13.5m facing AWAY (-forward),
    // so its rear tailgate ramp (at local z=-3.30) opens directly toward the Phata start line (z = -10.2m -> -7.5m)!
    const stopZ = -13.5;
    const startZ = -27.5;
    const startLat = 1.6;
    const stopLat = 0.0;

    if (t < arriveEnd) {
      const u = clamp(t / arriveEnd, 0, 1);
      const ease = 1 - Math.pow(1 - u, this.style === 'champion' ? 3.1 : 2.2);
      const z = lerp(startZ, stopZ, ease);
      const lat = lerp(startLat, stopLat, smoothstep(u, 0.15, 0.92));
      const speed = (1 - u) * (this.style === 'champion' ? 14 : 10);

      // Compute parked yaw facing AWAY from track (-forward), with gentle pull-in curve during approach
      const curveTurn = (1 - smoothstep(u, 0.25, 0.95)) * 0.36;
      const truckYaw = tf.yaw + Math.PI - curveTurn;

      this.pickup.root.position.copy(basePos)
        .addScaledVector(forward, z)
        .addScaledVector(right, lat);
      this.pickup.root.rotation.y = truckYaw;
      this.pickup.setRampOpen(0);
      this.pickup.update(dt, -speed, elapsed); // wheels spin cleanly backward/reversing-in feel

      animateAnimal(this.leftRig, 0.25, dt, elapsed, 0.1, false, false);
      animateAnimal(this.rightRig, 0.25, dt, elapsed, 0.55, false, false);

      // Gadimalak stands behind the track near the paddock waiting to greet & unload his pair!
      this.riderPivot.visible = true;
      this.riderPivot.position.copy(basePos).addScaledVector(forward, stopZ + 5.2).addScaledVector(right, 2.2);
      this.riderPivot.rotation.y = tf.yaw + Math.PI;

      // Trailing dust behind tires on dirt paddock!
      this.dustTimer -= dt;
      if (this.particles && speed > 1.8 && this.dustTimer <= 0) {
        this.dustTimer = 0.075;
        const p = this.pickup.root.position;
        for (const sx of [-1.0, 1.0]) {
          this.particles.spawnDust(
            p.x + right.x * sx, p.y + 0.15, p.z + right.z * sx,
            (Math.random() - 0.5) * 1.4, 0.65 + Math.random() * 0.5, (Math.random() - 0.5) * 1.4,
            1.35
          );
        }
      }

      // Shot 1: Unobstructed front 3/4 hero view showcasing the realistic Bolero Pickup
      // arriving down the rear paddock alley right between parked rival trucks, stopping BEHIND Phata!
      const pPos = this.pickup.root.position;
      this.tmpPos.copy(pPos)
        .addScaledVector(forward, lerp(-8.6, -7.2, u))
        .addScaledVector(right, lerp(-3.2, -3.4, u));
      this.tmpPos.y = pPos.y + lerp(2.25, 2.45, u);
      this.tmpLook.copy(pPos).addScaledVector(forward, 0.35);
      this.tmpLook.y += 1.48;
      camera.position.lerp(this.tmpPos, 1 - Math.exp(-5.0 * dt));
      camera.lookAt(this.tmpLook);
      if (Math.abs(camera.fov - 52) > 0.2) { camera.fov = 52; camera.updateProjectionMatrix(); }
    } else if (t < unloadEnd) {
      // Pickup parked squarely BEHIND the track at stopZ facing away (-forward)
      this.pickup.root.position.copy(basePos).addScaledVector(forward, stopZ);
      this.pickup.root.rotation.y = tf.yaw + Math.PI;
      this.pickup.update(dt, 0, elapsed);

      const rampT = clamp((t - arriveEnd) / (rampEnd - arriveEnd), 0, 1);
      this.pickup.setRampOpen(smoothstep(rampT, 0, 1));

      if (t >= rampEnd) {
        if (this.leftCarrier.parent !== this.group) {
          this.group.add(this.leftCarrier, this.rightCarrier);
        }
        const walkU = clamp((t - rampEnd) / (unloadEnd - rampEnd), 0, 1);
        const walkSpeed = 2.8;
        // Because pickup sits at stopZ (-13.5) facing -forward:
        //   cargo bed center = stopZ + 1.25 = -12.25
        //   ramp hinge edge  = stopZ + 3.30 = -10.20
        //   ramp ground tip  = -10.20 + rampLen(2.75) = -7.45
        //   walk proudly forward with Gadimalak all the way to Phata Chhakda cart (z = +0.44)!
        const rampStartZ = stopZ + 3.30;
        const rampEndZ = rampStartZ + this.pickup.rampLen;
        const placeAnimal = (carrier, uOff, latOff) => {
          const au = clamp(walkU - uOff, 0, 1) / (1 - uOff);
          const localZ = lerp(stopZ + 1.25, 0.44, smoothstep(au, 0, 1));
          let animalY = this.pickup.deckY + 0.04;
          let pitchTilt = 0;
          if (localZ > rampStartZ && localZ < rampEndZ) {
            const rProg = (localZ - rampStartZ) / this.pickup.rampLen;
            animalY = lerp(this.pickup.deckY + 0.04, 0, rProg);
            pitchTilt = 0.28; // natural downhill step-off angle
          } else if (localZ >= rampEndZ) {
            animalY = 0;
            pitchTilt = 0;
          }
          carrier.position.copy(basePos).addScaledVector(forward, localZ).addScaledVector(right, latOff);
          carrier.position.y = basePos.y + animalY;
          carrier.rotation.set(pitchTilt, tf.yaw, 0);
          return localZ;
        };

        // Subtle natural stagger so left/right lead smoothly down the ramp together!
        const leftZ = placeAnimal(this.leftCarrier, 0.0, 0.56);
        placeAnimal(this.rightCarrier, 0.05, -0.56);

        const proud = this.style === 'procession' && walkU > 0.35;
        animateAnimal(this.leftRig, walkSpeed, dt, elapsed, 0.08, false, proud);
        animateAnimal(this.rightRig, walkSpeed, dt, elapsed, 0.42, false, proud);

        // Gadimalak walks RIGHT ALONGSIDE his bulls/horse all the way from the ramp to the waiting cart!
        const gZ = clamp(leftZ - 0.55, rampEndZ - 1.2, 0.0);
        this.riderPivot.position.copy(basePos).addScaledVector(forward, gZ).addScaledVector(right, 1.55);
        this.riderPivot.position.y = basePos.y + Math.abs(Math.sin(elapsed * 7.8)) * 0.045;
        this.riderPivot.rotation.y = tf.yaw;

        // Visible lead rope (वेसण/दोरी) between Gadimalak's hand and the near bull/horse halter!
        if (this.leadRope) {
          const pA = this.tmpPos.set(
            this.riderPivot.position.x - right.x * 0.15,
            this.riderPivot.position.y + 1.18,
            this.riderPivot.position.z - right.z * 0.15
          );
          const pB = this.tmpLook.set(
            this.leftCarrier.position.x + forward.x * 0.85,
            this.leftCarrier.position.y + 1.12,
            this.leftCarrier.position.z + forward.z * 0.85
          );
          const dx = pB.x - pA.x, dy = pB.y - pA.y, dz = pB.z - pA.z;
          const dist = Math.hypot(dx, dy, dz);
          this.leadRope.visible = dist > 0.1;
          this.leadRope.position.set((pA.x + pB.x) / 2, (pA.y + pB.y) / 2, (pA.z + pB.z) / 2);
          this.leadRope.scale.set(1, dist, 1);
          this.leadRope.quaternion.setFromUnitVectors(
            new THREE.Vector3(0, 1, 0),
            new THREE.Vector3(dx / dist, dy / dist, dz / dist)
          );
        }

        // Light hoof dust puffs as the pair steps down onto the red dirt!
        this.dustTimer -= dt;
        if (this.particles && leftZ >= rampEndZ - 0.3 && this.dustTimer <= 0) {
          this.dustTimer = 0.14;
          const lc = this.leftCarrier.position;
          this.particles.spawnDust(lc.x, basePos.y + 0.1, lc.z - forward.z * 0.4, (Math.random() - 0.5) * 0.7, 0.35, (Math.random() - 0.5) * 0.7, 0.75);
        }
      } else {
        if (this.leadRope) this.leadRope.visible = false;
        animateAnimal(this.leftRig, 0.45, dt, elapsed, 0.1, false, false);
        animateAnimal(this.rightRig, 0.45, dt, elapsed, 0.5, false, false);
        this.riderPivot.position.copy(basePos).addScaledVector(forward, stopZ + 5.8).addScaledVector(right, 1.85);
        this.riderPivot.rotation.y = tf.yaw + Math.PI * 0.92;
      }

      // Shot 2: Dramatic tracking shot following Gadimalak & his pair coming down the ramp toward Phata!
      const u2 = clamp((t - arriveEnd) / (unloadEnd - arriveEnd), 0, 1);
      const camZ = lerp(stopZ + 9.2, 4.8, u2);
      this.tmpPos.copy(basePos)
        .addScaledVector(forward, camZ)
        .addScaledVector(right, lerp(6.8, 5.4, u2));
      this.tmpPos.y = basePos.y + lerp(3.2, 2.55, u2);
      this.tmpLook.copy(basePos).addScaledVector(forward, lerp(stopZ + 3.2, -1.2, u2));
      this.tmpLook.y += 1.35;
      camera.position.lerp(this.tmpPos, 1 - Math.exp(-4.2 * dt));
      camera.lookAt(this.tmpLook);
      if (Math.abs(camera.fov - 50) > 0.2) { camera.fov = 50; camera.updateProjectionMatrix(); }
    } else if (t < yokeEnd) {
      // Phase 3: Pickup remains cleanly parked BEHIND the track while real hitched team readies at Phata!
      if (this.playerRef.leftAnimal) this.playerRef.leftAnimal.visible = true;
      if (this.playerRef.rightAnimal) this.playerRef.rightAnimal.visible = true;
      if (this.playerRef.reins) this.playerRef.reins.visible = true;
      if (this.playerRef.jockey) this.playerRef.jockey.visible = true;
      this.leftCarrier.visible = false;
      this.rightCarrier.visible = false;
      this.riderPivot.visible = false;
      if (this.leadRope) this.leadRope.visible = false;

      const u3 = clamp((t - unloadEnd) / (yokeEnd - unloadEnd), 0, 1);
      this.pickup.root.position.copy(basePos).addScaledVector(forward, stopZ);
      this.pickup.root.rotation.y = tf.yaw + Math.PI;
      this.pickup.setRampOpen(clamp(1 - u3 * 2.0, 0, 1));
      this.pickup.update(dt, 0, elapsed);

      // Shot 3: Low epic heroic glide around hitched Phata lineup -> into launch Chase camera angle
      // (stays at -forward * 9.0 so camera stays cleanly in front of the parked Pickup at -13.5m!)
      const pPos = this.playerRef.root.position;
      this.tmpPos.copy(pPos)
        .addScaledVector(forward, lerp(5.8, -9.0, smoothstep(u3, 0, 1)))
        .addScaledVector(right, lerp(3.6, 0, smoothstep(u3, 0, 1)));
      this.tmpPos.y = pPos.y + lerp(1.9, 4.1, smoothstep(u3, 0, 1));
      this.tmpLook.copy(pPos).addScaledVector(forward, lerp(-1.5, 8.0, u3));
      this.tmpLook.y += 1.65;
      camera.position.lerp(this.tmpPos, 1 - Math.exp(-4.0 * dt));
      camera.lookAt(this.tmpLook);
      const targetFov = lerp(47, 58, u3);
      if (Math.abs(camera.fov - targetFov) > 0.2) { camera.fov = targetFov; camera.updateProjectionMatrix(); }
    } else {
      this.stop();
      return true;
    }

    return false;
  }

  stop() {
    if (this.playerRef) {
      if (this.playerRef.leftAnimal) this.playerRef.leftAnimal.visible = true;
      if (this.playerRef.rightAnimal) this.playerRef.rightAnimal.visible = true;
      if (this.playerRef.reins) this.playerRef.reins.visible = true;
      if (this.playerRef.jockey) this.playerRef.jockey.visible = true;
      this.playerRef = null;
    }
    if (this.pickup) { this.pickup.dispose(); this.pickup = null; }
    for (const rp of this.rivalPickups) rp.dispose();
    this.rivalPickups = [];

    for (const obj of this.disposables) {
      const mats = new Set();
      obj.traverse((ch) => {
        if (ch.isMesh && ch.material) {
          if (Array.isArray(ch.material)) ch.material.forEach((m) => mats.add(m));
          else mats.add(ch.material);
        }
      });
      mats.forEach((m) => m.dispose?.());
    }
    this.disposables = [];
    if (this.extraDisposables) {
      for (const d of this.extraDisposables) d.dispose?.();
      this.extraDisposables = [];
    }
    this.leadRope = null;
    this.helpers = [];

    if (this.group && this.group.parent) this.group.parent.remove(this.group);
    this.group = null;
    this.active = false;
  }
}
