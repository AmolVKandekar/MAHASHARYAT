import * as THREE from 'three';
import { HIT_REACH } from '../game/JumpCue.js';
import { batchModel } from '../assets/SurfaceDetail.js';
import { animateAnimal, animalRig, groundContact, makeReins, updateReins } from './TeamMotion.js';

export const RACE_MODES = {
  bailgada: {
    id: 'bailgada',
    name: 'Bailgada Sharyat',
    marathi: 'बैलगाडा शर्यत',
    subtitle: 'Twin Khillar Bulls + Chhakda',
    baseMaxSpeed: 19.8,
    accel: 10.8,
    boostMult: 1.24,
    nitroMult: 1.42,
    steerRate: 6.6,
    staminaDrain: 24,
    staminaRegen: 13,
    mudFactor: 0.90,
    stats: { speed: 84, torque: 96, grip: 95, stamina: 92 },
  },
  ghodabail: {
    id: 'ghodabail',
    name: 'Ghoda-Bail Sharyat',
    marathi: 'घोडा-बैल शर्यत',
    subtitle: 'Marwari Horse + Khillar Bull + Chhakda',
    baseMaxSpeed: 21.8,
    accel: 11.4,
    boostMult: 1.28,
    nitroMult: 1.46,
    steerRate: 7.5,
    staminaDrain: 29,
    staminaRegen: 14,
    mudFactor: 0.84,
    stats: { speed: 98, torque: 84, grip: 86, stamina: 82 },
  },
};

const RIVAL_PALETTES = [
  // Index 0 placeholder overridden live by Player Profile + Inventory Loadout!
  {
    name: 'Sarja - Raja',
    bullCoat: '#ede8de',
    bullCoat2: '#e4ded2',
    horseCoat: '#7a3415',
    teamPrimary: '#ff6600',
    teamSecondary: '#d91c1c',
    vestColor: '#b81818',
    cartWood: '#6b3817',
    cartRim: '#d41b17',
    cartHub: '#f0b829',
    jhulColor: '#f76b0c',
    hornTip: '#eb3012',
    brassColor: '#f2bd2e',
  },
  // Rival 1: Famous Maharashtra Sharyat Legend!
  {
    name: 'Bakasur - Sonya',
    bullCoat: '#c9c4be',
    bullCoat2: '#beb8b0',
    horseCoat: '#221b19',
    teamPrimary: '#d4163c',
    teamSecondary: '#f2b824',
    vestColor: '#283655',
    cartWood: '#522810',
    cartRim: '#c91432',
    cartHub: '#ffd43b',
    jhulColor: '#d4163c',
    hornTip: '#ffaa00',
    brassColor: '#f2bd2e',
  },
  // Rival 2: Legendary Rival Duo!
  {
    name: 'Mathur - Mehbub',
    bullCoat: '#e5d4b3',
    bullCoat2: '#d8c5a0',
    horseCoat: '#eae6de',
    teamPrimary: '#1a68d1',
    teamSecondary: '#ff9500',
    vestColor: '#164a8a',
    cartWood: '#5e3416',
    cartRim: '#1a68d1',
    cartHub: '#ff9500',
    jhulColor: '#1a68d1',
    hornTip: '#ff4800',
    brassColor: '#f2bd2e',
  },
  // Rival 3 (Unlocked Level 21+ 4-Cart Heat):
  {
    name: 'Sundar - Lakshya',
    bullCoat: '#a8643a',
    bullCoat2: '#96552f',
    horseCoat: '#542611',
    teamPrimary: '#148f48',
    teamSecondary: '#f5b822',
    vestColor: '#115e32',
    cartWood: '#3d2412',
    cartRim: '#148f48',
    cartHub: '#f5b822',
    jhulColor: '#148f48',
    hornTip: '#ffd226',
    brassColor: '#f2bd2e',
  },
  {
    name: 'Raiba - Shera',
    bullCoat: '#50423b', bullCoat2: '#eddfc9', horseCoat: '#46261e',
    teamPrimary: '#923adc', teamSecondary: '#ffce47', vestColor: '#53258c',
    cartWood: '#472b1c', cartRim: '#913ddd', cartHub: '#ffc341',
    jhulColor: '#8839c7', hornTip: '#ffdd50', brassColor: '#ffc74d',
  },
];

const _dustFwd = new THREE.Vector3();
const _dustRight = new THREE.Vector3();

export class SharyatRacer {
  constructor({ assets, mode = 'bailgada', laneIndex = 0, isPlayer = false, teamIndex = 0, loadout = null, customTeamName = null, lightRivals = false }) {
    this.assets = assets;
    this.mode = mode;
    this.spec = RACE_MODES[mode] || RACE_MODES.bailgada;
    this.isPlayer = isPlayer;
    this.teamIndex = teamIndex;
    this.loadout = isPlayer ? loadout : null;

    const basePalette = { ...RIVAL_PALETTES[teamIndex % RIVAL_PALETTES.length] };
    if (isPlayer && loadout && loadout.visuals) {
      const v = loadout.visuals;
      basePalette.bullCoat = v.bullCoat || basePalette.bullCoat;
      basePalette.bullCoat2 = v.bullCoat2 || basePalette.bullCoat2;
      basePalette.horseCoat = v.horseCoat || basePalette.horseCoat;
      basePalette.teamPrimary = v.pheta || basePalette.teamPrimary;
      basePalette.teamSecondary = v.trim || basePalette.teamSecondary;
      basePalette.vestColor = v.vest || basePalette.vestColor;
      basePalette.cartWood = v.cartWood || basePalette.cartWood;
      basePalette.cartRim = v.cartRim || basePalette.cartRim;
      basePalette.cartHub = v.cartHub || basePalette.cartHub;
      basePalette.jhulColor = v.jhulColor || basePalette.jhulColor;
      basePalette.hornTip = v.hornTip || basePalette.hornTip;
      basePalette.brassColor = v.brassColor || basePalette.brassColor;
    }
    if (isPlayer && customTeamName) {
      basePalette.name = `${customTeamName} (You)`;
    }
    this.team = basePalette;
    this.laneIndex = laneIndex;

    // Core track coordinates & motion
    this.distance = 0;
    this.lateral = 0;
    this.lateralVel = 0;
    this.speed = 0;
    this.stamina = 100;
    this.boosting = false;

    // TIMED NITRO SYSTEM (N / Shift)
    this.nitroCharge = 45;     // Starts at 45% so players can build & unleash Nitro mid-race!
    this.nitroActive = false;
    this.nitroTimeLeft = 0;
    this.nitroMaxDur = this.loadout ? this.loadout.nitroDuration : 3.5;

    // CAPS LOCK JUMP PHYSICS
    this.jumpY = 0;
    this.jumpPitch = 0;
    this.jumpVel = 0;
    this.isAirborne = false;
    this.jumpCooldown = 0;
    this.stumbleTimer = 0;

    this.finished = false;
    this.finishTime = 0;

    // Animation & AI personality
    this.gallopPhase = Math.random() * Math.PI * 2;
    this.dustTimer = 0;
    this.nitroFxTimer = 0;
    this.aiTargetLane = 0;
    this.aiBaseTalent = teamIndex === 1 ? 1.035 : teamIndex === 3 ? 1.015 : teamIndex === 4 ? 1 : 0.975;
    this.aiBoostTimer = 1.2 + Math.random() * 2.0;
    this.aiLaneTimer = 1.8 + Math.random() * 2.4;

    this.root = new THREE.Group();
    this.root.name = isPlayer ? 'PlayerRacer' : `AIRacer_${teamIndex}`;
    this._assembleRig(lightRivals);
  }

  _assembleRig(lightRivals) {
    const variant = this.isPlayer ? '' : lightRivals ? '_race_rival' : '_rival';
    const model = key => this.assets.clone(key + variant, true);
    this.cart = model('chhakda_cart');
    this.cart.position.set(0, 0, -1.60);
    this.assets.tintMaterials(this.cart, {
      Cart_TeakWood: this.team.cartWood,
      Cart_Saffron: this.team.teamPrimary,
      Cart_Crimson: this.team.cartRim,
      Cart_Gold: this.team.cartHub,
      Jockey_Accent: this.team.teamPrimary,
      Jockey_Vest: this.team.vestColor,
    });
    this.root.add(this.cart);

    this.wheelL = this.cart.getObjectByName('Wheel_L');
    this.wheelR = this.cart.getObjectByName('Wheel_R');
    this.jockey = this.cart.getObjectByName('Jockey_Pivot');

    const leftModelKey = this.mode === 'ghodabail' ? 'marwari_horse' : 'khillar_bull';
    this.leftAnimal = model(leftModelKey);
    this.leftAnimal.position.set(+0.58, 0, +0.44);
    if (leftModelKey === 'marwari_horse') {
      this.assets.tintMaterials(this.leftAnimal, {
        Horse_Coat: this.team.horseCoat,
        Horse_HarnessRed: this.team.jhulColor,
        Horse_Gold: this.team.brassColor,
      });
    } else {
      this.assets.tintMaterials(this.leftAnimal, {
        Bull_Coat: this.team.bullCoat,
        Bull_Saffron: this.team.jhulColor,
        Bull_FestivalRed: this.team.teamSecondary,
        Bull_HornTip: this.team.hornTip,
        Bull_Brass: this.team.brassColor,
      });
    }
    this.root.add(this.leftAnimal);
    this.leftRig = animalRig(this.leftAnimal, leftModelKey === 'marwari_horse');

    this.rightAnimal = model('khillar_bull');
    this.rightAnimal.position.set(-0.58, 0, +0.44);
    this.assets.tintMaterials(this.rightAnimal, {
      Bull_Coat: this.team.bullCoat2,
      Bull_Saffron: this.team.jhulColor,
      Bull_FestivalRed: this.team.teamSecondary,
      Bull_HornTip: this.team.hornTip,
      Bull_Brass: this.team.brassColor,
    });
    this.root.add(this.rightAnimal);
    this.rightRig = animalRig(this.rightAnimal, false);
    for (const rig of [this.cart, this.leftAnimal, this.rightAnimal]) batchModel(rig, this.isPlayer);
    this.grip = this.cart.getObjectByName('Rein_Grip');
    this.reins = makeReins();
    this.contact = groundContact();
    this.root.add(this.reins, this.contact);
    this.motionTime = this.teamIndex * 1.79;
  }

  dispose() {
    this.mobileShadows?.dispose();
    const mats = new Set();
    this.root.traverse(node => {
      if (!node.material) return;
      if (node.userData.batched || node === this.contact || node === this.reins) node.geometry.dispose();
      mats.add(node.material);
    });
    for (const mat of mats) mat.dispose();
  }

  reset(track, startLateral) {
    this.distance = 0;
    this.lateral = startLateral;
    this.aiTargetLane = startLateral;
    this.lateralVel = 0;
    this.speed = 0;
    this.stamina = 100;
    this.boosting = false;

    this.nitroCharge = 45;
    this.nitroActive = false;
    this.nitroTimeLeft = 0;

    this.jumpY = 0;
    this.jumpPitch = 0;
    this.jumpVel = 0;
    this.isAirborne = false;
    this.jumpCooldown = 0;
    this.stumbleTimer = 0;

    this.finished = false;
    this.finishTime = 0;
    this.celebrating = false;
    this.setGulalCoating(false);
    this.syncTransformToTrack(track);
    this._animateRig(0);
  }

  /**
   * Covers ALL bulls, horse, jockey & Chhakda cart with vibrant Maharashtra festive GULAL powder!
   */
  setGulalCoating(active, intensity = 0.42) {
    if (!this._gulalCache) {
      this._gulalCache = [];
      const seen = new Set();
      this.root.traverse((ch) => {
        if (ch.isMesh && ch !== this.contact && !ch.isInstancedMesh && ch.material?.color && !seen.has(ch.material)) {
          seen.add(ch.material);
          this._gulalCache.push({
            mat: ch.material,
            baseColor: ch.material.color.clone(),
            baseEmissive: ch.material.emissive ? ch.material.emissive.clone() : null,
          });
        }
      });
    }
    const gulalPink = new THREE.Color(0xff2a85);
    const gulalSaffron = new THREE.Color(0xff7700);
    this._gulalCache.forEach((entry, idx) => {
      if (active) {
        const tint = idx % 3 === 0 ? gulalSaffron : gulalPink;
        entry.mat.color.copy(entry.baseColor).lerp(tint, intensity*.76);
        if (entry.mat.emissive && entry.baseEmissive) {
          entry.mat.emissive.copy(entry.baseEmissive).lerp(tint, intensity * 0.22);
        }
      } else {
        entry.mat.color.copy(entry.baseColor);
        if (entry.mat.emissive && entry.baseEmissive) {
          entry.mat.emissive.copy(entry.baseEmissive);
        }
      }
    });
  }

  /**
   * Triggers Timed NITRO Surge (N / Shift or HUD button) for several exhilarating seconds!
   */
  tryTriggerNitro() {
    if (this.nitroActive || this.nitroCharge < 35 || this.finished) return false;
    const ratio = this.nitroCharge / 100;
    this.nitroActive = true;
    this.nitroTimeLeft = Math.max(1.8, this.nitroMaxDur * ratio);
    this.nitroCharge = 0;
    return true;
  }

  /**
   * Triggers realistic Caps Lock JUMP arc over road holes, stones, logs & hay bales!
   */
  tryJump() {
    if (this.isAirborne || this.jumpCooldown > 0 || this.speed < 2.5) return false;
    const jp = this.loadout ? this.loadout.jumpPower : 1.0;
    this.isAirborne = true;
    this.jumpVel = 8.9 * jp;
    this.jumpCooldown = 0.25;
    return true;
  }

  update(dt, track, surface, input, raceState, raceTime, allRacers, particles, levelConfig, obstacles = [], onEvent = null, drawPose = true) {
    const maxLat = track.halfWidth - 1.85;
    const lvCfg = levelConfig || {
      playerSpeedScale: 1.0,
      aiSpeedRatio: 0.95,
      aiAccelScale: 0.96,
      aiBoostRate: 0.38,
      aiNitroChance: 0.20,
      aiFinalSurge: 1.04,
      staminaDrainMult: 1.0,
      progress: 0,
      season: { staminaRegenMod: 1.0 },
    };

    const gearSpeed = this.loadout ? this.loadout.speedMult : 1.0;
    const gearTorque = this.loadout ? this.loadout.torqueMult : 1.0;
    const gearGrip = this.loadout ? this.loadout.gripMult : 1.0;
    const gearStamina = this.loadout ? this.loadout.staminaMult : 1.0;
    const gearNitroRate = this.loadout ? this.loadout.nitroChargeRate : 1.0;

    if (this.jumpCooldown > 0) this.jumpCooldown = Math.max(0, this.jumpCooldown - dt);
    if (this.stumbleTimer > 0) this.stumbleTimer = Math.max(0, this.stumbleTimer - dt);

    let throttle = 0;
    let steer = 0;
    let wantBoost = false;

    if (raceState === 'racing') {
      if (this.finished) {
        throttle = 0.24;
      } else if (this.isPlayer) {
        throttle = input.brake ? 0 : input.throttle;
        steer = input.steer;
        wantBoost = input.boost;
      } else {
        // Challenging Level 1..100 AI Jockey with hazard dodging, jumping & Nitro!
        const racePct = THREE.MathUtils.clamp(this.distance / track.raceLength, 0, 1);
        const finalSurge = racePct > 0.70 ? lvCfg.aiFinalSurge : 1.0;

        this.aiBoostTimer -= dt;
        if (this.aiBoostTimer <= 0) {
          const boostDuration = 0.85 + lvCfg.aiBoostRate * 1.45;
          if (this.stamina > 24 && (Math.random() < lvCfg.aiBoostRate || racePct > 0.74)) {
            wantBoost = true;
          }
          if (this.aiBoostTimer < -boostDuration) {
            this.aiBoostTimer = Math.max(0.8, 3.2 - lvCfg.aiBoostRate * 2.1) + Math.random() * 1.3;
          }
        }

        // High-level AI rivals can ignite Timed Nitro too!
        if (!this.nitroActive && this.nitroCharge >= 75 && racePct > 0.35 && Math.random() < lvCfg.aiNitroChance * dt * 0.9) {
          this.tryTriggerNitro();
        }

        // AI spots upcoming road holes / stones and jumps or swerves!
        for (const obs of obstacles) {
          const ahead = obs.raceDist - this.distance;
          if (ahead > 4 && ahead < 13 && Math.abs(this.lateral - obs.lateral) < obs.halfW + 0.6) {
            if (ahead < 8 && Math.random() < 0.45 + lvCfg.progress * 0.45) {
              this.tryJump();
            } else {
              const dodgeDir = obs.lateral > 0 ? -1 : 1;
              this.aiTargetLane = THREE.MathUtils.clamp(obs.lateral + dodgeDir * 3.4, -maxLat + 0.8, maxLat - 0.8);
            }
          }
        }

        let pace = lvCfg.aiSpeedRatio * this.aiBaseTalent * finalSurge;
        const player = allRacers.find((r) => r.isPlayer);
        if (player && !player.finished) {
          const gap = this.distance - player.distance;
          const forgive = 1 - lvCfg.progress * 0.72;
          if (gap > 24) pace *= 1 - 0.05 * forgive;
          else if (gap < -18) pace *= 1.06;
        }
        throttle = THREE.MathUtils.clamp(pace, 0.78, 1.42);

        this.aiLaneTimer -= dt;
        if (this.aiLaneTimer <= 0) {
          this.aiLaneTimer = 2.0 + Math.random() * 2.2;
          this.aiTargetLane = THREE.MathUtils.clamp(
            this.aiTargetLane + (Math.random() - 0.5) * 2.4,
            -maxLat + 1.0,
            maxLat - 1.0
          );
        }
        steer = THREE.MathUtils.clamp((this.aiTargetLane - this.lateral) * 0.72, -0.9, 0.9);
      }
    } else if (raceState === 'celebrating') {
      this.celebrating = true;
      throttle = 0;
      steer = 0;
      this.boosting = false;
      this.nitroActive = false;
      this.speed = Math.max(0, this.speed - 11.5 * dt);
    } else if (raceState === 'explore') {
      this.celebrating = false;
      throttle = 0.45;
      steer = (this.aiTargetLane - this.lateral) * 0.5;
    } else if (raceState === 'lobby' || raceState === 'countdown') {
      this.celebrating = false;
      throttle = 0;
      this.speed = 0;
    }

    // TIMED NITRO Update & Charge
    if (this.nitroActive) {
      this.nitroTimeLeft -= dt;
      if (this.nitroTimeLeft <= 0) {
        this.nitroActive = false;
        this.nitroTimeLeft = 0;
      }
    } else if (raceState === 'racing' && !this.finished && this.speed > 5) {
      const chargeSpeed = (9.5 + (this.speed > 18 ? 3.5 : 0)) * gearNitroRate;
      this.nitroCharge = Math.min(100, this.nitroCharge + chargeSpeed * dt);
    }

    // Stamina & Haak Boost
    const drainRate = (this.spec.staminaDrain / gearStamina) * (this.isPlayer ? lvCfg.staminaDrainMult : 0.90);
    const regenRate = this.spec.staminaRegen * (lvCfg.season?.staminaRegenMod ?? 1.0) * gearStamina;
    if (wantBoost && this.stamina > 6 && throttle > 0.1 && !this.nitroActive) {
      this.boosting = true;
      this.stamina = Math.max(0, this.stamina - drainRate * dt);
    } else {
      this.boosting = false;
      this.stamina = Math.min(100, this.stamina + regenRate * dt);
    }

    // Velocity & Surface Physics
    const wetPenalty = surface.wet ? this.spec.mudFactor : 1.0;
    const boostMult = this.nitroActive ? this.spec.nitroMult : this.boosting ? this.spec.boostMult : 1.0;
    const stumblePenalty = this.stumbleTimer > 0 ? 0.68 : 1.0;

    const baseTop =
      this.spec.baseMaxSpeed *
      lvCfg.playerSpeedScale *
      gearSpeed *
      surface.speedMod *
      wetPenalty *
      boostMult *
      stumblePenalty;

    if (throttle > 0.01) {
      const accelMult = (this.isPlayer ? gearTorque : lvCfg.aiAccelScale) * (this.nitroActive ? 1.85 : this.boosting ? 1.45 : 1.0);
      const accelForce = this.spec.accel * accelMult * (1 / surface.drag);
      const desired = baseTop * throttle;
      if (this.speed < desired) {
        this.speed = Math.min(desired, this.speed + accelForce * dt);
      } else {
        this.speed = THREE.MathUtils.lerp(this.speed, desired, 1 - Math.exp(-2.8 * dt));
      }
    } else {
      const decel = (input && input.brake ? 15.0 : 7.0) * surface.drag;
      this.speed = Math.max(0, this.speed - decel * dt);
    }

    // Lateral Steering (honors user's Steering Sensitivity & Handling Feel settings!)
    const steerSens = this.isPlayer && input && input.steerSensitivity ? input.steerSensitivity : 1.0;
    const handling = this.isPlayer && input && input.handlingStyle ? input.handlingStyle : 'balanced';
    const handlingGripMult = handling === 'arcade' ? 1.28 : handling === 'pro_drift' ? 0.72 : 1.0;

    const steerEff = THREE.MathUtils.clamp(this.speed / 5.0, 0.15, 1.0) * (this.isAirborne ? 0.45 : 1.0);
    const targetLatVel = steer * this.spec.steerRate * steerSens * steerEff;
    const gripResp = 6.8 * surface.grip * gearGrip * handlingGripMult;
    this.lateralVel = THREE.MathUtils.lerp(this.lateralVel, targetLatVel, 1 - Math.exp(-gripResp * dt));
    this.lateral += this.lateralVel * dt;

    if (this.lateral > maxLat) {
      this.lateral = maxLat;
      this.lateralVel = Math.min(0, this.lateralVel);
      this.speed *= 1 - 0.15 * dt;
    } else if (this.lateral < -maxLat) {
      this.lateral = -maxLat;
      this.lateralVel = Math.max(0, this.lateralVel);
      this.speed *= 1 - 0.15 * dt;
    }

    // Side-by-side cart separation
    for (const other of allRacers) {
      if (other === this) continue;
      const dLong = Math.abs(this.distance - other.distance);
      const dLat = this.lateral - other.lateral;
      if (dLong < 4.2 && Math.abs(dLat) < 2.55) {
        const push = (2.55 - Math.abs(dLat)) * Math.sign(dLat || (this.isPlayer ? 1 : -1));
        this.lateral = THREE.MathUtils.clamp(this.lateral + push * dt * 3.2, -maxLat, maxLat);
      }
    }

    // CAPS LOCK JUMP PARABOLA & LANDING IMPACT
    if (this.isAirborne) {
      this.jumpVel -= 23.5 * dt;
      this.jumpY += this.jumpVel * dt;
      if (this.jumpY <= 0) {
        this.jumpY = 0;
        this.jumpVel = 0;
        this.isAirborne = false;
        if (particles) {
          particles.spawnLandingBurst(this.root.position.x, this.root.position.y, this.root.position.z);
        }
        if (this.isPlayer && onEvent) {
          onEvent('land');
        }
      }
    }

    // Advance along track
    this.distance += this.speed * dt;

    // CHECK ROAD HOLES, TRACK STONES, LOGS & HAY BALE HURDLES!
    if (raceState === 'racing' && !this.finished && obstacles.length > 0) {
      for (const obs of obstacles) {
        if (obs.resolvedBy.has(this)) continue;
        const dDist = Math.abs(this.distance - obs.raceDist);
        if (dDist < HIT_REACH && Math.abs(this.lateral - obs.lateral) < obs.halfW + 0.72) {
          obs.resolvedBy.add(this);
          if (this.jumpY >= obs.height * 0.62) {
            // CLEAN LEAP OVER ROAD HOLE / STONES / LOG!
            this.nitroCharge = Math.min(100, this.nitroCharge + 18);
            this.speed += 1.6;
            if (this.isPlayer && onEvent) onEvent('hurdle_clear', obs);
          } else {
            // HIT ROAD HOLE / STONES / LOG!
            this.speed *= 0.66;
            this.stumbleTimer = 0.55;
            if (particles) {
              particles.spawnLandingBurst(this.root.position.x, this.root.position.y, this.root.position.z);
            }
            if (this.isPlayer && onEvent) onEvent('obstacle_hit', obs);
          }
        }
      }
    }

    if (raceState === 'racing' && !this.finished && this.distance >= track.raceLength) {
      this.finished = true;
      // Interpolate within the physics step in case two teams cross together.
      this.finishTime = raceTime - Math.min(dt, (this.distance - track.raceLength) / Math.max(this.speed, .001));
      this.nitroActive = false;
    }

    if (raceState === 'explore' && !track.isClosed && this.distance > track.raceLength - 12) {
      this.distance = 0;
    }

    this.syncTransformToTrack(track);
    // Physics, stride clocks and replay data are updated per substep.
    // Solve the visible limb pose and ropes only once per display frame.
    this._animateRig(dt, drawPose || (this.isPlayer && this.finished));

    // Emit Dust / Mud Plumes & Fiery NITRO Flames!
    if (particles && this.speed > 2.2) {
      const p = this.root.position;
      _dustFwd.set(Math.sin(this.root.rotation.y), 0, Math.cos(this.root.rotation.y));
      _dustRight.set(-_dustFwd.z, 0, _dustFwd.x);

      if (!this.isAirborne) {
        this.dustTimer -= dt * (0.6 + this.speed * 0.14);
        if (this.dustTimer <= 0) {
          this.dustTimer = 0.085;
          for (const side of [-0.9, 0.9]) {
            particles.spawnDust(
              p.x - _dustFwd.x * 1.9 + _dustRight.x * side,
              p.y + 0.22,
              p.z - _dustFwd.z * 1.9 + _dustRight.z * side,
              -_dustFwd.x * (1.2 + this.speed * 0.08),
              0.35 + (this.boosting || this.nitroActive ? 0.55 : 0),
              -_dustFwd.z * (1.2 + this.speed * 0.08),
              this.nitroActive ? 1.45 : this.boosting ? 1.25 : 0.9
            );
          }
        }
      }

      if (this.nitroActive) {
        this.nitroFxTimer -= dt;
        if (this.nitroFxTimer <= 0) {
          this.nitroFxTimer = 0.032;
          for (const side of [-0.85, 0.85]) {
            particles.spawnNitroFlame(
              p.x - _dustFwd.x * 2.1 + _dustRight.x * side,
              p.y + 0.55,
              p.z - _dustFwd.z * 2.1 + _dustRight.z * side,
              -_dustFwd.x * 5.2,
              0.4,
              -_dustFwd.z * 5.2
            );
          }
        }
      }
    }
  }

  syncTransformToTrack(track) {
    const trackDist = track.startDist + this.distance;
    const tf = track.getWorldTransform(trackDist, this.lateral);
    this.root.position.copy(tf.position);
    this.root.position.y += this.jumpY + .046;

    const steerYaw = THREE.MathUtils.clamp(-this.lateralVel * 0.032, -0.22, 0.22);
    // Natural upward pitch when leaping & gentle downward nose tilt before landing!
    const jumpPitch = THREE.MathUtils.smoothstep(this.jumpY,0,.48) * THREE.MathUtils.clamp(-this.jumpVel * 0.032, -0.23, 0.17);
    this.jumpPitch = jumpPitch;
    const stumbleRoll = this.stumbleTimer > 0 ? Math.sin(this.stumbleTimer * 48) * 0.09 : 0;

    this.root.rotation.order = 'YXZ';
    this.root.rotation.y = tf.yaw + steerYaw;
    this.root.rotation.x = tf.pitch + jumpPitch;
    this.root.rotation.z = THREE.MathUtils.clamp(this.lateralVel * 0.003, -0.022, 0.022) + stumbleRoll;
    this.contact.position.set(0, .025 - this.jumpY, -.38);
    this.contact.rotation.set(-jumpPitch, -steerYaw, -this.root.rotation.z);
    this.contact.material.opacity = .95 * Math.max(0, 1 - this.jumpY * 2.3);
    this.contact.visible = this.contact.material.opacity > .01;
  }

  _animateRig(dt, drawPose = true) {
    const wheelSpin = (this.speed / 0.58) * dt;
    if (this.wheelL) this.wheelL.rotation.x += wheelSpin;
    if (this.wheelR) this.wheelR.rotation.x += wheelSpin;

    this.motionTime += dt;
    if (drawPose) this.cart.userData.blink?.(Math.max(0, 1 - Math.abs(this.motionTime % 4.38 - 3.8)*11));
    const turn = THREE.MathUtils.clamp(this.lateralVel/6, -1, 1);
    animateAnimal(this.leftRig, this.speed, dt, this.motionTime, .1, this.isAirborne, this.celebrating, turn, this.jumpY, this.jumpVel, drawPose);
    animateAnimal(this.rightRig, this.speed, dt, this.motionTime, .19, this.isAirborne, this.celebrating, turn, this.jumpY, this.jumpVel, drawPose);
    if (!drawPose) return;
    this.gallopPhase = this.speed > .5 ? this.rightRig.cycle * Math.PI * 2 : this.motionTime * (this.celebrating ? 6.3 : 1.6);

    if (this.jockey) {
      if (this.jockeyBaseY === undefined) this.jockeyBaseY = this.jockey.position.y;
      this.jockey.rotation.y = -.11*turn;
      if (this.celebrating) {
        // Joyous Gulal victory celebration jump & cheer sway!
        this.jockey.position.y = this.jockeyBaseY + Math.abs(Math.sin(this.gallopPhase * 1.15)) * 0.28;
        this.jockey.rotation.x = -0.14 + Math.sin(this.gallopPhase * 1.4) * 0.12;
        this.jockey.rotation.z = Math.sin(this.gallopPhase * 0.9) * 0.16;
      } else {
        const tuck = THREE.MathUtils.smoothstep(this.jumpY, 0, .65);
        const strideLoad = (.5+.5*Math.cos(this.gallopPhase*2))*Math.min(1,this.speed/12);
        this.jockey.position.y = this.jockeyBaseY - .026*strideLoad - .046*tuck;
        const lean =
          THREE.MathUtils.clamp(this.speed * 0.009, 0, 0.18) +
          (this.nitroActive ? 0.11 : this.boosting ? 0.06 : 0) +
          tuck*(.11+this.jumpVel*.008);
        const bob = Math.sin(this.gallopPhase * 2)*.038*Math.min(1,this.speed/7)*(1-tuck) + Math.sin(this.motionTime*1.73)*.012;
        this.jockey.rotation.x = lean + bob;
        this.jockey.rotation.z = THREE.MathUtils.clamp(-this.lateralVel * 0.035, -0.20, 0.20);
      }
    }
    updateReins(this);
    this.mobileShadows?.update();
  }
}
