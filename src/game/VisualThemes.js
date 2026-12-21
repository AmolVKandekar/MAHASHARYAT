/**
 * Cinematic Visual Themes, Color Grading, Entry Styles & Expanded Camera Modes.
 * Designed for zero GPU post-processing cost (smooth on both Android & Windows!).
 */

export const VISUAL_THEMES = [
  {
    id: 'natural',
    label: 'Classic Natural',
    marathi: 'नैसर्गिक',
    icon: '🌿',
    exposureMult: 1.0,
    fogMult: 1.0,
    ambientMult: 1.0,
    sunMult: 1.0,
    sunTint: null,
    skyTint: null,
    canvasFilter: 'none',
    vignette: 'none',
  },
  {
    id: 'polish',
    label: 'Polish Cinema',
    marathi: 'पॉलिश सिनेमा',
    icon: '✨',
    exposureMult: 1.12,
    fogMult: 0.86,
    ambientMult: 0.94,
    sunMult: 1.18,
    sunTint: 0xfff1d6,
    skyTint: 0xcbe2ff,
    canvasFilter: 'contrast(1.10) saturate(1.16) brightness(1.03)',
    vignette: 'radial-gradient(ellipse at center, transparent 58%, rgba(8, 6, 12, 0.34) 100%)',
  },
  {
    id: 'royal',
    label: 'Royal Jatra',
    marathi: 'शाही जत्रा',
    icon: '👑',
    exposureMult: 1.14,
    fogMult: 0.92,
    ambientMult: 1.05,
    sunMult: 1.16,
    sunTint: 0xffd28a,
    skyTint: 0xffdfc2,
    canvasFilter: 'contrast(1.08) saturate(1.26) sepia(0.08)',
    vignette: 'radial-gradient(ellipse at center, transparent 55%, rgba(40, 14, 4, 0.32) 100%)',
  },
  {
    id: 'golden',
    label: 'Golden Hour',
    marathi: 'सोन्याची संध्याकाळ',
    icon: '🌅',
    exposureMult: 1.08,
    fogMult: 1.12,
    ambientMult: 0.9,
    sunMult: 1.24,
    sunTint: 0xffb36b,
    skyTint: 0xffc694,
    canvasFilter: 'contrast(1.09) saturate(1.20) sepia(0.14)',
    vignette: 'radial-gradient(ellipse at center, transparent 52%, rgba(36, 14, 6, 0.38) 100%)',
  },
  {
    id: 'vintage',
    label: 'Vintage Film',
    marathi: 'क्लासिक सिनेमा',
    icon: '🎞️',
    exposureMult: 1.02,
    fogMult: 1.18,
    ambientMult: 1.04,
    sunMult: 0.96,
    sunTint: 0xffe4b8,
    skyTint: 0xe8d9be,
    canvasFilter: 'contrast(1.05) saturate(0.76) sepia(0.26) brightness(1.02)',
    vignette: 'radial-gradient(ellipse at center, transparent 48%, rgba(20, 14, 8, 0.48) 100%)',
  },
];

export const VISUAL_THEME_MAP = Object.fromEntries(VISUAL_THEMES.map((t) => [t.id, t]));
export const VISUAL_THEME_ORDER = VISUAL_THEMES.map((t) => t.id);

export function getVisualTheme(id) {
  return VISUAL_THEME_MAP[id] || VISUAL_THEMES[0];
}

export const ENTRY_STYLES = [
  { id: 'auto',       label: 'Rotate Styles', marathi: 'आलटून पालटून', icon: '🎲', desc: 'Different grand entry style on each ground!' },
  { id: 'pickup',     label: 'Pickup Tempo',  marathi: 'पिकअप टेम्पो',  icon: '🛻', desc: 'Decorated Bolero-style pickup drops ramp & unloads your pair.' },
  { id: 'procession', label: 'Royal Dhol',    marathi: 'शाही मिरवणूक',  icon: '🥁', desc: 'Regal slow rollout with roaring Dhol-Tasha & pink Gulal welcome.' },
  { id: 'champion',   label: 'Toofan Hero',   marathi: 'तुफानी चॅम्पियन', icon: '🔥', desc: 'Dusty champion arrival with dramatic low-angle tracking shots.' },
];

export const ENTRY_STYLE_MAP = Object.fromEntries(ENTRY_STYLES.map((s) => [s.id, s]));

export function resolveEntryStyle(selectedId, level, playgroundIndex) {
  if (selectedId && selectedId !== 'auto' && ENTRY_STYLE_MAP[selectedId]) {
    return selectedId;
  }
  const pool = ['pickup', 'procession', 'champion'];
  return pool[(Math.max(0, level) + Math.max(0, playgroundIndex)) % pool.length];
}

export const CAMERA_MODES = [
  'chase',
  'broadcast',
  'jockey',
  'drone',
  'wheel',
  'hero',
  'grandstand',
  'orbit',
];

export const CAMERA_LABELS = {
  chase: 'Chase',
  broadcast: 'Side TV',
  jockey: 'Jockey POV',
  drone: 'Drone Fly',
  wheel: 'Wheel Cam',
  hero: 'Hero Front',
  grandstand: 'Crowd Stand',
  orbit: 'Free Orbit',
};
