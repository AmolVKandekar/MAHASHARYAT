/**
 * 100-Level Progressive Difficulty, Seasons & Career System (Level 1 -> Level 100).
 *  - Truly challenging from Level 1 onward (never trivially easy!)
 *  - Every single level (+1) strictly increases AI pace, launch speed, boost intelligence,
 *    stamina tension, and final-stretch pressure.
 *  - Rotates across 4 authentic Maharashtra Seasons: Summer, Monsoon Rainy, Misty Winter, Festival Sunset!
 */

import { FIVE_JODI_LEVELS } from './Grid.js';
import { prizePlaces } from './Prizes.js';
import { PLAYGROUNDS } from '../tracks/PlaygroundConfigs.js';
import { INVENTORY_ITEMS } from './InventorySystem.js';

export const SEASONS = {
  summer: {
    id: 'summer',
    icon: '☀️',
    label: 'Summer',
    marathi: 'उन्हाळा',
    desc: 'Blazing Deccan sun, dry packed dust & blistering straight-line heat.',
    rain: false,
    wet: false,
    speedMod: 1.03,
    gripMod: 1.00,
    dragMod: 0.98,
    staminaRegenMod: 0.94,
    fogMult: 0.95,
    skyOverride: null,
  },
  rainy: {
    id: 'rainy',
    icon: '🌧️',
    label: 'Monsoon Rainy',
    marathi: 'पावसाळा',
    desc: 'Pouring Maharashtra monsoon rain, slick wet mud drifts & splashing puddles!',
    rain: true,
    wet: true,
    speedMod: 0.96,
    gripMod: 0.78,
    dragMod: 1.07,
    staminaRegenMod: 1.02,
    fogMult: 1.75,
    skyOverride: {
      skyTop: '#2a394a',
      skyHorizon: '#637586',
      skyBottom: '#313a40',
      fogColor: '#617282',
      sunColor: '#c4d8ea',
      sunIntensity: 1.45,
      hemiSky: '#8fa4b8',
    },
  },
  winter: {
    id: 'winter',
    icon: '🌫️',
    label: 'Misty Winter',
    marathi: 'हिवाळा',
    desc: 'Crisp dewy dawn with thick Sahyadri valley mist, high traction & brisk stamina recovery.',
    rain: false,
    wet: false,
    speedMod: 1.01,
    gripMod: 1.06,
    dragMod: 0.99,
    staminaRegenMod: 1.14,
    fogMult: 1.95,
    skyOverride: {
      skyTop: '#2e5d99',
      skyHorizon: '#d8e8f2',
      skyBottom: '#8ea3b0',
      fogColor: '#cfe0eb',
      sunColor: '#fff4dc',
      sunIntensity: 2.15,
      hemiSky: '#cce5ff',
    },
  },
  sunset: {
    id: 'sunset',
    icon: '🌅',
    label: 'Jatra Sunset',
    marathi: 'जत्रा संध्याकाळ',
    desc: 'Electric crimson-gold evening light, roaring Jatra crowds & intense twilight duels.',
    rain: false,
    wet: false,
    speedMod: 1.04,
    gripMod: 1.02,
    dragMod: 0.97,
    staminaRegenMod: 1.04,
    fogMult: 1.15,
    skyOverride: {
      skyTop: '#2c1c54',
      skyHorizon: '#ff7a38',
      skyBottom: '#7a3118',
      fogColor: '#db804e',
      sunColor: '#ff9647',
      sunIntensity: 2.75,
      hemiSky: '#ffaa6e',
    },
  },
};

export const SEASON_ORDER = ['auto', 'summer', 'rainy', 'winter', 'sunset'];

export const DIFFICULTY_TIERS = [
  { tier: 1,  name: 'Gaon Sharyat',          marathi: 'गाव पातळी',              color: '#4caf50', minLv: 1,  maxLv: 10  },
  { tier: 2,  name: 'Taluka Cup',            marathi: 'तालुका स्पर्धा',         color: '#8bc34a', minLv: 11, maxLv: 20  },
  { tier: 3,  name: 'Jatra Mahotsav',        marathi: 'जत्रा शर्यत',           color: '#cddc39', minLv: 21, maxLv: 30  },
  { tier: 4,  name: 'Jilha Kesari',          marathi: 'जिल्हा केसरी',           color: '#ffc107', minLv: 31, maxLv: 40  },
  { tier: 5,  name: 'Sahyadri Veer',         marathi: 'सह्याद्री वीर',          color: '#ff9800', minLv: 41, maxLv: 50  },
  { tier: 6,  name: 'Paschim Masters',       marathi: 'पश्चिम महाराष्ट्र केसरी', color: '#ff6a00', minLv: 51, maxLv: 60  },
  { tier: 7,  name: 'Deccan Toofan',         marathi: 'दख्खन वादळ',            color: '#f44336', minLv: 61, maxLv: 70  },
  { tier: 8,  name: 'Maharashtra Kesari',    marathi: 'महाराष्ट्र केसरी',       color: '#e91e63', minLv: 71, maxLv: 80  },
  { tier: 9,  name: 'Hind Kesari Legends',   marathi: 'हिंद केसरी',             color: '#9c27b0', minLv: 81, maxLv: 90  },
  { tier: 10, name: 'Mahasharyat Samrat',    marathi: 'महाशर्यत सम्राट',        color: '#ff3d00', minLv: 91, maxLv: 100 },
];

export const DIFFICULTY_PRESETS = {
  normal: {
    id: 'normal',
    label: 'Competitive',
    marathi: 'चुरशीचे',
    aiMult: 1.00,
    staminaMult: 1.04,
  },
  hard: {
    id: 'hard',
    label: 'Hard',
    marathi: 'कठीण',
    aiMult: 1.06,
    staminaMult: 1.15,
  },
  realistic: {
    id: 'realistic',
    label: 'Realistic Pro',
    marathi: 'अस्सल प्रो',
    aiMult: 1.11,
    staminaMult: 1.26,
  },
  legend: {
    id: 'legend',
    label: 'Hind Kesari',
    marathi: 'अति-कठीण',
    aiMult: 1.16,
    staminaMult: 1.35,
  },
};

const STORAGE_KEY = 'sharyat3d_career_v3';

export const SECOND_PLACE_MAX_MARGIN_SEC = 5.0;

/**
 * Evaluates whether a race finish unlocks the next level:
 *  - 1st place (WIN): always unlocks next level
 *  - 2nd place: unlocks ONLY if finishing within 5.0s behind 1st place
 *  - 3rd place or lower: next level remains locked
 */
export function evaluateLevelUnlock(rank, winnerMarginSec = null) {
  const validMargin =
    typeof winnerMarginSec === 'number' &&
    Number.isFinite(winnerMarginSec) &&
    winnerMarginSec >= 0
      ? winnerMarginSec
      : null;

  if (rank === 1) {
    return {
      passed: true,
      reason: 'win',
      marginSec: 0,
      maxMarginSec: SECOND_PLACE_MAX_MARGIN_SEC,
    };
  }
  if (rank === 2) {
    const passed = validMargin !== null && validMargin <= SECOND_PLACE_MAX_MARGIN_SEC;
    return {
      passed,
      reason: passed ? 'close_second' : 'margin_too_wide',
      marginSec: validMargin,
      maxMarginSec: SECOND_PLACE_MAX_MARGIN_SEC,
    };
  }
  return {
    passed: false,
    reason: 'rank_too_low',
    marginSec: validMargin,
    maxMarginSec: SECOND_PLACE_MAX_MARGIN_SEC,
  };
}

export function getTierForLevel(level) {
  const lv = Math.max(1, Math.min(100, Math.round(level)));
  const idx = Math.floor((lv - 1) / 10);
  return DIFFICULTY_TIERS[idx] || DIFFICULTY_TIERS[0];
}

export function getSeasonForLevel(level, pgConfig, seasonOverride = 'auto') {
  if (seasonOverride && seasonOverride !== 'auto' && SEASONS[seasonOverride]) {
    return SEASONS[seasonOverride];
  }
  if (pgConfig.props.rain) return SEASONS.rainy;
  if (pgConfig.atmosphere.isNight) return SEASONS.winter; // Crisp night stadium air!
  const cycle = ['summer', 'rainy', 'winter', 'sunset'];
  const idx = (level - 1 + Math.floor((level - 1) / 10)) % cycle.length;
  return SEASONS[cycle[idx]];
}

/**
 * Merges a Season into a base PlaygroundConfig without mutating the original catalog.
 */
export function applySeasonToPlayground(basePg, season) {
  const isNight = basePg.atmosphere.isNight;
  const atm = { ...basePg.atmosphere };
  if (!isNight && season.skyOverride) {
    Object.assign(atm, season.skyOverride);
  }
  atm.fogDensity = basePg.atmosphere.fogDensity * season.fogMult;

  const surface = {
    ...basePg.surface,
    wet: basePg.surface.wet || season.wet,
    roughness: season.wet ? Math.min(0.32, basePg.surface.roughness) : basePg.surface.roughness,
    grip: Number((basePg.surface.grip * season.gripMod).toFixed(3)),
    drag: Number((basePg.surface.drag * season.dragMod).toFixed(3)),
    speedMod: Number((basePg.surface.speedMod * season.speedMod).toFixed(3)),
    dustColor: season.wet ? '#423225' : basePg.surface.dustColor,
    dustOpacity: season.wet ? 0.65 : basePg.surface.dustOpacity,
  };

  const props = {
    ...basePg.props,
    rain: basePg.props.rain || season.rain,
    waterType: season.rain && !basePg.props.waterType ? 'puddles' : basePg.props.waterType,
  };

  return {
    ...basePg,
    atmosphere: atm,
    surface,
    props,
    activeSeason: season,
  };
}

/**
 * Strict, challenging one-by-one difficulty curve across Level 1 -> Level 100.
 * Never trivially easy: Lv 1 starts competitive (0.93x AI) and climbs relentlessly to 1.32x at Lv 100!
 */
export function getLevelConfig(level, presetId = 'normal', seasonOverride = 'auto') {
  const lv = Math.max(1, Math.min(100, Math.round(level)));
  const progress = (lv - 1) / 99;
  const preset = DIFFICULTY_PRESETS[presetId] || DIFFICULTY_PRESETS.normal;
  const tier = getTierForLevel(lv);

  const playgroundIndex = (lv - 1) % PLAYGROUNDS.length;
  const playground = PLAYGROUNDS[playgroundIndex];
  const season = getSeasonForLevel(lv, playground, seasonOverride);

  const recommendedMode = lv === 100 ? 'bailgada' : (lv + tier.tier) % 2 === 0 ? 'ghodabail' : 'bailgada';

  // Challenging monotonic scaling — forces smart use of Nitro, Caps Lock Jumps & Inventory upgrades!
  const playerSpeedScale = 1.0 + progress * 0.14;
  const aiSpeedRatio = (0.935 + progress * 0.365) * preset.aiMult; // 0.935x (Lv1) -> 1.30x (Lv100)!
  const aiAccelScale = (0.95 + progress * 0.42) * preset.aiMult;
  const aiBoostRate = 0.34 + progress * 0.62;
  const aiNitroChance = 0.15 + progress * 0.72;                    // AI also triggers Nitro at higher levels!
  const aiFinalSurge = 1.03 + progress * 0.11;
  const staminaDrainMult = (0.96 + progress * 0.36) * preset.staminaMult;

  const rivalCount = FIVE_JODI_LEVELS.includes(lv) ? 4 : lv >= 21 ? 3 : 2;
  const crowdMultiplier = 1.5 + progress * .66 + (rivalCount === 4 ? .25 : 0);
  const difficultyRating = Math.min(100, Math.round((10 + lv * 0.9) * preset.aiMult));
  const coinReward = 120 + lv * 25;

  // Milestone reward item unlocked upon beating this level (or reaching level+1)
  const unlockNextReward = INVENTORY_ITEMS.find((it) => it.unlockLevel === lv + 1) || null;

  return {
    level: lv,
    progress,
    tier,
    preset,
    season,
    playgroundIndex,
    playground,
    recommendedMode,
    rivalCount,
    crowdMultiplier,
    playerSpeedScale,
    aiSpeedRatio,
    aiAccelScale,
    aiBoostRate,
    aiNitroChance,
    aiFinalSurge,
    staminaDrainMult,
    difficultyRating,
    coinReward,
    unlockNextReward,
    title: `Level ${lv} • ${tier.name}`,
    marathiTitle: `लेव्हल ${lv} • ${tier.marathi}`,
  };
}

export class CareerProgress {
  constructor() {
    this.highestUnlocked = 1;
    this.unlockAllSandbox = false;
    this.records = {};
    this.load();
  }

  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (typeof parsed.highestUnlocked === 'number' && Number.isFinite(parsed.highestUnlocked)) {
        this.highestUnlocked = Math.max(1, Math.min(100, Math.floor(parsed.highestUnlocked)));
      }
      if (typeof parsed.unlockAllSandbox === 'boolean') {
        this.unlockAllSandbox = parsed.unlockAllSandbox;
      }
      if (parsed.records && typeof parsed.records === 'object') {
        this.records = parsed.records;
      }
    } catch {
      // Ignore storage errors
    }
  }

  save() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          highestUnlocked: this.highestUnlocked,
          unlockAllSandbox: this.unlockAllSandbox,
          records: this.records,
        })
      );
    } catch {
      // Ignore storage errors
    }
  }

  isUnlocked(level) {
    return this.unlockAllSandbox || level <= this.highestUnlocked;
  }

  recordResult(level, rank, finishTime, mode, winnerMarginSec = null) {
    const prev = this.records[level];
    const improved =
      !prev ||
      rank < prev.bestRank ||
      (rank === prev.bestRank && finishTime < prev.bestTime);

    const places = prizePlaces(prev);
    const wonPrize = rank >= 1 && rank <= 3 && !places.includes(rank);
    if (improved || wonPrize) {
      const best = improved ? { bestRank: rank, bestTime: finishTime, mode } : prev;
      this.records[level] = { ...best, prizePlaces: wonPrize ? [...places, rank] : places };
    }

    // Strict sequential progression: Win (1st) OR finish 2nd within 5.0s of 1st place!
    const unlock = evaluateLevelUnlock(rank, winnerMarginSec);
    let newlyUnlockedLevel = null;
    if (unlock.passed && level === this.highestUnlocked && level < 100) {
      this.highestUnlocked = level + 1;
      newlyUnlockedLevel = this.highestUnlocked;
    }

    this.save();
    return {
      passed: unlock.passed,
      reason: unlock.reason,
      marginSec: unlock.marginSec,
      maxMarginSec: unlock.maxMarginSec,
      passRank: 1,
      wonPrize,
      nextUnlocked: this.highestUnlocked,
      newlyUnlockedLevel,
    };
  }

  setUnlockAll(enabled) {
    this.unlockAllSandbox = Boolean(enabled);
    this.save();
  }

  resetCareer() {
    this.highestUnlocked = 1;
    this.records = {};
    this.save();
  }
}
