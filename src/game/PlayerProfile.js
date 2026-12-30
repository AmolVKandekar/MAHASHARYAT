/**
 * Persistent Sharyat 3D Player Profile, Custom Team Identity, Live 3D Pheta Styling,
 * Lifetime Statistics & Unlockable Maharashtra Sharyat Medals.
 */

export const MAHARASHTRA_DISTRICTS = [
  'Pune (पुणे)',
  'Satara (सातारा)',
  'Sangli (सांगली)',
  'Kolhapur (कोल्हापूर)',
  'Shirur (शिरूर)',
  'Baramati (बारामती)',
  'Ahmednagar (अहमदनगर)',
  'Solapur (सोलापूर)',
  'Raigad (रायगड)',
  'Ratnagiri (रत्नागिरी)',
  'Nashik (नाशिक)',
  'Beed (बीड)',
];

export const PHETA_THEMES = [
  { id: 'bhagwa',   name: 'Bhagwa Saffron', marathi: 'भगवा फेटा',    primary: '#ff6600', secondary: '#d91c1c', vest: '#b81818' },
  { id: 'crimson',  name: 'Karveer Red',    marathi: 'लाल राजेशाही', primary: '#d91636', secondary: '#f5b822', vest: '#7a1020' },
  { id: 'marigold', name: 'Haldi Gold',     marathi: 'हळदी पिवळा',   primary: '#f5a800', secondary: '#c92a14', vest: '#9e3808' },
  { id: 'emerald',  name: 'Sahyadri Green', marathi: 'सह्याद्री हिरवा', primary: '#179647', secondary: '#f5b822', vest: '#0e5c2c' },
  { id: 'royal',    name: 'Deccan Blue',    marathi: 'शाही निळा',    primary: '#1d6ce0', secondary: '#ff8c00', vest: '#133d82' },
  { id: 'gulal',    name: 'Gulal Pink',     marathi: 'गुलाल गुलाबी',  primary: '#e02479', secondary: '#ffd026', vest: '#8c124a' },
];

export const AVATAR_OPTIONS = ['🚩', '🐂', '🐎', '👑', '🔥', '🏆'];

export const ACHIEVEMENTS = [
  { id: 'first_gulal',   icon: '🏆', title: 'First Gulal',         marathi: 'पहिला गुलाल',        desc: 'Win your first 1st-place race',          check: (p) => p.stats.wins >= 1 },
  { id: 'jump_master',   icon: '🦘', title: 'Udi Samrat',          marathi: 'उडी सम्राट',         desc: 'Clear 5 hurdles cleanly with Jump',      check: (p) => p.stats.cleanHurdles >= 5 },
  { id: 'nitro_storm',   icon: '🔥', title: 'Nitro Storm',         marathi: 'झंझावात नायट्रो',    desc: 'Ignite Timed Nitro 5 times',             check: (p) => p.stats.totalNitros >= 5 },
  { id: 'speed_demon',   icon: '⚡', title: 'Varya-Sarkha Veg',    marathi: 'वाऱ्यासारखा वेग',    desc: 'Break 105 km/h top speed',               check: (p) => p.stats.topSpeedKmh >= 105 },
  { id: 'jatra_veteran', icon: '🎪', title: 'Maidan Veteran',      marathi: 'मैदानवीर',           desc: 'Complete 10 Sharyat races',              check: (p) => p.stats.racesPlayed >= 10 },
  { id: 'tier_3_reach',  icon: '🌟', title: '4-Cart Contender',    marathi: 'जत्रा स्पर्धक',      desc: 'Unlock Level 21 (4-Cart Heats)',         check: (p, c) => c.highestUnlocked >= 21 },
  { id: 'halfway_hero',  icon: '🛡️', title: 'Sahyadri Legend',     marathi: 'सह्याद्री महावीर',   desc: 'Unlock Level 50',                        check: (p, c) => c.highestUnlocked >= 50 },
  { id: 'hind_kesari',   icon: '👑', title: 'Mahasharyat Samrat',  marathi: 'महाशर्यत सम्राट',    desc: 'Conquer Level 100 Grand Finale',         check: (p, c) => Boolean(c.records[100] && c.records[100].bestRank === 1) },
];

const PROFILE_STORAGE_KEY = 'sharyat3d_profile_v3';

// Only time spent in the farm consumes feed and water.
export function farmCare(saved) {
  const read = (key, fallback, min, max) =>
    Number.isFinite(saved?.[key]) ? Math.max(min, Math.min(max, saved[key])) : fallback;
  return {
    bond: Math.round(read('bond', 60, 0, 100)),
    feedLevel: read('feedLevel', .72, .2, 1),
    waterLevel: read('waterLevel', .78, .2, 1),
  };
}

export class PlayerProfile {
  constructor() {
    this.playerName = 'Sharyat Rider';
    this.teamName = 'Sarja - Raja';
    this.district = MAHARASHTRA_DISTRICTS[0];
    this.avatar = '🚩';
    this.phetaId = 'bhagwa';
    this.farm = farmCare();

    this.stats = {
      racesPlayed: 0,
      wins: 0,
      podiums: 0,
      topSpeedKmh: 0,
      totalJumps: 0,
      cleanHurdles: 0,
      totalNitros: 0,
      bestMapTimes: {}, // { [pgId]: seconds }
    };

    this.load();
  }

  getPhetaTheme() {
    return PHETA_THEMES.find((t) => t.id === this.phetaId) || PHETA_THEMES[0];
  }

  load() {
    try {
      const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      if (d.playerName) this.playerName = String(d.playerName).slice(0, 24);
      if (d.teamName) this.teamName = String(d.teamName).slice(0, 24);
      if (d.district) this.district = d.district;
      if (d.avatar) this.avatar = d.avatar;
      if (d.phetaId) this.phetaId = d.phetaId;
      this.farm = farmCare(d.farm);
      if (d.stats && typeof d.stats === 'object') {
        this.stats = { ...this.stats, ...d.stats, bestMapTimes: { ...(d.stats.bestMapTimes || {}) } };
      }
    } catch {
      // Ignore corrupted local storage
    }
  }

  save() {
    try {
      localStorage.setItem(
        PROFILE_STORAGE_KEY,
        JSON.stringify({
          playerName: this.playerName,
          teamName: this.teamName,
          district: this.district,
          avatar: this.avatar,
          phetaId: this.phetaId,
          stats: this.stats,
          farm: this.farm,
        })
      );
    } catch {
      // Ignore storage quota errors
    }
  }

  updateIdentity({ playerName, teamName, district, avatar, phetaId }) {
    if (playerName && playerName.trim()) this.playerName = playerName.trim().slice(0, 24);
    if (teamName && teamName.trim()) this.teamName = teamName.trim().slice(0, 24);
    if (district) this.district = district;
    if (avatar) this.avatar = avatar;
    if (phetaId) this.phetaId = phetaId;
    this.save();
  }

  recordSpeed(kmh) {
    if (kmh > this.stats.topSpeedKmh) {
      this.stats.topSpeedKmh = Math.round(kmh);
    }
  }

  recordJump(cleanHurdle = false) {
    if (cleanHurdle) this.stats.cleanHurdles += 1;
    else this.stats.totalJumps += 1;
  }

  recordNitro() {
    this.stats.totalNitros += 1;
  }

  recordRaceFinish({ rank, time, pgId }) {
    this.stats.racesPlayed += 1;
    if (rank === 1) this.stats.wins += 1;
    if (rank <= 3) this.stats.podiums += 1;
    if (pgId && time > 0) {
      const prev = this.stats.bestMapTimes[pgId];
      if (!prev || time < prev) {
        this.stats.bestMapTimes[pgId] = Number(time.toFixed(2));
      }
    }
    this.save();
  }

  getWinRate() {
    if (this.stats.racesPlayed === 0) return 0;
    return Math.round((this.stats.wins / this.stats.racesPlayed) * 100);
  }

  resetStats() {
    this.farm = farmCare();
    this.stats = {
      racesPlayed: 0,
      wins: 0,
      podiums: 0,
      topSpeedKmh: 0,
      totalJumps: 0,
      cleanHurdles: 0,
      totalNitros: 0,
      bestMapTimes: {},
    };
    this.save();
  }
}
