/**
 * Customizable Keyboard Bindings for Windows / Desktop (and BT Keyboards on Android).
 * Persists via SettingsManager ('keyBindings') and updates all in-game hints live.
 */

export const KEY_GROUPS = [
  { id: 'driving', label: 'Driving & Boost' },
  { id: 'actions', label: 'Jump & Nitro' },
  { id: 'race', label: 'Race & Camera' },
  { id: 'audio', label: 'Audio & Commentary' },
];

export const KEY_ACTIONS = [
  { id: 'throttle',   group: 'driving', label: 'Run / Throttle',        marathi: 'धावा / गती',         defaults: ['KeyW', 'ArrowUp'],     allowHold: true },
  { id: 'brake',      group: 'driving', label: 'Brake / Slow',          marathi: 'थांबा / वेग कमी',     defaults: ['KeyS', 'ArrowDown'],   allowHold: true },
  { id: 'steerLeft',  group: 'driving', label: 'Steer Left',            marathi: 'डावीकडे वळा',        defaults: ['KeyA', 'ArrowLeft'],   allowHold: true },
  { id: 'steerRight', group: 'driving', label: 'Steer Right',           marathi: 'उजवीकडे वळा',        defaults: ['KeyD', 'ArrowRight'],  allowHold: true },
  { id: 'boost',      group: 'driving', label: 'Haak / Boost',          marathi: 'हाक / वेग बूस्ट',     defaults: ['Space', null],         allowHold: true },
  { id: 'jump',       group: 'actions', label: 'Jump Over Hurdles',     marathi: 'अडथळ्यांवर उडी',      defaults: ['CapsLock', null],      allowHold: false },
  { id: 'nitro',      group: 'actions', label: 'Ignite Nitro',          marathi: 'नायट्रो सुरू करा',    defaults: ['KeyN', 'ShiftLeft'],   allowHold: false },
  { id: 'pause',      group: 'race',    label: 'Pause / Menu',          marathi: 'शर्यत थांबवा',       defaults: ['KeyP', null],          allowHold: false },
  { id: 'camera',     group: 'race',    label: 'Switch Camera',         marathi: 'कॅमेरा बदला',         defaults: ['KeyC', null],          allowHold: false },
  { id: 'restart',    group: 'race',    label: 'Restart Race',          marathi: 'पुन्हा सुरू करा',     defaults: ['KeyR', null],          allowHold: false },
  { id: 'mode',       group: 'race',    label: 'Switch Mode',           marathi: 'प्रकार बदला',         defaults: ['KeyM', null],          allowHold: false },
  { id: 'start',      group: 'race',    label: 'Start Race (Lobby)',    marathi: 'शर्यत सुरू करा',     defaults: ['Enter', null],         allowHold: false },
  { id: 'voiceStyle', group: 'audio',   label: 'Cycle Voice Style',     marathi: 'आवाज स्टाईल बदला',    defaults: ['KeyV', null],          allowHold: false },
  { id: 'hype',       group: 'audio',   label: 'Fire Hype Dialogue',    marathi: 'उत्साही संवाद',       defaults: ['KeyH', null],          allowHold: false },
];

export const KEY_PRESETS = {
  default: {
    label: 'Classic Default',
    desc: 'WASD / Arrows • Space Boost • CapsLock Jump • N/Shift Nitro',
    bindings: {},
  },
  arcade: {
    label: 'Arcade Racer',
    desc: 'WASD / Arrows • Shift Boost • Space Jump • E/N Nitro',
    bindings: {
      boost: ['ShiftLeft', null],
      jump: ['Space', null],
      nitro: ['KeyE', 'KeyN'],
    },
  },
  onehand: {
    label: 'One-Hand (Left)',
    desc: 'WASD Drive • E Boost • Space Jump • Shift Nitro',
    bindings: {
      throttle: ['KeyW', null],
      brake: ['KeyS', null],
      steerLeft: ['KeyA', null],
      steerRight: ['KeyD', null],
      boost: ['KeyE', null],
      jump: ['Space', null],
      nitro: ['ShiftLeft', 'KeyF'],
    },
  },
  arrows: {
    label: 'Arrows + Z/X',
    desc: 'Arrow Keys Drive • X Boost • Space Jump • Z/Shift Nitro',
    bindings: {
      throttle: ['ArrowUp', null],
      brake: ['ArrowDown', null],
      steerLeft: ['ArrowLeft', null],
      steerRight: ['ArrowRight', null],
      boost: ['KeyX', null],
      jump: ['Space', null],
      nitro: ['KeyZ', 'ShiftLeft'],
    },
  },
};

export const DISALLOWED_CODES = new Set([
  'Escape', 'MetaLeft', 'MetaRight', 'OSLeft', 'OSRight', 'ContextMenu', 'Unidentified', '',
]);

const SPECIAL_LABELS = {
  Space: 'Space',
  CapsLock: 'CapsLock',
  ShiftLeft: 'Shift',
  ShiftRight: 'R-Shift',
  ControlLeft: 'Ctrl',
  ControlRight: 'R-Ctrl',
  AltLeft: 'Alt',
  AltRight: 'R-Alt',
  Enter: 'Enter',
  NumpadEnter: 'NumEnter',
  Tab: 'Tab',
  Backspace: 'Backspace',
  Delete: 'Del',
  Insert: 'Ins',
  Home: 'Home',
  End: 'End',
  PageUp: 'PgUp',
  PageDown: 'PgDn',
  ArrowUp: '↑',
  ArrowDown: '↓',
  ArrowLeft: '←',
  ArrowRight: '→',
  Minus: '-',
  Equal: '=',
  BracketLeft: '[',
  BracketRight: ']',
  Backslash: '\\',
  Semicolon: ';',
  Quote: "'",
  Backquote: '`',
  Comma: ',',
  Period: '.',
  Slash: '/',
  NumpadAdd: 'Num+',
  NumpadSubtract: 'Num-',
  NumpadMultiply: 'Num*',
  NumpadDivide: 'Num/',
  NumpadDecimal: 'Num.',
};

export function normalizeKeyCode(code) {
  if (!code) return null;
  if (code === 'ShiftRight') return 'ShiftLeft';
  if (code === 'ControlRight') return 'ControlLeft';
  if (code === 'AltRight') return 'AltLeft';
  return code;
}

export function formatKeyCode(code) {
  if (!code) return '—';
  if (SPECIAL_LABELS[code]) return SPECIAL_LABELS[code];
  if (code.startsWith('Key') && code.length === 4) return code.slice(3);
  if (code.startsWith('Digit') && code.length === 6) return code.slice(5);
  if (code.startsWith('Numpad') && code.length === 7) return 'Num' + code.slice(6);
  if (/^F\d+$/.test(code)) return code;
  return code;
}

export function getDefaultKeyBindings() {
  const out = {};
  for (const act of KEY_ACTIONS) {
    out[act.id] = [act.defaults[0] || null, act.defaults[1] || null];
  }
  return out;
}

export function normalizeKeyBindings(raw) {
  const out = getDefaultKeyBindings();
  if (!raw || typeof raw !== 'object') return out;
  for (const act of KEY_ACTIONS) {
    const val = raw[act.id];
    if (Array.isArray(val)) {
      const p = typeof val[0] === 'string' && !DISALLOWED_CODES.has(val[0]) ? val[0] : (val[0] === null ? null : act.defaults[0]);
      const s = typeof val[1] === 'string' && !DISALLOWED_CODES.has(val[1]) ? val[1] : null;
      out[act.id] = [p, s && s !== p ? s : null];
    }
  }
  return out;
}

export function buildPresetBindings(presetId) {
  const preset = KEY_PRESETS[presetId];
  const base = getDefaultKeyBindings();
  if (!preset) return base;
  for (const [id, pair] of Object.entries(preset.bindings)) {
    if (base[id]) base[id] = [pair[0] || null, pair[1] || null];
  }
  return base;
}

export function matchesBinding(bindings, actionId, code) {
  const pair = bindings?.[actionId];
  if (!pair || !code) return false;
  const norm = normalizeKeyCode(code);
  for (const bound of pair) {
    if (!bound) continue;
    if (bound === code || normalizeKeyCode(bound) === norm) return true;
  }
  return false;
}

export function isAnyHeld(bindings, actionId, heldCodes) {
  const pair = bindings?.[actionId];
  if (!pair) return false;
  for (const bound of pair) {
    if (!bound) continue;
    if (heldCodes.has(bound)) return true;
    if (bound === 'ShiftLeft' && heldCodes.has('ShiftRight')) return true;
    if (bound === 'ControlLeft' && heldCodes.has('ControlRight')) return true;
    if (bound === 'AltLeft' && heldCodes.has('AltRight')) return true;
  }
  return false;
}

export function formatActionKeys(bindings, actionId, sep = ' / ') {
  const pair = bindings?.[actionId];
  if (!pair) return '—';
  const labels = pair.filter(Boolean).map(formatKeyCode);
  return labels.length ? labels.join(sep) : 'Unbound';
}

export function assignKeySlot(bindings, actionId, slotIndex, code) {
  const next = normalizeKeyBindings(bindings);
  const idx = slotIndex === 1 ? 1 : 0;
  const chosen = code ? (normalizeKeyCode(code) || code) : null;
  let clearedFrom = null;

  if (chosen) {
    for (const act of KEY_ACTIONS) {
      for (let i = 0; i < 2; i++) {
        if (act.id === actionId && i === idx) continue;
        if (next[act.id][i] && normalizeKeyCode(next[act.id][i]) === chosen) {
          next[act.id][i] = null;
          if (!clearedFrom) clearedFrom = act.label;
        }
      }
      // Compact if primary got cleared while alt exists
      if (next[act.id][0] === null && next[act.id][1] !== null && act.id !== actionId) {
        next[act.id] = [next[act.id][1], null];
      }
    }
  }

  next[actionId][idx] = chosen;
  if (idx === 1 && next[actionId][0] === chosen) next[actionId][1] = null;
  return { bindings: next, clearedFrom };
}

export function isBoundGameplayKey(bindings, code) {
  if (!code) return false;
  const gameplayIds = ['throttle', 'brake', 'steerLeft', 'steerRight', 'boost', 'jump', 'nitro'];
  return gameplayIds.some((id) => matchesBinding(bindings, id, code));
}
