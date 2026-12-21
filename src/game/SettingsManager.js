/**
 * MAHASHARYAT — Persistent Customizable Settings Manager
 * Covers: Graphics, Sound & Audio Mixing, Vehicle & Touch Controls, Camera & Gameplay.
 * All changes persist in localStorage and apply live across Desktop & Offline Android APK!
 */

import { getDefaultKeyBindings, normalizeKeyBindings } from './KeyBindings.js';

const STORAGE_KEY = 'mahasharyat_settings_v1';

export function getDefaultSettings(isMobile = false) {
  return {
    // 🎨 Graphics
    graphicsPreset: isMobile ? 'medium' : 'high', // 'low' | 'medium' | 'high'
    pixelRatioScale: isMobile ? 'auto' : 1.25,
    resolutionVersion: 2,
    shadowQuality: isMobile ? 'off' : 'high',  // 'off' | 'low' | 'medium' | 'high'
    natureDensity: isMobile ? 'medium' : 'high',  // 'low' | 'medium' | 'high'
    particlesEnabled: true,
    cameraFov: 56,                                // 48..70
    showFps: false,

    // 🔊 Sound & Audio Mix
    masterVolume: 90,                             // 0..100
    bandVolume: 75,                               // 0..100
    crowdVolume: 20,
    voiceVolume: 100,                             // 0..100
    sfxVolume: 85,                                // 0..100

    // 🐂 Vehicle & Controls
    steerSensitivity: 1.0,                        // 0.6..1.8
    handlingStyle: 'balanced',                    // 'arcade' | 'balanced' | 'pro_drift'
    trackLengthScale: 1.0,                        // 0.7 | 1.0 | 1.35
    autoRunTouch: true,
    autoRunDesktop: false,
    touchScale: 1.0,                              // 0.85 | 1.0 | 1.18
    touchLayout: {},
    hapticsEnabled: true,
    keyBindings: getDefaultKeyBindings(),

    // 🎮 Camera & Gameplay
    visualTheme: 'polish',                        // 'natural' | 'polish' | 'royal' | 'golden' | 'vintage'
    entryCutscene: true,                          // Grand Pickup Arrival cutscene before race
    entryStyle: 'auto',                           // 'auto' | 'pickup' | 'procession' | 'champion'
    defaultCamera: 'chase',                       // 'chase' | 'broadcast' | 'jockey' | 'drone' | 'wheel' | 'hero' | 'grandstand' | 'orbit'
    cameraShake: true,
    finishReplay: true,
    showVoiceTicker: true,
    pauseOnBlur: true,
  };
}

export const GRAPHICS_PRESETS = {
  low: {
    label: 'Low (Max FPS)',
    pixelRatioScale: 0.75,
    shadowQuality: 'off',
    natureDensity: 'low',
    particlesEnabled: false,
  },
  medium: {
    label: 'Medium (Balanced)',
    pixelRatioScale: 1.0,
    shadowQuality: 'medium',
    natureDensity: 'medium',
    particlesEnabled: true,
  },
  high: {
    label: 'High (Ultra Natural)',
    pixelRatioScale: 1.35,
    shadowQuality: 'high',
    natureDensity: 'high',
    particlesEnabled: true,
  },
};

export class SettingsManager {
  constructor(isMobile = false) {
    this.isMobile = isMobile;
    this.defaults = getDefaultSettings(isMobile);
    this.data = this._load();
  }

  _load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...this.defaults };
      const parsed = JSON.parse(raw);
      // Lift only the old mobile preset defaults. Keep custom sizes and Low.
      if (this.isMobile && !parsed.resolutionVersion) {
        if (parsed.graphicsPreset === 'medium' && parsed.pixelRatioScale === 1) {
          parsed.pixelRatioScale = 'auto';
          if (parsed.shadowQuality === 'medium') parsed.shadowQuality = 'off';
        }
        if (parsed.graphicsPreset === 'high' && parsed.pixelRatioScale === 1.35) parsed.pixelRatioScale = 'native';
      }
      return { ...this.defaults, ...parsed, keyBindings: normalizeKeyBindings(parsed.keyBindings) };
    } catch {
      return { ...this.defaults, keyBindings: getDefaultKeyBindings() };
    }
  }

  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // Ignore storage restrictions
    }
  }

  get(key) {
    return this.data[key];
  }

  set(key, value) {
    this.data[key] = value;
    this.save();
  }

  applyGraphicsPreset(presetId) {
    const p = GRAPHICS_PRESETS[presetId];
    if (!p) return;
    this.data.graphicsPreset = presetId;
    this.data.pixelRatioScale = this.isMobile
      ? {low:1, medium:'auto', high:'native'}[presetId] : p.pixelRatioScale;
    // Keep soft ground contacts on phones while reserving the full
    // moving sun shadow pass for High or a manual shadow selection.
    this.data.shadowQuality = this.isMobile && presetId === 'medium' ? 'off' : p.shadowQuality;
    this.data.natureDensity = p.natureDensity;
    this.data.particlesEnabled = p.particlesEnabled;
    this.save();
  }

  resetDefaults() {
    this.data = { ...this.defaults, keyBindings: getDefaultKeyBindings() };
    this.save();
  }
}
