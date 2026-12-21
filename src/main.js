import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

import { RenderResolution } from './game/RenderResolution.js';
import { FinishReplay } from './game/FinishReplay.js';
import { showPodiumPrizes, showAward, openCollection } from './ui/Podium.js';
import { PRIZES, podiumFor } from './game/Prizes.js';
import { setupTouchLayout } from './ui/TouchLayout.js';
import { AssetManager } from './assets/AssetManager.js';
import { PLAYGROUNDS } from './tracks/PlaygroundConfigs.js';
import { PlaygroundBuilder } from './tracks/PlaygroundBuilder.js';
import { SharyatRacer, RACE_MODES } from './entities/SharyatRacer.js';
import { ParticleSystem } from './effects/ParticleSystem.js';
import { SharyatAudio } from './audio/SharyatAudio.js';
import { VOICE_STYLES, REAL_DIALOGUES, DIALOGUE_GROUPS } from './audio/RealDialogues.js';
import { SettingsManager, GRAPHICS_PRESETS } from './game/SettingsManager.js';
import {
  KEY_GROUPS,
  KEY_ACTIONS,
  KEY_PRESETS,
  DISALLOWED_CODES,
  getDefaultKeyBindings,
  normalizeKeyBindings,
  buildPresetBindings,
  matchesBinding,
  isAnyHeld,
  formatActionKeys,
  assignKeySlot,
  isBoundGameplayKey,
} from './game/KeyBindings.js';
import {
  DIFFICULTY_TIERS,
  DIFFICULTY_PRESETS,
  SEASONS,
  SEASON_ORDER,
  getLevelConfig,
  applySeasonToPlayground,
  CareerProgress,
} from './game/LevelSystem.js';
import {
  PlayerProfile,
  MAHARASHTRA_DISTRICTS,
  AVATAR_OPTIONS,
  ACHIEVEMENTS,
} from './game/PlayerProfile.js';
import {
  InventoryManager,
  INVENTORY_CATEGORIES,
  INVENTORY_ITEMS,
  SHARYAT_MISSIONS,
} from './game/InventorySystem.js';

// ---------------------------------------------------------------------------
// Global State & Persistent Managers
// ---------------------------------------------------------------------------

const CAMERA_MODES = ['chase', 'broadcast', 'jockey', 'orbit'];
const CAMERA_LABELS = {
  chase: 'Chase',
  broadcast: 'Side TV',
  jockey: 'Jockey POV',
  orbit: 'Free Orbit',
};
const PRESET_ORDER = ['normal', 'hard', 'realistic', 'legend'];

const career = new CareerProgress();
const profile = new PlayerProfile();
const inventory = new InventoryManager();

const state = {
  level: 1,
  difficultyPreset: 'normal',
  seasonOverride: 'auto',        // 'auto' | 'summer' | 'rainy' | 'winter' | 'sunset'
  playgroundIndex: 0,
  raceMode: 'bailgada',          // 'bailgada' | 'ghodabail'
  gamePhase: 'lobby',            // 'lobby' | 'explore' | 'countdown' | 'racing' | 'finished'
  cameraMode: 'orbit',
  activeTierTab: 0,
  activeInvCat: 'bull',
  activeDlgGroup: 'all',
  activeSettingsTab: 'graphics',
  welcomePlayed: false,
  countdownLeft: 0,
  lastCountdownInt: 4,
  raceTime: 0,
  celebrationTimeLeft: 0,
  celebrationElapsed: 0,
  gulalBurstTimer: 0,
  pendingFinishData: null,
  isPaused: false,
  wasLeading: false,
  finalSprintAnnounced: false,
  activePlayground: null,
  levelConfig: null,
  racers: [],
  player: null,
};

const keys = new Set();
let prevBoostPressed = false;
let voiceToastTimer = null;
let actionPopupTimer = null;
let countdownHideTimer = null;
let returnToFinishModal = false;
let listeningKeyTarget = null; // { actionId, slotIndex } | null

function getBindings() {
  return normalizeKeyBindings(settings.get('keyBindings'));
}

function clearCountdownHideTimer() {
  if (countdownHideTimer !== null) {
    clearTimeout(countdownHideTimer);
    countdownHideTimer = null;
  }
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => (
    ch === '&' ? '&amp;' :
    ch === '<' ? '&lt;' :
    ch === '>' ? '&gt;' :
    ch === '"' ? '&quot;' : '&#39;'
  ));
}

// Android / Mobile Touch Detection & Multi-Touch Input State
function detectMobileTouch() {
  return (
    window.matchMedia('(pointer: coarse)').matches ||
    navigator.maxTouchPoints > 0 ||
    window.innerWidth <= 920 ||
    /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)
  );
}

let isTouchMode = detectMobileTouch();
document.body.classList.toggle('is-touch', isTouchMode);

const settings = new SettingsManager(isTouchMode);

const touchInput = {
  left: false,
  right: false,
  steerAxis: 0, // Continuous smooth [-1, 1] steering when sliding thumb across steer pad
  brake: false,
  haak: false,
  autoRun: settings.get('autoRunTouch'),
};

function haptic(pattern) {
  if (!settings.get('hapticsEnabled')) return;
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignore unsupported vibrate restrictions
    }
  }
}

// ---------------------------------------------------------------------------
// Three.js Renderer, Scene, Camera, Controls (Android Mobile GPU Optimized!)
// ---------------------------------------------------------------------------

const container = document.getElementById('canvas-container');
const renderer = new THREE.WebGLRenderer({ antialias: !isTouchMode || window.devicePixelRatio < 2.5, powerPreference: 'high-performance' });
const resolution = new RenderResolution();
function syncResolution() {
  resolution.configure(renderer, window.innerWidth, window.innerHeight, window.devicePixelRatio, settings.get('pixelRatioScale'));
}
syncResolution();
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.outputColorSpace = THREE.SRGBColorSpace;
container.appendChild(renderer.domElement);

let contextLost = false;
renderer.domElement.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  contextLost = true;
  if (!state.isPaused && ['racing', 'countdown'].includes(state.gamePhase)) setPaused(true);
  showActionPopup('Graphics paused — restoring view...', true);
});
renderer.domElement.addEventListener('webglcontextrestored', () => {
  contextLost = false;
  syncResolution();
  if (state.activePlayground) {
    const midRace = ['racing', 'countdown', 'celebrating', 'replay'].includes(state.gamePhase);
    const saved = midRace ? snapshotRacers() : null;
    rebuildPlaygroundWorld();
    if (saved) restoreRacers(saved);
  }
  showActionPopup('Graphics restored!');
});

const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.25, 2200);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.autoRotate = false;
controls.autoRotateSpeed = 0.55;
controls.maxPolarAngle = Math.PI * 0.485;
controls.minDistance = 4.2;
controls.maxDistance = 240;
controls.addEventListener('start', () => {
  controls.autoRotate = false;
});

const assets = new AssetManager();
const builder = new PlaygroundBuilder(assets, renderer);
const particles = new ParticleSystem(scene, isTouchMode ? 180 : 300, isTouchMode ? 120 : 180);
const audio = new SharyatAudio();

const racersGroup = new THREE.Group();
racersGroup.name = 'SharyatRacersGroup';
scene.add(racersGroup);

// ---------------------------------------------------------------------------
// DOM References
// ---------------------------------------------------------------------------

const ui = {
  loadingOverlay: document.getElementById('loading-overlay'),
  loadingStatus: document.getElementById('loading-status'),
  loadingBar: document.getElementById('loading-bar'),

  // Home Lobby
  homeLobby: document.getElementById('home-lobby'),
  btnOpenProfile: document.getElementById('btn-open-profile'),
  lobbyAvatar: document.getElementById('lobby-avatar'),
  lobbyPlayerName: document.getElementById('lobby-player-name'),
  lobbyTierPill: document.getElementById('lobby-tier-pill'),
  lobbyTeamDistrict: document.getElementById('lobby-team-district'),
  lobbyCoins: document.getElementById('lobby-coins'),
  lobbyTierMarathi: document.getElementById('lobby-tier-marathi'),
  lobbyCareerPct: document.getElementById('lobby-career-pct'),
  lobbyXpFill: document.getElementById('lobby-xp-fill'),

  lobbyBtnSeason: document.getElementById('lobby-btn-season'),
  lobbyBtnBand: document.getElementById('lobby-btn-band'),
  lobbyBtnVoices: document.getElementById('lobby-btn-voices'),
  lobbyBtnDialogues: document.getElementById('lobby-btn-dialogues'),
  lobbyStyleLabel: document.getElementById('lobby-style-label'),
  lobbyBtnSettings: document.getElementById('lobby-btn-settings'),
  lobbyBtnMute: document.getElementById('lobby-btn-mute'),
  lobbyBtnFullscreen: document.getElementById('lobby-btn-fullscreen'),
  lobbyBtnExplore: document.getElementById('lobby-btn-explore'),

  lobbyOpenInventory: document.getElementById('lobby-open-inventory'),
  lobbyOpenMissions: document.getElementById('lobby-open-missions'),
  lobbyOpenLevels: document.getElementById('lobby-open-levels'),
  lobbyOpenMaps: document.getElementById('lobby-open-maps'),
  lobbyToggleMode: document.getElementById('lobby-toggle-mode'),
  lobbyOpenDialogues: document.getElementById('lobby-open-dialogues'),
  railVoiceSub: document.getElementById('rail-voice-sub'),
  railInvSub: document.getElementById('rail-inv-sub'),
  railMissionSub: document.getElementById('rail-mission-sub'),
  railLevelSub: document.getElementById('rail-level-sub'),
  railMapSub: document.getElementById('rail-map-sub'),
  railModeIco: document.getElementById('rail-mode-ico'),
  railModeTitle: document.getElementById('rail-mode-title'),
  railModeSub: document.getElementById('rail-mode-sub'),

  statTeamName: document.getElementById('stat-team-name'),
  statLvRating: document.getElementById('stat-lv-rating'),
  barSpeed: document.getElementById('bar-speed'),
  barTorque: document.getElementById('bar-torque'),
  barGrip: document.getElementById('bar-grip'),
  barNitro: document.getElementById('bar-nitro'),

  cardLvBadge: document.getElementById('card-lv-badge'),
  cardSeasonChip: document.getElementById('card-season-chip'),
  cardGridBadge: document.getElementById('card-grid-badge'),
  cardMapName: document.getElementById('card-map-name'),
  cardMapSub: document.getElementById('card-map-sub'),
  cardNextReward: document.getElementById('card-next-reward'),
  btnLvDown: document.getElementById('btn-lv-down'),
  btnLvUp: document.getElementById('btn-lv-up'),
  cardPickMap: document.getElementById('card-pick-map'),
  cardPickLevel: document.getElementById('card-pick-level'),
  cardCycleDiff: document.getElementById('card-cycle-diff'),
  cardDiffLabel: document.getElementById('card-diff-label'),
  btnLobbyStart: document.getElementById('btn-lobby-start'),
  startSubLabel: document.getElementById('start-sub-label'),

  // Toasts
  voiceToast: document.getElementById('voice-toast'),
  voiceEqBars: document.getElementById('voice-eq-bars'),
  voiceStyleTag: document.getElementById('voice-style-tag'),
  voiceSpeaker: document.getElementById('voice-speaker'),
  voiceText: document.getElementById('voice-text'),
  actionPopup: document.getElementById('action-popup'),

  // In-Game HUD
  topBar: document.getElementById('top-bar'),
  btnBackLobby: document.getElementById('btn-back-lobby'),
  hudLevelPill: document.getElementById('hud-level-pill'),
  hudSeasonPill: document.getElementById('hud-season-pill'),
  groundNum: document.getElementById('hud-ground-num'),
  groundName: document.getElementById('hud-ground-name'),
  groundMarathi: document.getElementById('hud-ground-marathi'),
  groundSurface: document.getElementById('hud-ground-surface'),

  btnBailgada: document.getElementById('btn-mode-bailgada'),
  btnGhodabail: document.getElementById('btn-mode-ghodabail'),
  btnStartRace: document.getElementById('btn-start-race'),
  btnOpenInvHud: document.getElementById('btn-open-inv-hud'),
  btnOpenLevelsHud: document.getElementById('btn-open-levels-hud'),
  btnCamera: document.getElementById('btn-camera'),
  camLabel: document.getElementById('cam-label'),
  btnToggleDock: document.getElementById('btn-toggle-dock'),
  btnBandHud: document.getElementById('btn-band-hud'),
  btnVoiceHud: document.getElementById('btn-voice-hud'),
  btnDialoguesHud: document.getElementById('btn-dialogues-hud'),
  btnSettingsHud: document.getElementById('btn-settings-hud'),
  btnAudio: document.getElementById('btn-audio'),
  btnFullscreenHud: document.getElementById('btn-fullscreen-hud'),

  raceProgressBar: document.getElementById('race-progress-bar'),
  hudPosition: document.getElementById('hud-position'),
  hudTimer: document.getElementById('hud-timer'),
  markerPlayer: document.getElementById('marker-player'),
  markerAi1: document.getElementById('marker-ai1'),
  markerAi2: document.getElementById('marker-ai2'),
  markerAi3: document.getElementById('marker-ai3'),

  countdownBanner: document.getElementById('countdown-banner'),
  countdownText: document.getElementById('countdown-text'),
  countdownSub: document.getElementById('countdown-sub'),

  btnMobilePause: document.getElementById('btn-mobile-pause'),
  pauseModal: document.getElementById('pause-modal'),
  pauseSub: document.getElementById('pause-sub'),
  btnPauseResume: document.getElementById('btn-pause-resume'),
  btnPauseRestart: document.getElementById('btn-pause-restart'),
  btnPauseCamera: document.getElementById('btn-pause-camera'),
  btnPauseStyle: document.getElementById('btn-pause-style'),
  btnPauseHype: document.getElementById('btn-pause-hype'),
  btnPauseSettings: document.getElementById('btn-pause-settings'),
  btnPauseSound: document.getElementById('btn-pause-sound'),
  btnPauseLobby: document.getElementById('btn-pause-lobby'),

  fpsBadge: document.getElementById('fps-badge'),
  celebrationOverlay: document.getElementById('celebration-overlay'),
  celebTitle: document.getElementById('celeb-title'),
  celebSub: document.getElementById('celeb-sub'),
  btnSkipCelebration: document.getElementById('btn-skip-celebration'),
  celebTimerTxt: document.getElementById('celeb-timer-txt'),

  finishModal: document.getElementById('finish-modal'),
  finishMedal: document.getElementById('finish-medal'),
  finishHeading: document.getElementById('finish-heading'),
  finishSub: document.getElementById('finish-sub'),
  finishUnlockBanner: document.getElementById('finish-unlock-banner'),
  finishGearBanner: document.getElementById('finish-gear-banner'),
  finishLeaderboard: document.getElementById('finish-leaderboard'),
  btnNextLevel: document.getElementById('btn-next-level'),
  btnRaceAgain: document.getElementById('btn-race-again'),
  btnFinishInv: document.getElementById('btn-finish-inv'),
  btnFinishLobby: document.getElementById('btn-finish-lobby'),

  telemetryPanel: document.getElementById('telemetry-panel'),
  hudSpeed: document.getElementById('hud-speed'),
  hudStaminaPct: document.getElementById('hud-stamina-pct'),
  hudStaminaFill: document.getElementById('hud-stamina-fill'),

  // Timed Nitro + Caps Lock Jump Pad
  raceActionPad: document.getElementById('race-action-pad'),
  btnHudJump: document.getElementById('btn-hud-jump'),
  hudJumpStatus: document.getElementById('hud-jump-status'),
  btnHudNitro: document.getElementById('btn-hud-nitro'),
  hudNitroLabel: document.getElementById('hud-nitro-label'),
  hudNitroFill: document.getElementById('hud-nitro-fill'),
  hudNitroHint: document.getElementById('hud-nitro-hint'),

  // Android / Touch Dual-Thumb Controls
  touchControls: document.getElementById('touch-controls'),
  touchAutoRun: document.getElementById('touch-autorun'),
  touchBrake: document.getElementById('touch-brake'),
  touchSteerPad: document.getElementById('touch-steer-pad'),
  touchLeft: document.getElementById('touch-left'),
  touchRight: document.getElementById('touch-right'),
  touchJump: document.getElementById('touch-jump'),
  touchNitro: document.getElementById('touch-nitro'),
  touchNitroTxt: document.getElementById('touch-nitro-txt'),
  touchHaak: document.getElementById('touch-haak'),

  exploreCard: document.getElementById('explore-card'),
  exploreDesc: document.getElementById('explore-desc'),
  specLayout: document.getElementById('spec-layout'),
  specLength: document.getElementById('spec-length'),
  specGrip: document.getElementById('spec-grip'),

  playgroundDock: document.getElementById('playground-dock'),
  playgroundGrid: document.getElementById('playground-grid'),
  btnPrevGround: document.getElementById('btn-prev-ground'),
  btnNextGroundBar: document.getElementById('btn-next-ground-bar'),

  // Profile Modal
  profileModal: document.getElementById('profile-modal'),
  btnCloseProfile: document.getElementById('btn-close-profile'),
  inpPlayerName: document.getElementById('inp-player-name'),
  inpTeamName: document.getElementById('inp-team-name'),
  selDistrict: document.getElementById('sel-district'),
  avatarPicker: document.getElementById('avatar-picker'),
  btnSaveProfile: document.getElementById('btn-save-profile'),
  btnResetStats: document.getElementById('btn-reset-stats'),
  kpiLevel: document.getElementById('kpi-level'),
  kpiWins: document.getElementById('kpi-wins'),
  kpiWinrate: document.getElementById('kpi-winrate'),
  kpiSpeed: document.getElementById('kpi-speed'),
  kpiJumps: document.getElementById('kpi-jumps'),
  kpiNitros: document.getElementById('kpi-nitros'),
  achievementsGrid: document.getElementById('achievements-grid'),

  // Inventory Modal
  inventoryModal: document.getElementById('inventory-modal'),
  btnCloseInventory: document.getElementById('btn-close-inventory'),
  invCoinsPill: document.getElementById('inv-coins-pill'),
  chkUnlockGear: document.getElementById('chk-unlock-gear'),
  invCatTabs: document.getElementById('inv-cat-tabs'),
  invEquippedList: document.getElementById('inv-equipped-list'),
  invItemsGrid: document.getElementById('inv-items-grid'),

  // Missions Modal
  missionsModal: document.getElementById('missions-modal'),
  btnCloseMissions: document.getElementById('btn-close-missions'),
  missionsCoinsPill: document.getElementById('missions-coins-pill'),
  missionsList: document.getElementById('missions-list'),

  // Levels & Maps Modals
  levelsModal: document.getElementById('levels-modal'),
  chkUnlockAll: document.getElementById('chk-unlock-all'),
  btnCloseLevels: document.getElementById('btn-close-levels'),
  tierTabs: document.getElementById('tier-tabs'),
  levelsGrid: document.getElementById('levels-grid'),

  mapsModal: document.getElementById('maps-modal'),
  btnCloseMaps: document.getElementById('btn-close-maps'),
  mapsModalGrid: document.getElementById('maps-modal-grid'),

  // Live Marathi Dialogues & Unique Broadcast Styles Console Modal
  soundboardModal: document.getElementById('soundboard-modal'),
  btnCloseSoundboard: document.getElementById('btn-close-soundboard'),
  chkRealOnly: document.getElementById('chk-real-only'),
  voiceStylesGrid: document.getElementById('voice-styles-grid'),
  dialogueGroupTabs: document.getElementById('dialogue-group-tabs'),
  btnSbRandomHype: document.getElementById('btn-sb-random-hype'),
  dialoguePadsGrid: document.getElementById('dialogue-pads-grid'),

  // Customizable Settings Modal
  settingsModal: document.getElementById('settings-modal'),
  btnCloseSettings: document.getElementById('btn-close-settings'),
  btnResetSettings: document.getElementById('btn-reset-settings'),
  settingsTabs: document.getElementById('settings-tabs'),
  settingsBody: document.getElementById('settings-body'),

  // Dynamic Key Hint Elements
  lobbyKeyHint: document.getElementById('lobby-key-hint'),
  hudBoostKey: document.getElementById('hud-boost-key'),
  hudControlsHint: document.getElementById('hud-controls-hint'),
  sbKeyLabel: document.getElementById('sb-key-label'),
};

const voiceEqSpans = ui.voiceEqBars ? [...ui.voiceEqBars.querySelectorAll('i')] : [];

// Live Broadcast Chyron with Active Audio Style Accent & Real Clip Duration!
audio.onVoiceShout = (marathiText, speaker, meta = {}) => {
  if (!settings.get('showVoiceTicker') && ui.soundboardModal.classList.contains('hidden')) {
    return;
  }
  const styleInfo = meta.style || audio.getVoiceStyleInfo();
  ui.voiceToast.style.setProperty('--voice-accent', styleInfo.color);
  ui.voiceStyleTag.textContent = `${styleInfo.icon} ${styleInfo.shortLabel}`;
  ui.voiceSpeaker.textContent = speaker;
  ui.voiceText.textContent = marathiText;
  ui.voiceToast.classList.remove('hidden');

  if (!ui.soundboardModal.classList.contains('hidden')) {
    highlightPlayingDialoguePad(meta.clipId || null);
  }

  clearTimeout(voiceToastTimer);
  const stayMs = Math.max(2800, Math.min(12200, meta.durationMs || 3800));
  voiceToastTimer = setTimeout(() => {
    ui.voiceToast.classList.add('hidden');
    if (!ui.soundboardModal.classList.contains('hidden')) {
      highlightPlayingDialoguePad(null);
    }
  }, stayMs);
};

const finishReplay = new FinishReplay();
const finishDrums = Object.values(import.meta.glob('./audio/finish/nashik-dhol.{mp3,wav}', {
  eager: true, query: '?url', import: 'default',
}))[0];
const touchLayout = setupTouchLayout(settings);
document.getElementById('podium-offer').onclick = () => openCollection(career);

let pendingWorldRebuild = false;
function applyLiveSettings(needsWorldRebuild = false) {
  syncResolution();

  const sq = settings.get('shadowQuality');
  renderer.shadowMap.enabled = sq !== 'off';
  renderer.shadowMap.needsUpdate = true;

  particles.setEnabled(settings.get('particlesEnabled'));
  ui.fpsBadge.classList.toggle('hidden', !settings.get('showFps'));

  audio.setVolumes({
    master: settings.get('masterVolume') / 100,
    band: settings.get('bandVolume') / 100,
    voice: settings.get('voiceVolume') / 100,
    crowd: settings.get('crowdVolume') / 100,
    sfx: settings.get('sfxVolume') / 100,
  });

  touchInput.autoRun = Boolean(settings.get('autoRunTouch'));
  if (ui.touchAutoRun) {
    ui.touchAutoRun.classList.toggle('active', touchInput.autoRun);
  }
  touchLayout.apply();

  if (needsWorldRebuild && state.activePlayground) {
    // Rebuilding the course recreates racers and collision state. During a
    // heat apply only the inexpensive live settings and defer structural work.
    if (!['lobby', 'explore'].includes(state.gamePhase)) {
      pendingWorldRebuild = true;
      return;
    }
    const prevPhase = state.gamePhase;
    rebuildPlaygroundWorld();
    if (prevPhase === 'lobby') enterLobbyMode();
    else if (prevPhase === 'explore') enterExploreMode();

  }
}

function showActionPopup(text, isWarn = false) {
  ui.actionPopup.textContent = text;
  ui.actionPopup.classList.toggle('warn', isWarn);
  ui.actionPopup.classList.remove('hidden');
  ui.actionPopup.style.animation = 'none';
  void ui.actionPopup.offsetWidth;
  ui.actionPopup.style.animation = 'popScale 0.35s ease';
  clearTimeout(actionPopupTimer);
  actionPopupTimer = setTimeout(() => ui.actionPopup.classList.add('hidden'), 1550);
}

// ---------------------------------------------------------------------------
// Sync All Lobby, Profile, Inventory & In-Game HUD
// ---------------------------------------------------------------------------

function syncKeyHints() {
  const b = getBindings();
  const kRun = formatActionKeys(b, 'throttle', '/');
  const kLeft = formatActionKeys(b, 'steerLeft', '/');
  const kRight = formatActionKeys(b, 'steerRight', '/');
  const kBoost = formatActionKeys(b, 'boost', '/');
  const kJump = formatActionKeys(b, 'jump', '/');
  const kNitro = formatActionKeys(b, 'nitro', '/');
  const kStyle = formatActionKeys(b, 'voiceStyle', '/');
  const kHype = formatActionKeys(b, 'hype', '/');
  const kStart = formatActionKeys(b, 'start', '/');

  if (ui.lobbyKeyHint) {
    ui.lobbyKeyHint.innerHTML =
      `<span>🖱️ Drag to rotate 360°</span>` +
      `<span class="sep">•</span><span><kbd>${escapeHtml(kJump)}</kbd> Jump</span>` +
      `<span class="sep">•</span><span><kbd>${escapeHtml(kNitro)}</kbd> Nitro</span>` +
      `<span class="sep">•</span><span><kbd>${escapeHtml(kStyle)}</kbd> Voice Style</span>` +
      `<span class="sep">•</span><span><kbd>${escapeHtml(kHype)}</kbd> Hype</span>` +
      `<span class="sep">•</span><span><kbd>${escapeHtml(kStart)}</kbd> Start</span>`;
  }
  if (ui.hudBoostKey) {
    ui.hudBoostKey.textContent = `(${kBoost.toUpperCase()})`;
  }
  if (ui.hudControlsHint) {
    ui.hudControlsHint.innerHTML =
      `<kbd>${escapeHtml(kRun)}</kbd> Run &nbsp; ` +
      `<kbd>${escapeHtml(kLeft)}/${escapeHtml(kRight)}</kbd> Steer &nbsp; ` +
      `<kbd>${escapeHtml(kBoost)}</kbd> Boost &nbsp; ` +
      `<kbd>${escapeHtml(kNitro)}</kbd> Nitro &nbsp; ` +
      `<kbd>${escapeHtml(kJump)}</kbd> Jump &nbsp; ` +
      `<kbd>${escapeHtml(kStyle)}</kbd> Style &nbsp; ` +
      `<kbd>${escapeHtml(kHype)}</kbd> Hype`;
  }
  if (ui.hudJumpStatus && (!state.player || !state.player.isAirborne)) {
    ui.hudJumpStatus.textContent = kJump.toUpperCase();
  }
  if (ui.btnHudJump) {
    ui.btnHudJump.title = `Jump over road holes, stones & hurdles (${kJump})`;
  }
  if (ui.btnHudNitro) {
    ui.btnHudNitro.title = `Ignite Timed Nitro Overdrive (${kNitro})`;
  }
  if (ui.sbKeyLabel) {
    ui.sbKeyLabel.innerHTML = `🎛️ SELECT UNIQUE VOICE BROADCAST STYLE (KEY: <kbd>${escapeHtml(kStyle)}</kbd> • HYPE: <kbd>${escapeHtml(kHype)}</kbd>)`;
  }
  if (ui.btnSkipCelebration) {
    ui.btnSkipCelebration.title = `Skip Celebration (${kBoost} / Enter / Esc)`;
  }
}

function syncAllUI() {
  syncKeyHints();
  const lvCfg = state.levelConfig || getLevelConfig(state.level, state.difficultyPreset, state.seasonOverride);
  const pg = PLAYGROUNDS[state.playgroundIndex];
  const season = lvCfg.season;
  const modeSpec = RACE_MODES[state.raceMode];
  const preset = DIFFICULTY_PRESETS[state.difficultyPreset];
  const loadout = inventory.getLoadoutBonuses(state.raceMode);

  // Top-Left Profile Card
  ui.lobbyAvatar.textContent = profile.avatar;
  ui.lobbyPlayerName.textContent = profile.playerName;
  ui.lobbyTierPill.textContent = `TIER ${String(lvCfg.tier.tier).padStart(2, '0')}`;
  ui.lobbyTierPill.style.background = lvCfg.tier.color;
  ui.lobbyTeamDistrict.textContent = `${profile.teamName} • ${profile.district.split(' ')[0]}`;
  ui.lobbyCoins.textContent = `🪙 ${inventory.coins}`;
  ui.lobbyTierMarathi.textContent = `${lvCfg.tier.marathi} • ${lvCfg.tier.name}`;
  ui.lobbyCareerPct.textContent = `Unlocked: ${career.highestUnlocked} / 100`;
  ui.lobbyXpFill.style.width = `${career.highestUnlocked}%`;

  // Top-Right Season Chip
  const seasonLabel = state.seasonOverride === 'auto'
    ? `Auto (${season.label})`
    : `${season.label} (${season.marathi})`;
  ui.lobbyBtnSeason.innerHTML = `${season.icon} <span>${seasonLabel}</span>`;

  // Right Tactical Rail
  const eqBull = loadout.items.bull;
  const eqHorse = loadout.items.horse;
  ui.railInvSub.textContent = state.raceMode === 'ghodabail'
    ? `${eqHorse.name} + ${eqBull.name}`
    : `${eqBull.name} • ${loadout.items.cart.name}`;

  const claimableCount = SHARYAT_MISSIONS.filter(
    (m) => !inventory.claimedMissions[m.id] && m.progress(profile, career) >= m.target
  ).length;
  ui.railMissionSub.textContent = claimableCount > 0
    ? `🎁 ${claimableCount} Reward(s) Ready to Claim!`
    : 'Unlock Bulls (Lv10), Horses (Lv15) & Gear';

  ui.railLevelSub.textContent = `Lv ${String(lvCfg.level).padStart(2, '0')} / 100 • ${lvCfg.tier.name}`;
  ui.railMapSub.textContent = `${String(pg.index).padStart(2, '0')} • ${pg.name}`;
  ui.railModeIco.textContent = state.raceMode === 'ghodabail' ? '🐎🐂' : '🐂🐂';
  ui.railModeTitle.textContent = state.raceMode === 'ghodabail' ? 'GHODA-BAIL MODE' : 'BAILGADA MODE';
  ui.railModeSub.textContent = `${modeSpec.marathi} • Tap to Switch`;

  // Sync Active Unique Broadcast Voice Style across Lobby, HUD & Android Pause Menu!
  const vStyle = audio.getVoiceStyleInfo();
  if (ui.lobbyBtnDialogues) {
    ui.lobbyBtnDialogues.innerHTML = `${vStyle.icon} <span id="lobby-style-label">${vStyle.shortLabel}</span>`;
    ui.lobbyBtnDialogues.style.borderColor = vStyle.color;
  }
  if (ui.railVoiceSub) {
    ui.railVoiceSub.textContent = `16 Real Voices • ${vStyle.icon} ${vStyle.shortLabel}`;
  }
  if (ui.btnPauseStyle) {
    ui.btnPauseStyle.textContent = `${vStyle.icon} Voice Style: ${vStyle.shortLabel}`;
  }

  // Equipped Loadout Stat Bars
  const gearSpdPct = Math.round((loadout.speedMult - 1) * 100);
  const gearTrqPct = Math.round((loadout.torqueMult - 1) * 100);
  const gearGrpPct = Math.round((loadout.gripMult - 1) * 100);
  ui.statTeamName.textContent = state.raceMode === 'ghodabail'
    ? `${eqHorse.name.toUpperCase()}`
    : `${eqBull.name.toUpperCase()}`;
  ui.statLvRating.textContent = `DIFF ${lvCfg.difficultyRating}/100`;
  ui.barSpeed.style.width = `${Math.min(100, Math.round(modeSpec.stats.speed * 0.72 + gearSpdPct))}%`;
  ui.barTorque.style.width = `${Math.min(100, Math.round(modeSpec.stats.torque * 0.72 + gearTrqPct))}%`;
  ui.barGrip.style.width = `${Math.min(100, Math.round(modeSpec.stats.grip * pg.surface.grip * 0.75 + gearGrpPct))}%`;
  ui.barNitro.style.width = `${Math.min(100, Math.round((loadout.nitroDuration / 5.8) * 100))}%`;

  // Bottom-Left Heat Card + START Button
  showPodiumPrizes(lvCfg.level);
  ui.cardLvBadge.textContent = `LV ${String(lvCfg.level).padStart(2, '0')} / 100`;
  ui.cardSeasonChip.textContent = `${season.icon} ${season.label.toUpperCase()}`;
  ui.cardGridBadge.textContent = `${lvCfg.rivalCount + 1} CARTS`;
  ui.cardMapName.textContent = `${String(pg.index).padStart(2, '0')} • ${pg.name}`;
  ui.cardMapSub.textContent = `${pg.marathi} • ${season.marathi} • ${modeSpec.marathi}`;
  ui.cardDiffLabel.textContent = preset.label;

  const nextMilestone = inventory.getNextMilestoneReward(career.highestUnlocked);
  ui.cardNextReward.textContent = nextMilestone
    ? `🎁 Next Unlock at Lv ${nextMilestone.unlockLevel}: ${nextMilestone.icon} ${nextMilestone.name}`
    : '👑 All Milestone Bulls, Horses & Gear Unlocked!';
  ui.startSubLabel.textContent = `शर्यत सुरू करा • LEVEL ${String(lvCfg.level).padStart(2, '0')} (${season.marathi})`;

  // In-Game Top Bar
  ui.hudLevelPill.textContent = `LV ${String(lvCfg.level).padStart(2, '0')}/100`;
  ui.hudSeasonPill.textContent = `${season.icon} ${season.label.toUpperCase()}`;
  ui.btnOpenLevelsHud.textContent = `🏆 Lv ${String(lvCfg.level).padStart(2, '0')}`;
  ui.groundNum.textContent = String(pg.index).padStart(2, '0');
  ui.groundNum.style.background = pg.accentColor;
  ui.groundName.textContent = pg.name;
  ui.groundMarathi.textContent = pg.marathi;
  ui.groundSurface.textContent = `${pg.surface.label} • ${season.marathi}`;

  ui.btnBailgada.classList.toggle('active', state.raceMode === 'bailgada');
  ui.btnGhodabail.classList.toggle('active', state.raceMode === 'ghodabail');

  // Audio Sync
  ui.lobbyBtnBand.classList.toggle('active', audio.bandEnabled);
  ui.lobbyBtnBand.querySelector('span').textContent = `Band: ${audio.bandEnabled ? 'ON' : 'OFF'}`;
  ui.lobbyBtnVoices.classList.toggle('active', audio.voicesEnabled);
  ui.lobbyBtnVoices.querySelector('span').textContent = `Voices: ${audio.voicesEnabled ? 'ON' : 'OFF'}`;
  ui.lobbyBtnMute.textContent = audio.muted ? '🔇' : '🔊';
  ui.btnAudio.textContent = audio.muted ? '🔇' : '🔊';
  ui.btnBandHud.classList.toggle('active-icon', audio.bandEnabled);
  ui.btnVoiceHud.classList.toggle('active-icon', audio.voicesEnabled);

  ui.exploreDesc.textContent = `${pg.description} Season: ${season.label} (${season.marathi}).`;
  if (state.activePlayground) {
    ui.specLayout.textContent = `Track: ${pg.layout.isClosed ? 'Closed Oval' : pg.layout.type.toUpperCase()}`;
    ui.specLength.textContent = `Length: ${Math.round(state.activePlayground.track.raceLength)}m`;
    ui.specGrip.textContent = `Hazards: ${state.activePlayground.obstacles.length} (Holes/Stones/Logs)`;
  }

  ui.playgroundGrid.querySelectorAll('.pg-card').forEach((c, idx) => {
    c.classList.toggle('active', idx === state.playgroundIndex);
  });
  ui.mapsModalGrid.querySelectorAll('.map-pick-card').forEach((c, idx) => {
    c.classList.toggle('active', idx === state.playgroundIndex);
  });
  document.querySelectorAll('.preset-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.preset === state.difficultyPreset);
  });
}

// ---------------------------------------------------------------------------
// Build Modals: Profile, Proper Inventory, Missions, 100 Levels, 10 Maps
// ---------------------------------------------------------------------------

function renderProfileModal() {
  ui.inpPlayerName.value = profile.playerName;
  ui.inpTeamName.value = profile.teamName;

  ui.selDistrict.innerHTML = MAHARASHTRA_DISTRICTS.map((d) => {
    const safe = escapeHtml(d);
    return `<option value="${safe}" ${d === profile.district ? 'selected' : ''}>${safe}</option>`;
  }).join('');

  ui.avatarPicker.innerHTML = '';
  AVATAR_OPTIONS.forEach((em) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `avatar-opt ${em === profile.avatar ? 'selected' : ''}`;
    btn.textContent = em;
    btn.addEventListener('click', () => {
      profile.avatar = em;
      renderProfileModal();
      syncAllUI();
    });
    ui.avatarPicker.appendChild(btn);
  });

  ui.kpiLevel.textContent = `${career.highestUnlocked} / 100`;
  ui.kpiWins.textContent = String(profile.stats.wins);
  ui.kpiWinrate.textContent = `${profile.getWinRate()}%`;
  ui.kpiSpeed.textContent = `${profile.stats.topSpeedKmh} km/h`;
  ui.kpiJumps.textContent = String(profile.stats.cleanHurdles);
  ui.kpiNitros.textContent = String(profile.stats.totalNitros);

  ui.achievementsGrid.innerHTML = ACHIEVEMENTS.map((a) => {
    const earned = a.check(profile, career);
    return `
      <div class="ach-card ${earned ? 'earned' : ''}">
        <span class="ach-ico">${a.icon}</span>
        <div class="ach-info">
          <strong>${a.title} <span class="marathi-gold" style="font-size:11px">(${a.marathi})</span></strong>
          <small>${earned ? '✅ Unlocked • ' : '🔒 '}${a.desc}</small>
        </div>
      </div>
    `;
  }).join('');
}

function renderInventoryModal() {
  ui.invCoinsPill.textContent = `🪙 ${inventory.coins}`;
  ui.chkUnlockGear.checked = inventory.unlockAllGear;

  // Left Category Tabs
  ui.invCatTabs.innerHTML = '';
  INVENTORY_CATEGORIES.forEach((cat) => {
    const btn = document.createElement('button');
    btn.className = `inv-cat-btn ${cat.id === state.activeInvCat ? 'active' : ''}`;
    btn.innerHTML = `
      <span style="font-size:20px">${cat.icon}</span>
      <div><strong>${cat.label}</strong><small>${cat.marathi}</small></div>
    `;
    btn.addEventListener('click', () => {
      state.activeInvCat = cat.id;
      renderInventoryModal();
    });
    ui.invCatTabs.appendChild(btn);
  });

  // Equipped Loadout Summary
  const loadout = inventory.getLoadoutBonuses(state.raceMode);
  ui.invEquippedList.innerHTML = `
    <div>🐂 Bull: <strong>${loadout.items.bull.name}</strong></div>
    <div>🐎 Horse: <strong>${loadout.items.horse.name}</strong></div>
    <div>🛞 Cart: <strong>${loadout.items.cart.name}</strong></div>
    <div>🔔 Gear: <strong>${loadout.items.acc.name}</strong></div>
    <div>👳 Pheta: <strong>${loadout.items.pheta.name}</strong></div>
    <div>⚡ Nitro: <strong>${loadout.nitroDuration.toFixed(1)}s (${loadout.items.kit.name})</strong></div>
  `;

  // Items Grid for Active Category
  const items = INVENTORY_ITEMS.filter((it) => it.category === state.activeInvCat);
  ui.invItemsGrid.innerHTML = '';

  items.forEach((item) => {
    const unlocked = inventory.isItemUnlocked(item, career.highestUnlocked);
    const equipped = inventory.equipped[item.category] === item.id;

    const tags = [];
    if (item.stats.speed) tags.push(`+${Math.round(item.stats.speed * 100)}% Speed`);
    if (item.stats.torque) tags.push(`+${Math.round(item.stats.torque * 100)}% Torque`);
    if (item.stats.grip) tags.push(`+${Math.round(item.stats.grip * 100)}% Grip`);
    if (item.stats.stamina) tags.push(`+${Math.round(item.stats.stamina * 100)}% Stamina`);
    if (item.stats.nitroDur) tags.push(`${item.stats.nitroDur}s Nitro`);
    if (item.stats.jumpPower && item.stats.jumpPower > 1) tags.push(`+${Math.round((item.stats.jumpPower - 1) * 100)}% Jump`);
    if (!tags.length) tags.push('Standard Starter');

    const card = document.createElement('div');
    card.className = `inv-item-card rar-${item.rarity} ${equipped ? 'equipped' : ''} ${unlocked ? '' : 'locked'}`;
    card.innerHTML = `
      <div>
        <div class="inv-item-head">
          <span class="inv-item-ico">${item.icon}</span>
          <span class="rar-badge">${item.rarity} • LV ${item.unlockLevel}</span>
        </div>
        <h4 style="margin-top:6px">${item.name}</h4>
        <div class="marathi-gold" style="font-size:11px; margin-bottom:4px">${item.marathi}</div>
        <p class="inv-item-desc">${item.desc}</p>
      </div>
      <div>
        <div class="inv-stat-tags" style="margin-bottom:8px">${tags.map((t) => `<span>${t}</span>`).join('')}</div>
        <button class="inv-equip-btn ${equipped ? 'is-equipped' : unlocked ? '' : 'is-locked'}">
          ${equipped ? '✅ EQUIPPED' : unlocked ? 'EQUIP' : `🔒 UNLOCK AT LEVEL ${item.unlockLevel}`}
        </button>
      </div>
    `;

    const eqBtn = card.querySelector('.inv-equip-btn');
    if (unlocked && !equipped) {
      eqBtn.addEventListener('click', () => {
        audio.unlock();
        inventory.equip(item.id, career.highestUnlocked);
        rebuildRacersPreservePos();
        renderInventoryModal();
        syncAllUI();
        showActionPopup(`🎒 EQUIPPED: ${item.name.toUpperCase()}!`);
      });
    }
    ui.invItemsGrid.appendChild(card);
  });
}

function renderMissionsModal() {
  ui.missionsCoinsPill.textContent = `🪙 ${inventory.coins}`;
  ui.missionsList.innerHTML = '';

  SHARYAT_MISSIONS.forEach((m) => {
    const cur = Math.min(m.target, m.progress(profile, career));
    const pct = Math.min(100, Math.round((cur / m.target) * 100));
    const claimed = Boolean(inventory.claimedMissions[m.id]);
    const ready = !claimed && cur >= m.target;

    const card = document.createElement('div');
    card.className = `mission-card ${ready ? 'ready' : ''} ${claimed ? 'claimed' : ''}`;
    card.innerHTML = `
      <div class="mission-left">
        <span class="mission-ico">${m.icon}</span>
        <div class="mission-info">
          <strong>${m.title}</strong>
          <small>${m.marathi} (${cur} / ${m.target})</small>
          <div class="mission-prog-bar"><div class="mission-prog-fill" style="width:${pct}%"></div></div>
          <div class="mission-reward-tag">🎁 ${m.rewardTag}</div>
        </div>
      </div>
      <div>
        ${
          claimed
            ? '<span class="btn-ghost" style="display:inline-block;opacity:0.7">✅ Claimed</span>'
            : ready
            ? '<button class="btn-accent claim-btn">CLAIM</button>'
            : `<span class="grid-chip">${pct}%</span>`
        }
      </div>
    `;

    const claimBtn = card.querySelector('.claim-btn');
    if (claimBtn) {
      claimBtn.addEventListener('click', () => {
        audio.unlock();
        if (inventory.claimMission(m.id, profile, career)) {
          audio.playHurdleCleared();
          renderMissionsModal();
          syncAllUI();
          showActionPopup(`🪙 +${m.rewardCoins} COINS CLAIMED!`);
        }
      });
    }
    ui.missionsList.appendChild(card);
  });
}

function buildPlaygroundUI() {
  ui.playgroundGrid.innerHTML = '';
  ui.mapsModalGrid.innerHTML = '';

  PLAYGROUNDS.forEach((pg, idx) => {
    const card = document.createElement('button');
    card.className = 'pg-card';
    card.innerHTML = `
      <div class="pg-top">
        <span class="pg-index" style="background:${pg.accentColor}">${String(pg.index).padStart(2, '0')}</span>
        <span class="pg-tag">${pg.badge}</span>
      </div>
      <div class="pg-name">${pg.name}</div>
      <div class="pg-marathi">${pg.marathi}</div>
    `;
    card.addEventListener('click', () => {
      audio.unlock();
      selectPlayground(idx);
    });
    ui.playgroundGrid.appendChild(card);

    const mcard = document.createElement('button');
    mcard.className = 'map-pick-card';
    mcard.style.borderLeftColor = pg.accentColor;
    mcard.innerHTML = `
      <div class="map-pick-top">
        <span class="pg-index" style="background:${pg.accentColor}">MAP ${String(pg.index).padStart(2, '0')}</span>
        <span class="ground-badge">${pg.badge}</span>
      </div>
      <h4>${pg.name} <span class="marathi-gold" style="font-size:12.5px">(${pg.marathi})</span></h4>
      <p>${pg.description}</p>
      <div class="lv-tile-meta">Surface: ${pg.surface.label} • Grip ${Math.round(pg.surface.grip * 100)}%</div>
    `;
    mcard.addEventListener('click', () => {
      audio.unlock();
      selectPlayground(idx);
      ui.mapsModal.classList.add('hidden');
    });
    ui.mapsModalGrid.appendChild(mcard);
  });
}

function buildLevelsModal() {
  ui.chkUnlockAll.checked = career.unlockAllSandbox;

  ui.tierTabs.innerHTML = '';
  DIFFICULTY_TIERS.forEach((t, idx) => {
    const tab = document.createElement('button');
    tab.className = `tier-tab ${idx === state.activeTierTab ? 'active' : ''}`;
    tab.innerHTML = `
      <strong style="color:${t.color}">LV ${t.minLv}–${t.maxLv} • ${t.name}</strong>
      <small>${t.marathi}</small>
    `;
    tab.addEventListener('click', () => {
      state.activeTierTab = idx;
      buildLevelsModal();
    });
    ui.tierTabs.appendChild(tab);
  });

  const tier = DIFFICULTY_TIERS[state.activeTierTab];
  ui.levelsGrid.innerHTML = '';
  for (let lv = tier.minLv; lv <= tier.maxLv; lv++) {
    const cfg = getLevelConfig(lv, state.difficultyPreset, state.seasonOverride);
    const unlocked = career.isUnlocked(lv);
    const rec = career.records[lv];
    const milestone = INVENTORY_ITEMS.find((it) => it.unlockLevel === lv);

    const tile = document.createElement('button');
    tile.className = `level-tile ${lv === state.level ? 'selected' : ''} ${unlocked ? '' : 'locked'}`;
    tile.disabled = !unlocked;
    tile.innerHTML = `
      <div class="lv-tile-top">
        <span>LV ${String(lv).padStart(2, '0')} ${cfg.season.icon}</span>
        <span>${!unlocked ? '🔒' : rec ? `🏅 #${rec.bestRank}` : `${cfg.rivalCount + 1} Carts`}</span>
      </div>
      <div class="lv-tile-ground">${String(cfg.playground.index).padStart(2, '0')} • ${cfg.playground.name}</div>
      <div class="lv-tile-meta">${cfg.recommendedMode === 'ghodabail' ? '🐎🐂 Ghoda-Bail' : '🐂🐂 Bailgada'} • Diff ${cfg.difficultyRating}/100</div>
      <div class="lv-tile-reward">${milestone ? `🎁 ${milestone.icon} ${milestone.name}` : `🪙 +${cfg.coinReward} Coins`}</div>
      <div class="lv-tile-reward">1st prize · ${PRIZES[podiumFor(lv)[0]].name}</div>
      <div class="lv-diff-bar"><div class="lv-diff-fill" style="width:${cfg.difficultyRating}%"></div></div>
    `;
    tile.addEventListener('click', () => {
      audio.unlock();
      selectLevel(lv, true);
      ui.levelsModal.classList.add('hidden');
    });
    ui.levelsGrid.appendChild(tile);
  }
}

// ---------------------------------------------------------------------------
// Racer Spawning (Applies Live Equipped Inventory Bull/Horse/Cart/Gear!)
// ---------------------------------------------------------------------------

function getGridLanes(rivalCount) {
  if (rivalCount >= 3) {
    return [-1.75, +1.75, -5.25, +5.25];
  }
  return [0.0, -4.6, +4.6];
}

function rebuildRacers() {
  for (const r of state.racers) r.dispose();
  while (racersGroup.children.length > 0) {
    racersGroup.remove(racersGroup.children[0]);
  }
  state.racers = [];
  if (!state.activePlayground) return;

  const track = state.activePlayground.track;
  const rivalCount = state.levelConfig ? state.levelConfig.rivalCount : 2;
  const lanes = getGridLanes(rivalCount);
  const totalCarts = rivalCount + 1;
  const playerLoadout = inventory.getLoadoutBonuses(state.raceMode);

  for (let i = 0; i < totalCarts; i++) {
    const isPlayer = i === 0;
    const racer = new SharyatRacer({
      assets,
      mode: state.raceMode,
      laneIndex: i,
      isPlayer,
      teamIndex: i,
      loadout: isPlayer ? playerLoadout : null,
      customTeamName: isPlayer ? profile.teamName : null,
    });
    racer.reset(track, lanes[i]);
    racersGroup.add(racer.root);
    state.racers.push(racer);
    if (isPlayer) state.player = racer;
  }

  ui.markerAi3.classList.toggle('hidden', totalCarts < 4);
}

function snapshotRacers() {
  return state.racers.map((r) => ({
    oldRef: r,
    distance: r.distance,
    lateral: r.lateral,
    lateralVel: r.lateralVel,
    speed: r.speed,
    stamina: r.stamina,
    nitroCharge: r.nitroCharge,
    nitroActive: r.nitroActive,
    nitroTimeLeft: r.nitroTimeLeft,
    isAirborne: r.isAirborne,
    jumpY: r.jumpY,
    jumpVel: r.jumpVel,
    stumbleTimer: r.stumbleTimer,
    motionTime: r.motionTime,
    finished: r.finished,
    finishTime: r.finishTime,
    celebrating: r.celebrating,
  }));
}

function restoreRacers(prev) {
  if (!state.activePlayground) return;
  const track = state.activePlayground.track;
  const remap = new Map();
  state.racers.forEach((r, i) => {
    const p = prev[i];
    if (!p) return;
    remap.set(p.oldRef, r);
    r.distance = p.distance;
    r.lateral = p.lateral;
    r.lateralVel = p.lateralVel;
    r.speed = p.speed;
    r.stamina = p.stamina;
    r.nitroCharge = p.nitroCharge;
    r.nitroActive = p.nitroActive;
    r.nitroTimeLeft = p.nitroTimeLeft;
    r.isAirborne = p.isAirborne;
    r.jumpY = p.jumpY;
    r.jumpVel = p.jumpVel;
    r.stumbleTimer = p.stumbleTimer;
    r.motionTime = p.motionTime;
    r.finished = p.finished;
    r.finishTime = p.finishTime;
    r.celebrating = p.celebrating;
    r.syncTransformToTrack(track);
  });
  for (const obs of state.activePlayground.obstacles) {
    if (!obs?.resolvedBy || obs.resolvedBy.size === 0) continue;
    const nextResolved = new Set();
    for (const ref of obs.resolvedBy) {
      if (remap.has(ref)) nextResolved.add(remap.get(ref));
    }
    obs.resolvedBy = nextResolved;
  }
}

function rebuildRacersPreservePos() {
  const prev = snapshotRacers();
  rebuildRacers();
  restoreRacers(prev);
}

// ---------------------------------------------------------------------------
// World, Season, Level & Phase Management
// ---------------------------------------------------------------------------

function rebuildPlaygroundWorld() {
  pendingWorldRebuild = false;
  const basePg = PLAYGROUNDS[state.playgroundIndex];
  const lvCfg = state.levelConfig || getLevelConfig(state.level, state.difficultyPreset, state.seasonOverride);
  const seasonalConfig = applySeasonToPlayground(basePg, lvCfg.season);

  if (state.activePlayground) {
    state.activePlayground.dispose();
  }
  state.activePlayground = builder.build(seasonalConfig, scene, {
    crowdMultiplier: lvCfg.crowdMultiplier,
    numLanes: lvCfg.rivalCount + 1,
    level: lvCfg.level,
    isMobile: isTouchMode,
    shadowQuality: settings.get('shadowQuality'),
    natureDensity: settings.get('natureDensity'),
    trackLengthScale: settings.get('trackLengthScale'),
  });
  particles.configureForPlayground(seasonalConfig);
  particles.setEnabled(settings.get('particlesEnabled'));
  rebuildRacers();
  syncAllUI();
}

function selectLevel(levelNum, applyMapAndMode = true) {
  const lv = Math.max(1, Math.min(100, Math.round(levelNum)));
  if (!career.isUnlocked(lv)) return;

  state.level = lv;
  state.activeTierTab = Math.floor((lv - 1) / 10);
  state.levelConfig = getLevelConfig(lv, state.difficultyPreset, state.seasonOverride);

  if (applyMapAndMode) {
    state.playgroundIndex = state.levelConfig.playgroundIndex;
    state.raceMode = state.levelConfig.recommendedMode;
    audio.setRaceMode(state.raceMode);
  }

  rebuildPlaygroundWorld();
  if (state.gamePhase === 'lobby') enterLobbyMode();
  else if (state.gamePhase === 'explore') enterExploreMode();
  else if (state.gamePhase === 'racing' || state.gamePhase === 'finished') startRace();
}

function selectPlayground(pgIdx) {
  state.playgroundIndex = ((pgIdx % PLAYGROUNDS.length) + PLAYGROUNDS.length) % PLAYGROUNDS.length;
  state.levelConfig = getLevelConfig(state.level, state.difficultyPreset, state.seasonOverride);
  rebuildPlaygroundWorld();
  if (state.gamePhase === 'lobby') enterLobbyMode();
  else if (state.gamePhase === 'explore') enterExploreMode();
  else if (state.gamePhase === 'racing' || state.gamePhase === 'finished') startRace();
}

// Preview other animals without changing the player's selected race mode.
const gallery = document.getElementById('team-gallery');
const closeUps = {
  bull:  [[-.58, 1.53, 1.52], [-1.38, .21, 1.64]],
  horse: [[ .58, 1.70, 1.58], [ 1.42, .28, 1.48]],
  rider: [[0, 2.175,-1.51], [.39, .044, 1.095]],
  hands: [[.17, 1.97,-1.08], [.34, .155, .48]],
  crowd: [[-.7, 1.47, .0], [.55, .09, 3.42]],
};
let previewMode = null;
function leaveGallery() {
  if (previewMode === null) return;
  const restore = previewMode;
  previewMode = null;
  gallery.hidden = true;
  ui.homeLobby.classList.remove('inspecting');
  camera.near = .25;
  controls.enablePan = true;
  controls.maxPolarAngle = Math.PI * .485;
  setRaceMode(restore);
}
function showPortrait(id) {
  if (state.gamePhase !== 'lobby' || !Object.hasOwn(closeUps, id)) return;
  if (previewMode === null) previewMode = state.raceMode;
  if (id === 'horse') setRaceMode('ghodabail');
  if (id === 'bull') setRaceMode('bailgada');
  const [point, offset] = closeUps[id];
  const player = state.player.root;
  let subject = player;
  if (id === 'crowd') {
    const crowds = state.activePlayground.group.children.filter(n=>n.userData.assetKey === 'trackside_crowd');
    subject = crowds.sort((a,b)=>a.position.distanceToSquared(player.position)-b.position.distanceToSquared(player.position))[0];
    if (!subject) return showPortrait('rider');
  }
  ui.homeLobby.classList.add('inspecting');
  gallery.hidden = false;
  for (const button of gallery.querySelectorAll('[data-portrait]')) {
    button.setAttribute('aria-pressed',String(button.dataset.portrait === id));
  }
  const target = subject.localToWorld(new THREE.Vector3(...point));
  controls.autoRotate = false;
  controls.enablePan = false;
  controls.minDistance = id === 'crowd' ? 1.0 : .25;
  controls.maxDistance = 10;
  controls.maxPolarAngle = Math.PI * .62;
  controls.target.copy(target);
  camera.fov = 36;
  camera.near = .035;
  camera.updateProjectionMatrix();
  const direction = new THREE.Vector3(...offset).applyQuaternion(subject.quaternion);
  camera.position.copy(target).addScaledVector(direction, Math.max(1, .88 / camera.aspect));
  controls.update();
}

document.getElementById('team-inspect').addEventListener('click', () => showPortrait(state.raceMode === 'ghodabail' ? 'horse' : 'bull'));
gallery.addEventListener('click', e => {
  if (e.target.id === 'gallery-close') enterLobbyMode();
  if (e.target.dataset.portrait) showPortrait(e.target.dataset.portrait);
});

function enterLobbyMode() {
  clearCountdownHideTimer();
  returnToFinishModal = false;
  audio.resetCommentary();
  leaveGallery();
  if (pendingWorldRebuild) rebuildPlaygroundWorld();
  state.gamePhase = 'lobby';
  state.cameraMode = 'orbit';
  controls.enabled = true;
  controls.autoRotate = true;
  controls.minDistance = 4.2;
  controls.maxDistance = 32;

  document.body.classList.add('phase-lobby');
  document.body.classList.remove('dock-collapsed', 'phase-racing');

  ui.homeLobby.classList.remove('hidden');
  ui.topBar.classList.add('hidden');
  ui.exploreCard.classList.add('hidden');
  ui.playgroundDock.classList.add('hidden');
  ui.telemetryPanel.classList.add('hidden');
  ui.raceActionPad.classList.add('hidden');
  ui.touchControls.classList.add('hidden');
  ui.btnMobilePause.classList.add('hidden');
  ui.pauseModal.classList.add('hidden');
  state.isPaused = false;
  ui.raceProgressBar.classList.add('hidden');
  ui.countdownBanner.classList.add('hidden');
  ui.celebrationOverlay.classList.add('hidden');
  ui.finishModal.classList.add('hidden');

  const track = state.activePlayground.track;
  state.racers.forEach((r, idx) => {
    r.reset(track, idx === 0 ? 0.0 : idx === 1 ? -5.0 : idx === 2 ? +5.0 : +4.2);
    r.distance = idx === 0 ? 11.5 : idx === 1 ? 3.5 : idx === 2 ? 3.5 : -2.0;
    r.syncTransformToTrack(track);
  });

  const heroTf = track.getWorldTransform(track.startDist + 11.5, 0);
  const camPos = heroTf.position
    .clone()
    .addScaledVector(heroTf.tangentXZ, 5.55)
    .addScaledVector(heroTf.right, 4.35)
    .add(new THREE.Vector3(0, 2.00, 0));

  camera.fov = 46;
  camera.updateProjectionMatrix();
  camera.position.copy(camPos);
  controls.target.copy(heroTf.position).add(new THREE.Vector3(0, 1.18, 0));
  controls.update();

  syncAllUI();
}

function enterExploreMode() {
  clearCountdownHideTimer();
  returnToFinishModal = false;
  audio.resetCommentary();
  leaveGallery();
  if (pendingWorldRebuild) rebuildPlaygroundWorld();
  state.gamePhase = 'explore';
  state.cameraMode = 'orbit';
  controls.enabled = true;
  controls.autoRotate = false;
  controls.minDistance = 6;
  controls.maxDistance = 240;

  document.body.classList.remove('phase-lobby', 'dock-collapsed', 'phase-racing');

  ui.homeLobby.classList.add('hidden');
  ui.topBar.classList.remove('hidden');
  ui.exploreCard.classList.remove('hidden');
  ui.playgroundDock.classList.remove('hidden');
  ui.telemetryPanel.classList.add('hidden');
  ui.raceActionPad.classList.add('hidden');
  ui.touchControls.classList.add('hidden');
  ui.btnMobilePause.classList.add('hidden');
  ui.pauseModal.classList.add('hidden');
  state.isPaused = false;
  ui.raceProgressBar.classList.add('hidden');
  ui.countdownBanner.classList.add('hidden');
  ui.celebrationOverlay.classList.add('hidden');
  ui.finishModal.classList.add('hidden');
  ui.camLabel.textContent = CAMERA_LABELS.orbit;

  const track = state.activePlayground.track;
  const startTf = track.getWorldTransform(track.startDist + 6, 0);
  const lookTf = track.getWorldTransform(track.startDist + 46, 0);
  const camPos = startTf.position
    .clone()
    .addScaledVector(startTf.tangentXZ, -2)
    .addScaledVector(startTf.right, -11.5)
    .add(new THREE.Vector3(0, 9.5, 0));

  camera.fov = 56;
  camera.updateProjectionMatrix();
  camera.position.copy(camPos);
  controls.target.copy(lookTf.position).add(new THREE.Vector3(0, 1.8, 0));
  controls.update();

  const lanes = getGridLanes(state.racers.length - 1);
  state.racers.forEach((r, idx) => {
    r.reset(track, lanes[idx]);
    r.distance = 18 + (idx % 3) * 3;
    r.syncTransformToTrack(track);
  });
  syncAllUI();
}

function startRace() {
  clearCountdownHideTimer();
  returnToFinishModal = false;
  if (document.activeElement && !isTypingInInput() && typeof document.activeElement.blur === 'function') {
    document.activeElement.blur();
  }
  leaveGallery();
  if (pendingWorldRebuild) rebuildPlaygroundWorld();
  audio.unlock();
  const track = state.activePlayground.track;
  finishReplay.reset();
  audio.resetCommentary(true);
  audio.prepareFinishDrums(finishDrums);
  ui.voiceToast.classList.add('hidden');
  // Reset obstacle hit tracking for fresh heat!
  for (const obs of state.activePlayground.obstacles) {
    obs.resolvedBy.clear();
  }

  state.gamePhase = 'countdown';
  state.countdownLeft = 3.2;
  state.lastCountdownInt = 4;
  state.raceTime = 0;
  state.wasLeading = false;
  state.finalSprintAnnounced = false;

  document.body.classList.remove('phase-lobby');
  document.body.classList.add('dock-collapsed', 'phase-racing');

  ui.homeLobby.classList.add('hidden');
  ui.topBar.classList.remove('hidden');
  ui.exploreCard.classList.add('hidden');
  ui.playgroundDock.classList.add('hidden');
  ui.finishModal.classList.add('hidden');
  ui.celebrationOverlay.classList.add('hidden');
  ui.telemetryPanel.classList.remove('hidden');
  ui.raceActionPad.classList.remove('hidden');
  ui.touchControls.classList.toggle('hidden', !isTouchMode);
  ui.btnMobilePause.classList.toggle('hidden', !isTouchMode);
  ui.pauseModal.classList.add('hidden');
  state.isPaused = false;
  ui.raceProgressBar.classList.remove('hidden');
  touchLayout.apply();
  ui.countdownText.textContent = '३';
  ui.countdownSub.textContent = 'PODIUM PRIZES • बक्षिसे';
  document.getElementById('countdown-prizes').hidden = false;
  ui.countdownBanner.classList.remove('hidden');
  haptic(25);

  controls.minDistance = 6;
  controls.maxDistance = 240;
  setCameraMode(settings.get('defaultCamera') || 'chase');

  const lanes = getGridLanes(state.racers.length - 1);
  state.racers.forEach((r, idx) => r.reset(track, lanes[idx]));
  snapCameraToRacer();
  syncAllUI();
}

function setRaceMode(mode) {
  if (state.raceMode === mode) return;
  state.raceMode = mode;
  audio.setRaceMode(mode);
  rebuildRacersPreservePos();
  syncAllUI();
}

function setDifficultyPreset(presetId) {
  if (!DIFFICULTY_PRESETS[presetId]) return;
  state.difficultyPreset = presetId;
  state.levelConfig = getLevelConfig(state.level, state.difficultyPreset, state.seasonOverride);
  syncAllUI();
  if (!ui.levelsModal.classList.contains('hidden')) buildLevelsModal();
}

function cycleSeason() {
  const next = SEASON_ORDER[(SEASON_ORDER.indexOf(state.seasonOverride) + 1) % SEASON_ORDER.length];
  state.seasonOverride = next;
  state.levelConfig = getLevelConfig(state.level, state.difficultyPreset, state.seasonOverride);
  rebuildPlaygroundWorld();
  if (state.gamePhase === 'lobby') enterLobbyMode();
  else if (state.gamePhase === 'explore') enterExploreMode();
}

function setCameraMode(mode) {
  state.cameraMode = mode;
  ui.camLabel.textContent = CAMERA_LABELS[mode];
  controls.enabled = mode === 'orbit';
  if (mode === 'orbit' && state.player) {
    controls.target.copy(state.player.root.position).add(new THREE.Vector3(0, 1.8, 0));
  }
}

function cycleCameraMode() {
  const next = (CAMERA_MODES.indexOf(state.cameraMode) + 1) % CAMERA_MODES.length;
  setCameraMode(CAMERA_MODES[next]);
}

function snapCameraToRacer() {
  if (!state.player) return;
  const p = state.player.root.position;
  const yaw = state.player.root.rotation.y;
  camera.fov = 58;
  camera.updateProjectionMatrix();
  camera.position.set(p.x - Math.sin(yaw) * 10.2, p.y + 4.4, p.z - Math.cos(yaw) * 10.2);
  camera.lookAt(p.x + Math.sin(yaw) * 8, p.y + 1.8, p.z + Math.cos(yaw) * 8);
}

// ---------------------------------------------------------------------------
// Player Trigger Actions: TIMED NITRO (N/Shift) & CAPS LOCK JUMP!
// ---------------------------------------------------------------------------

function triggerPlayerNitro() {
  if (state.gamePhase !== 'racing' || !state.player) return;
  if (state.player.tryTriggerNitro()) {
    profile.recordNitro();
    audio.playNitroIgnite();
    haptic([30, 20, 50]);
    showActionPopup(`🔥 NITRO OVERDRIVE (${state.player.nitroTimeLeft.toFixed(1)}s)!`);
  } else if (!state.player.nitroActive && state.player.nitroCharge < 35) {
    showActionPopup('⚡ NITRO NEEDS 35%+ — JUMP HURDLES TO CHARGE!', true);
  }
}

function triggerPlayerJump() {
  if (state.gamePhase !== 'racing' || !state.player) return;
  if (state.player.tryJump()) {
    profile.recordJump(false);
    audio.playJumpWhoosh();
    haptic(18);
    if (Math.random() < 0.45) {
      audio.triggerMarathiVoice('jump', false);
    }
  }
}

function handlePlayerRacerEvent(eventType, obs) {
  if (!state.activePlayground) return;
  if (eventType === 'land') {
    audio.playLandingThud(state.activePlayground.config.surface.wet);
    haptic(26);
  } else if (eventType === 'hurdle_clear') {
    profile.recordJump(true);
    audio.playHurdleCleared();
    haptic([15, 28, 22]);
    const label =
      obs.type === 'road_hole' ? 'HOLE LEAPT' :
      obs.type === 'track_stones' ? 'STONES CLEARED' : 'HURDLE CLEARED';
    showActionPopup(`🦘 ${label}! +18% NITRO!`);
  } else if (eventType === 'obstacle_hit') {
    audio.playObstacleHit();
    haptic([55, 30, 55]);
    const label =
      obs.type === 'road_hole' ? '🕳️ HIT ROAD HOLE! TAP JUMP!' :
      obs.type === 'track_stones' ? '🪨 HIT STONES! TAP JUMP!' :
      '⚠️ HURDLE HIT! TAP JUMP!';
    showActionPopup(label, true);
  }
}

// ---------------------------------------------------------------------------
// Camera Follow Updates (Zero-GC, Smooth Exponential Damping + Nitro FOV)
// ---------------------------------------------------------------------------

const camTargetPos = new THREE.Vector3();
const camLookAt = new THREE.Vector3();
const camFwd = new THREE.Vector3();
const camRight = new THREE.Vector3();
const camOrbitGoal = new THREE.Vector3();

function updateCamera(dt, elapsed) {
  if (!state.player) return;

  // Grand End-of-Race Cinematic 360° Gulal Celebration Hero Orbit!
  if (state.gamePhase === 'celebrating') {
    const p = state.player.root.position;
    const ang = state.player.root.rotation.y + 0.55 + state.celebrationElapsed * 0.58;
    const radius = 10.6;
    const height = 3.6 + Math.sin(state.celebrationElapsed * 1.1) * 0.65;
    camTargetPos.set(
      p.x + Math.sin(ang) * radius,
      p.y + height,
      p.z + Math.cos(ang) * radius
    );
    camLookAt.set(p.x, p.y + 1.65, p.z);
    camera.position.lerp(camTargetPos, 1 - Math.exp(-4.5 * dt));
    camera.lookAt(camLookAt);
    const celebFov = 50;
    if (Math.abs(camera.fov - celebFov) > 0.05) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, celebFov, 1 - Math.exp(-4.0 * dt));
      camera.updateProjectionMatrix();
    }
    return;
  }

  if (state.cameraMode === 'orbit') {
    if (state.gamePhase === 'racing') {
      camOrbitGoal.set(
        state.player.root.position.x,
        state.player.root.position.y + 1.6,
        state.player.root.position.z
      );
      controls.target.lerp(camOrbitGoal, 1 - Math.exp(-5.0 * dt));
    }
    controls.update();
    return;
  }

  const p = state.player.root.position;
  const yaw = state.player.root.rotation.y;
  camFwd.set(Math.sin(yaw), 0, Math.cos(yaw));
  camRight.set(-camFwd.z, 0, camFwd.x);

  const baseFov = settings.get('cameraFov') || 56;
  const speedNorm = THREE.MathUtils.clamp(state.player.speed / 24, 0, 1.4);
  const nitroFovKick = state.player.nitroActive ? 13 : state.player.boosting ? 6 : 0;
  const targetFov =
    state.cameraMode === 'jockey'
      ? baseFov + 10 + nitroFovKick * 0.75
      : baseFov + speedNorm * 8 + nitroFovKick;

  const fovSmooth = 1 - Math.exp(-6.5 * dt);
  if (Math.abs(camera.fov - targetFov) > 0.02) {
    camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, fovSmooth);
    camera.updateProjectionMatrix();
  }

  const shakeAllowed = settings.get('cameraShake');
  const rumbleAmt =
    shakeAllowed && state.gamePhase === 'racing' && state.player.speed > 5 && !state.player.isAirborne
      ? (0.022 + (state.player.nitroActive ? 0.06 : state.player.boosting ? 0.038 : 0)) * speedNorm
      : 0;
  const shakeX = Math.sin(elapsed * 34) * rumbleAmt;
  const shakeY = Math.cos(elapsed * 42) * rumbleAmt * 0.8;

  if (state.cameraMode === 'chase') {
    const backDist = 8.35 + speedNorm * 0.58 + (state.player.nitroActive ? 0.65 : 0);
    const height = 3.45 + speedNorm * 0.22;
    camTargetPos.copy(p).addScaledVector(camFwd, -backDist);
    camTargetPos.x += shakeX;
    camTargetPos.y += height + shakeY;
    camLookAt.copy(p).addScaledVector(camFwd, 9.5);
    camLookAt.y += 1.4;
    camera.position.lerp(camTargetPos, 1 - Math.exp(-8.5 * dt));
    camera.lookAt(camLookAt);
  } else if (state.cameraMode === 'broadcast') {
    camTargetPos.copy(p).addScaledVector(camFwd, 4.5).addScaledVector(camRight, 11.5);
    camTargetPos.y += 4.2;
    camLookAt.copy(p).addScaledVector(camFwd, 2.0);
    camLookAt.y += 1.5;
    camera.position.lerp(camTargetPos, 1 - Math.exp(-6.5 * dt));
    camera.lookAt(camLookAt);
  } else if (state.cameraMode === 'jockey') {
    camTargetPos.copy(p).addScaledVector(camFwd, -1.72);
    camTargetPos.x += shakeX * 0.6;
    camTargetPos.y += 2.48 + shakeY * 0.6;
    camLookAt.copy(p).addScaledVector(camFwd, 18.0);
    camLookAt.y += 1.65;
    camera.position.lerp(camTargetPos, 1 - Math.exp(-16.0 * dt));
    camera.lookAt(camLookAt);
  }
}

// ---------------------------------------------------------------------------
// Grand End-of-Race GULAL Celebration (All Teams & Crowd + Instant SKIP!)
// ---------------------------------------------------------------------------

function startGulalCelebration(previewMode = false) {
  resetTouchInputs();

  const sorted = [...state.racers].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.distance - a.distance;
  });

  const playerRank = previewMode ? 1 : sorted.findIndex((r) => r.isPlayer) + 1;
  const lvCfg = state.levelConfig;
  const pg = PLAYGROUNDS[state.playgroundIndex];
  const finishSec = state.player ? (state.player.finishTime || state.raceTime || 28.42) : 28.42;

  let res = { passed: true, passRank: 1, newlyUnlockedLevel: null };
  let earnedCoins = lvCfg.coinReward;
  if (!previewMode) {
    res = career.recordResult(state.level, playerRank, finishSec, state.raceMode);
    if (playerRank === 1 && state.activePlayground?.config?.props?.rain) {
      profile.stats.rainyWins = (profile.stats.rainyWins || 0) + 1;
    }
    profile.recordRaceFinish({ rank: playerRank, time: finishSec, pgId: pg.id });
    earnedCoins = Math.round(lvCfg.coinReward * (playerRank === 1 ? 1.0 : playerRank === 2 ? 0.6 : 0.35));
    inventory.addCoins(earnedCoins);
  }

  state.pendingFinishData = { sorted, playerRank, lvCfg, pg, res, earnedCoins, previewMode };

  // Hide racing HUD so players enjoy the full-screen 3D Gulal Celebration!
  ui.homeLobby.classList.add('hidden');
  ui.topBar.classList.add('hidden');
  ui.touchControls.classList.add('hidden');
  ui.raceActionPad.classList.add('hidden');
  ui.telemetryPanel.classList.add('hidden');
  ui.raceProgressBar.classList.add('hidden');
  ui.countdownBanner.classList.add('hidden');
  ui.btnMobilePause.classList.add('hidden');
  ui.pauseModal.classList.add('hidden');
  state.isPaused = false;

  controls.enabled = false;
  ui.voiceToast.classList.add('hidden');
  ui.celebrationOverlay.classList.remove('hidden');
  haptic([45, 35, 90]);
  audio.playFinishFanfare(playerRank === 1);
  if (!previewMode) audio.startFinishDrums();

  if (!previewMode && settings.get('finishReplay') && finishReplay.start(state.player, state.racers.length)) {
    state.gamePhase = 'replay';
    ui.celebrationOverlay.classList.add('replaying');
    ui.celebTitle.textContent = 'SLOW MOTION';
    ui.celebSub.textContent = '01 / 03 · CHASE';
    ui.celebTimerTxt.textContent = 'Replay';
    particles.clear();
    return;
  }
  beginGulal();
}

function beginGulal() {
  const { playerRank, pg } = state.pendingFinishData;
  state.gamePhase = 'celebrating';
  state.celebrationTimeLeft = 6.8;
  state.celebrationElapsed = 0;
  state.gulalBurstTimer = .35;
  ui.celebrationOverlay.classList.remove('replaying');
  // Coat ALL bulls, horses, jockeys & carts in festive pink-saffron GULAL powder!
  state.racers.forEach((r, idx) => {
    r.celebrating = true;
    r.setGulalCoating(true, idx === 0 ? 0.48 : 0.34);
  });

  // Massive initial Gulal Powder Cloud Explosion across all carts & crowds!
  if (state.player) {
    const p = state.player.root.position;
    particles.spawnGulalCelebration(p.x, p.y, p.z);
    particles.spawnGrandGulalShower(p, state.racers);

    // Immediately snap Celebration Hero Camera to dramatic front-3/4 angle so ALL Gulal-coated teams are framed right away!
    const ang = state.player.root.rotation.y + 0.52;
    camera.position.set(p.x + Math.sin(ang) * 10.6, p.y + 3.6, p.z + Math.cos(ang) * 10.6);
    camera.fov = 50;
    camera.updateProjectionMatrix();
    camera.lookAt(p.x, p.y + 1.65, p.z);
  }


  // Festive Gulal Celebration Banner + Instant Skip Button!
  if (playerRank === 1) {
    ui.celebTitle.textContent = '🏆 गुलाल उधळा! SHARYAT CHAMPION!';
    ui.celebSub.textContent = `${profile.teamName} • संपूर्ण मैदानात विजयाचा गुलाल व ढोल-ताशांचा गजर!`;
  } else {
    ui.celebTitle.textContent = `🎉 #${playerRank} FINISH — गुलाल उत्सव!`;
    ui.celebSub.textContent = `${pg.marathi} • शानदार शर्यत! संपूर्ण मैदानात टाळ्यांचा कडकडाट!`;
  }
  ui.celebTimerTxt.textContent = '7s';
  ui.celebrationOverlay.classList.remove('hidden');
}

function finishCelebrationAndShowPodium() {
  if (!state.pendingFinishData) return;
  if (state.gamePhase === 'replay') {
    finishReplay.seek(state.racers, state.activePlayground.track, 1);
    beginGulal();
    return;
  }
  audio.stopFinishDrums();
  ui.celebrationOverlay.classList.add('hidden');
  state.gamePhase = 'finished';

  const data = state.pendingFinishData;
  state.pendingFinishData = null;
  if (!data) return;

  const { sorted, playerRank, lvCfg, pg, res, earnedCoins } = data;

  const medals = ['🏆', '🥈', '🥉', '🚩'];
  const titles = [
    '1ST PLACE — गुलाल उधळा! CHAMPION!',
    '2ND PLACE — PHOTO FINISH!',
    '3RD PLACE — GALLANT RUN!',
    '4TH PLACE — UPGRADE IN INVENTORY!',
  ];

  showAward(data);
  ui.finishMedal.textContent = medals[playerRank - 1] || '🚩';
  ui.finishHeading.textContent = titles[playerRank - 1] || 'RACE COMPLETE!';
  ui.finishSub.textContent = `Level ${lvCfg.level} (${lvCfg.season.marathi}) • ${pg.marathi} • +🪙 ${earnedCoins} Coins`;

  if (res.passed && state.level < 100) {
    ui.finishUnlockBanner.textContent = `🔓 LEVEL ${String(state.level + 1).padStart(2, '0')} UNLOCKED! Harder AI & Hazards Next!`;
    ui.finishUnlockBanner.classList.remove('hidden');
    ui.btnNextLevel.textContent = `▶ Level ${String(state.level + 1).padStart(2, '0')} →`;
    ui.btnNextLevel.disabled = false;
  } else if (state.level === 100 && res.passed) {
    ui.finishUnlockBanner.textContent = '👑 ALL 100 LEVELS CONQUERED — MAHASHARYAT SAMRAT!';
    ui.finishUnlockBanner.classList.remove('hidden');
    ui.btnNextLevel.textContent = '👑 Replay Level 100';
    ui.btnNextLevel.disabled = false;
  } else if (state.level === 100 && !res.passed) {
    ui.finishUnlockBanner.textContent = `Finish #${res.passRank} to become Mahasharyat Samrat!`;
    ui.finishUnlockBanner.classList.remove('hidden');
    ui.btnNextLevel.textContent = '🔒 Win Level 100';
    ui.btnNextLevel.disabled = true;
  } else {
    ui.finishUnlockBanner.textContent = `Finish #${res.passRank} or better to unlock Level ${state.level + 1}!`;
    ui.finishUnlockBanner.classList.remove('hidden');
    ui.btnNextLevel.textContent = career.isUnlocked(state.level + 1) ? `▶ Level ${state.level + 1} →` : '🔒 Beat Level First';
    ui.btnNextLevel.disabled = !career.isUnlocked(state.level + 1);
  }

  // Announce newly unlocked Bull / Horse / Chhakda / Accessory in Inventory!
  if (res.newlyUnlockedLevel) {
    const newItems = inventory.getNewlyUnlockedItemsAtLevel(res.newlyUnlockedLevel);
    if (newItems.length > 0) {
      ui.finishGearBanner.textContent = `🎁 NEW INVENTORY UNLOCK: ${newItems.map((it) => `${it.icon} ${it.name}`).join(', ')} — Equip in Inventory!`;
      ui.finishGearBanner.classList.remove('hidden');
    } else {
      ui.finishGearBanner.classList.add('hidden');
    }
  } else {
    ui.finishGearBanner.classList.add('hidden');
  }

  ui.finishLeaderboard.innerHTML = sorted
    .map((r, idx) => {
      const timeStr = r.finished
        ? `${r.finishTime.toFixed(3)}s`
        : `${Math.round((r.distance / state.activePlayground.track.raceLength) * 100)}%`;
      return `
        <div class="board-row ${r.isPlayer ? 'is-player' : ''}">
          <span>#${idx + 1} &nbsp; ${escapeHtml(r.team.name)}</span>
          <span>${timeStr}</span>
        </div>
      `;
    })
    .join('');

  syncAllUI();
  ui.finishModal.classList.remove('hidden');
}

function updateHUD() {
  if (!state.player || !state.activePlayground) return;
  const track = state.activePlayground.track;

  const kmh = Math.round(state.player.speed * 3.6);
  if (state.gamePhase === 'racing') {
    profile.recordSpeed(kmh);
  }
  ui.hudSpeed.textContent = String(kmh);

  const stam = Math.round(state.player.stamina);
  ui.hudStaminaPct.textContent = `${stam}%`;
  ui.hudStaminaFill.style.width = `${stam}%`;

  // Update Timed NITRO & Caps Lock / Touch JUMP Action Pads!
  if (state.player.nitroActive) {
    const pct = Math.min(100, (state.player.nitroTimeLeft / state.player.nitroMaxDur) * 100);
    ui.hudNitroLabel.textContent = `${state.player.nitroTimeLeft.toFixed(1)}s`;
    ui.hudNitroFill.style.width = `${pct}%`;
    ui.hudNitroHint.textContent = '🔥 OVERDRIVE ACTIVE!';
    ui.btnHudNitro.classList.add('firing');
    ui.btnHudNitro.classList.remove('ready');

    ui.touchNitroTxt.textContent = `${state.player.nitroTimeLeft.toFixed(1)}s`;
    ui.touchNitro.style.setProperty('--nitro-pct', `${Math.round(pct)}%`);
    ui.touchNitro.classList.add('firing');
    ui.touchNitro.classList.remove('ready');
  } else {
    const chg = Math.round(state.player.nitroCharge);
    ui.hudNitroLabel.textContent = `${chg}%`;
    ui.hudNitroFill.style.width = `${chg}%`;
    const isReady = chg >= 35;
    const kNitroLabel = formatActionKeys(getBindings(), 'nitro', ' / ').toUpperCase();
    ui.hudNitroHint.textContent = isReady ? `READY! PRESS ${kNitroLabel}` : 'CHARGING (35% MIN)';
    ui.btnHudNitro.classList.toggle('ready', isReady);
    ui.btnHudNitro.classList.remove('firing');

    ui.touchNitroTxt.textContent = `${chg}%`;
    ui.touchNitro.style.setProperty('--nitro-pct', `${chg}%`);
    ui.touchNitro.classList.toggle('ready', isReady);
    ui.touchNitro.classList.remove('firing');
  }

  ui.btnHudJump.classList.toggle('airborne', state.player.isAirborne);
  ui.hudJumpStatus.textContent = state.player.isAirborne
    ? 'AIRBORNE! 🦘'
    : formatActionKeys(getBindings(), 'jump', ' / ').toUpperCase();
  ui.touchJump.classList.toggle('airborne', state.player.isAirborne);

  if (state.gamePhase === 'racing' || state.gamePhase === 'countdown') {
    ui.hudTimer.textContent = `${state.raceTime.toFixed(2)}s`;

    const ranked = [...state.racers].sort((a, b) => b.distance - a.distance);
    const pos = ranked.findIndex((r) => r.isPlayer) + 1;
    ui.hudPosition.textContent = `${pos} / ${state.racers.length}`;

    if (state.gamePhase === 'racing' && state.raceTime > 3.5) {
      if (pos === 1 && !state.wasLeading) {
        state.wasLeading = true;
        audio.triggerMarathiVoice('leadTaken', false);
      } else if (pos > 1) {
        state.wasLeading = false;
      }

      const progress = state.player.distance / track.raceLength;
      if (progress > 0.78 && !state.finalSprintAnnounced) {
        state.finalSprintAnnounced = true;
        audio.triggerMarathiVoice('finalSprint', true);
        audio.playTutariFanfare(false);
      }
    }

    const pct = (r) => `${THREE.MathUtils.clamp((r.distance / track.raceLength) * 100, 0, 100).toFixed(1)}%`;
    ui.markerPlayer.style.left = pct(state.racers[0]);
    if (state.racers[1]) ui.markerAi1.style.left = pct(state.racers[1]);
    if (state.racers[2]) ui.markerAi2.style.left = pct(state.racers[2]);
    if (state.racers[3]) ui.markerAi3.style.left = pct(state.racers[3]);
  }
}

// ---------------------------------------------------------------------------
// Input & Event Wiring
// ---------------------------------------------------------------------------

function isTypingInInput() {
  const el = document.activeElement;
  return el && (el.tagName === 'INPUT' || el.tagName === 'SELECT' || el.tagName === 'TEXTAREA');
}

function getPlayerInput() {
  const b = getBindings();
  const autoGas =
    (isTouchMode && touchInput.autoRun && !touchInput.brake) ||
    (!isTouchMode && settings.get('autoRunDesktop') && !isAnyHeld(b, 'brake', keys));
  const throttle = isAnyHeld(b, 'throttle', keys) || autoGas || touchInput.haak ? 1 : 0;
  const brake = isAnyHeld(b, 'brake', keys) || touchInput.brake;
  let steer = touchInput.steerAxis || 0;
  if (isAnyHeld(b, 'steerLeft', keys) || touchInput.left) steer = -1;
  if (isAnyHeld(b, 'steerRight', keys) || touchInput.right) steer = 1;
  steer = THREE.MathUtils.clamp(steer, -1, 1);
  const boost = isAnyHeld(b, 'boost', keys) || touchInput.haak;

  if (boost && !prevBoostPressed && state.gamePhase === 'racing') {
    audio.playBoostSnap(state.raceMode);
  }
  prevBoostPressed = boost;

  return {
    throttle,
    brake,
    steer,
    boost,
    steerSensitivity: settings.get('steerSensitivity') || 1.0,
    handlingStyle: settings.get('handlingStyle') || 'balanced',
  };
}

window.addEventListener('keydown', (e) => {
  // Interactive key remapping capture runs first inside Settings -> Keys
  if (listeningKeyTarget && !ui.settingsModal.classList.contains('hidden')) {
    e.preventDefault();
    e.stopPropagation();
    if (e.repeat) return;
    if (e.code === 'Escape') {
      listeningKeyTarget = null;
      renderSettingsModal();
      return;
    }
    if (DISALLOWED_CODES.has(e.code)) {
      showActionPopup('That key is reserved by the system', true);
      return;
    }
    const { actionId, slotIndex } = listeningKeyTarget;
    const { bindings: nextBindings, clearedFrom } = assignKeySlot(getBindings(), actionId, slotIndex, e.code);
    settings.set('keyBindings', nextBindings);
    listeningKeyTarget = null;
    if (document.activeElement && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }
    syncKeyHints();
    renderSettingsModal();
    const act = KEY_ACTIONS.find((a) => a.id === actionId);
    const label = formatActionKeys({ tmp: [e.code] }, 'tmp');
    showActionPopup(
      clearedFrom
        ? `⌨️ ${act?.label}: ${label} (moved from ${clearedFrom})`
        : `⌨️ ${act?.label}: ${label}`
    );
    return;
  }

  if (document.querySelector('dialog[open]')) return;
  const anyOverlayOpen =
    state.isPaused ||
    !ui.pauseModal.classList.contains('hidden') ||
    !ui.profileModal.classList.contains('hidden') ||
    !ui.inventoryModal.classList.contains('hidden') ||
    !ui.missionsModal.classList.contains('hidden') ||
    !ui.levelsModal.classList.contains('hidden') ||
    !ui.mapsModal.classList.contains('hidden') ||
    !ui.soundboardModal.classList.contains('hidden') ||
    !ui.settingsModal.classList.contains('hidden');
  if (anyOverlayOpen) {
    if (e.code === 'Escape') {
      e.preventDefault();
      window.onAndroidBackPressed();
    } else if (!e.repeat && state.isPaused && ui.settingsModal.classList.contains('hidden') && matchesBinding(getBindings(), 'pause', e.code)) {
      e.preventDefault();
      setPaused(false);
    }
    return;
  }
  if (isTypingInInput()) return;
  if (previewMode !== null) {
    if (e.code === 'Escape') enterLobbyMode();
    return;
  }

  const b = getBindings();
  audio.unlock();
  keys.add(e.code);

  if (['replay', 'celebrating'].includes(state.gamePhase) &&
      (e.code === 'Space' || e.code === 'Enter' || e.code === 'Escape' || matchesBinding(b, 'boost', e.code) || matchesBinding(b, 'start', e.code))) {
    e.preventDefault();
    finishCelebrationAndShowPodium();
    return;
  }

  if (state.gamePhase === 'replay' || state.gamePhase === 'celebrating') return;

  if (state.gamePhase === 'racing' && (isBoundGameplayKey(b, e.code) || e.code === 'Space' || e.code.startsWith('Arrow'))) {
    e.preventDefault();
  }

  if (e.repeat) return;

  if (matchesBinding(b, 'jump', e.code)) {
    e.preventDefault();
    triggerPlayerJump();
    return;
  }

  if (matchesBinding(b, 'nitro', e.code) && state.gamePhase === 'racing') {
    e.preventDefault();
    triggerPlayerNitro();
    return;
  }

  if (matchesBinding(b, 'start', e.code) && state.gamePhase === 'lobby') {
    e.preventDefault();
    startRace();
  } else if (e.code === 'Escape' || (matchesBinding(b, 'pause', e.code) && (state.gamePhase === 'racing' || state.gamePhase === 'countdown'))) {
    e.preventDefault();
    window.onAndroidBackPressed();
  } else if (matchesBinding(b, 'camera', e.code) && state.gamePhase !== 'lobby') {
    cycleCameraMode();
  } else if (matchesBinding(b, 'restart', e.code) && (state.gamePhase === 'racing' || state.gamePhase === 'finished')) {
    startRace();
  } else if (matchesBinding(b, 'mode', e.code)) {
    setRaceMode(state.raceMode === 'bailgada' ? 'ghodabail' : 'bailgada');
  } else if (matchesBinding(b, 'voiceStyle', e.code)) {
    const next = audio.cycleVoiceStyle();
    syncAllUI();
    showActionPopup(`${next.icon} VOICE STYLE: ${next.label}`);
    audio.playRealDialogue('11_dj_aawaz', { priority: true, allowRepeat: true });
    if (!ui.soundboardModal.classList.contains('hidden')) renderSoundboardModal();
  } else if (matchesBinding(b, 'hype', e.code)) {
    audio.triggerHypeCall();
  } else if (e.code.startsWith('Digit')) {
    const digit = parseInt(e.code.replace('Digit', ''), 10);
    if (!Number.isNaN(digit)) {
      const idx = digit === 0 ? 9 : digit - 1;
      if (idx >= 0 && idx < PLAYGROUNDS.length) selectPlayground(idx);
    }
  }
});

window.addEventListener('keyup', (e) => keys.delete(e.code));

function closeAllModals() {
  listeningKeyTarget = null;
  ui.profileModal.classList.add('hidden');
  ui.inventoryModal.classList.add('hidden');
  ui.missionsModal.classList.add('hidden');
  ui.levelsModal.classList.add('hidden');
  ui.mapsModal.classList.add('hidden');
  ui.soundboardModal.classList.add('hidden');
  ui.settingsModal.classList.add('hidden');
}

function renderSettingsModal() {
  const tab = state.activeSettingsTab;
  ui.settingsTabs.querySelectorAll('.set-tab').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === tab);
  });

  const body = ui.settingsBody;
  body.innerHTML = '';

  const addSegRow = (title, desc, options, currentVal, onPick) => {
    const row = document.createElement('div');
    row.className = 'set-row';
    row.innerHTML = `<div class="set-info"><strong>${title}</strong><small>${desc}</small></div><div class="set-ctrl set-seg-group"></div>`;
    const grp = row.querySelector('.set-seg-group');
    options.forEach((opt) => {
      const b = document.createElement('button');
      b.className = `set-seg-btn ${currentVal === opt.value ? 'active' : ''}`;
      b.textContent = opt.label;
      b.addEventListener('click', () => {
        audio.unlock();
        haptic(10);
        onPick(opt.value);
        renderSettingsModal();
      });
      grp.appendChild(b);
    });
    body.appendChild(row);
  };

  const addSliderRow = (title, desc, min, max, step, val, fmt, onInput) => {
    const row = document.createElement('div');
    row.className = 'set-row';
    row.innerHTML = `
      <div class="set-info"><strong>${title}</strong><small>${desc}</small></div>
      <div class="set-ctrl set-slider-wrap">
        <input type="range" class="set-slider" min="${min}" max="${max}" step="${step}" value="${val}" />
        <span class="set-val-pill">${fmt(val)}</span>
      </div>
    `;
    const inp = row.querySelector('input');
    const pill = row.querySelector('.set-val-pill');
    inp.addEventListener('input', () => {
      const num = parseFloat(inp.value);
      pill.textContent = fmt(num);
      onInput(num);
    });
    body.appendChild(row);
  };

  const addToggleRow = (title, desc, currentBool, onToggle) => {
    const row = document.createElement('div');
    row.className = 'set-row';
    row.innerHTML = `
      <div class="set-info"><strong>${title}</strong><small>${desc}</small></div>
      <div class="set-ctrl">
        <button class="set-toggle ${currentBool ? 'on' : ''}">${currentBool ? 'ON' : 'OFF'}</button>
      </div>
    `;
    row.querySelector('button').addEventListener('click', () => {
      audio.unlock();
      haptic(10);
      onToggle(!currentBool);
      renderSettingsModal();
    });
    body.appendChild(row);
  };

  if (tab === 'graphics') {
    addSegRow(
      'Graphics Quality Preset',
      'Quickly balance visual richness & silky frame rate (ग्राफिक्स दर्जा)',
      [
        { value: 'low', label: 'Low (Max FPS)' },
        { value: 'medium', label: 'Medium' },
        { value: 'high', label: 'High (Ultra Natural)' },
      ],
      settings.get('graphicsPreset'),
      (v) => {
        settings.applyGraphicsPreset(v);
        applyLiveSettings(true);
        showActionPopup(`🎨 GRAPHICS: ${GRAPHICS_PRESETS[v].label.toUpperCase()}`);
      }
    );
    addSegRow(
      'Render resolution',
      `Auto HD adapts to frame rate · Native uses the full screen · ${renderer.domElement.width} × ${renderer.domElement.height}`,
      [
        { value: 'auto', label: 'Auto HD' },
        { value: 0.75, label: '0.75×' },
        { value: 1, label: '1×' },
        { value: 1.25, label: '1.25×' },
        { value: 1.5, label: '1.5×' },
        { value: 2, label: '2×' },
        { value: 'native', label: 'Native' },
      ],
      settings.get('pixelRatioScale'),
      (v) => { settings.set('pixelRatioScale', v); applyLiveSettings(false); }
    );
    addSegRow(
      'Dynamic Sun Shadows',
      'Soft ground shadows stay visible when sun shadows are off',
      [
        { value: 'off', label: 'OFF' },
        { value: 'low', label: 'Low' },
        { value: 'medium', label: 'Medium' },
        { value: 'high', label: 'High' },
      ],
      settings.get('shadowQuality'),
      (v) => { settings.set('shadowQuality', v); applyLiveSettings(true); }
    );
    addSegRow(
      'Countryside Nature Density',
      'Wild grass tufts, bushes, wildflowers & natural Neem/Mango trees',
      [
        { value: 'low', label: 'Light' },
        { value: 'medium', label: 'Balanced' },
        { value: 'high', label: 'Lush Natural' },
      ],
      settings.get('natureDensity'),
      (v) => { settings.set('natureDensity', v); applyLiveSettings(true); }
    );
    addToggleRow(
      'Dust, Nitro Flames & Rain Particles',
      'Hoof dust clouds, wet mud splashes & monsoon rainfall',
      settings.get('particlesEnabled'),
      (v) => { settings.set('particlesEnabled', v); applyLiveSettings(false); }
    );
    addSliderRow(
      'Camera Field of View (FOV)',
      'Wider angle increases sense of speed down natural hills',
      48, 70, 1, settings.get('cameraFov'), (v) => `${Math.round(v)}°`,
      (v) => { settings.set('cameraFov', v); }
    );
    addToggleRow(
      'Show Live FPS Counter',
      'Display real-time frame rate overlay in corner',
      settings.get('showFps'),
      (v) => { settings.set('showFps', v); applyLiveSettings(false); }
    );
  } else if (tab === 'sound') {
    addSliderRow(
      'Master Volume',
      'Overall game volume (एकूण आवाज)',
      0, 100, 5, settings.get('masterVolume'), (v) => `${Math.round(v)}%`,
      (v) => { settings.set('masterVolume', v); applyLiveSettings(false); }
    );
    addSliderRow(
      'Marathi Band Volume',
      'Dhol, Halgi, Sambal, Tasha, Zanj, Folk Banjo & Tutari',
      0, 100, 5, settings.get('bandVolume'), (v) => `${Math.round(v)}%`,
      (v) => { settings.set('bandVolume', v); applyLiveSettings(false); }
    );
    addSliderRow(
      'Live Marathi Dialogues Volume',
      '16 real Nashik Hindkesari commentator & crowd dialogues',
      0, 100, 5, settings.get('voiceVolume'), (v) => `${Math.round(v)}%`,
      (v) => { settings.set('voiceVolume', v); applyLiveSettings(false); }
    );
    addSliderRow(
      'Crowd volume',
      'Cheers and whistles · Set to zero for quiet stands',
      0, 100, 5, settings.get('crowdVolume'), (v) => `${Math.round(v)}%`,
      (v) => { settings.set('crowdVolume', v); applyLiveSettings(false); }
    );
    addSliderRow(
      'Race effects',
      'Galloping hooves, Nitro and jump landings',
      0, 100, 5, settings.get('sfxVolume'), (v) => `${Math.round(v)}%`,
      (v) => { settings.set('sfxVolume', v); applyLiveSettings(false); }
    );
    addSegRow(
      'Broadcast Voice Audio Style',
      'Real-time acoustic effect on live Marathi dialogues',
      VOICE_STYLES.map((s) => ({ value: s.id, label: `${s.icon} ${s.shortLabel}` })),
      audio.voiceStyle,
      (v) => {
        audio.setVoiceStyle(v);
        syncAllUI();
        audio.playRealDialogue('11_dj_aawaz', { priority: true, allowRepeat: true });
      }
    );
    addToggleRow(
      'Recorded voices only',
      'Turn off to include computer-generated commentary',
      audio.realClipsOnly,
      (v) => { audio.setRealClipsOnly(v); }
    );
  } else if (tab === 'vehicle') {
    if (isTouchMode) {
      const layoutRow = document.createElement('div');
      layoutRow.className = 'set-row';
      layoutRow.innerHTML = '<div class="set-info"><strong>Touch controls</strong><small>Move and resize each button on the race screen</small></div><button id="edit-layout">Adjust buttons</button>';
      layoutRow.querySelector('button').onclick = () => touchLayout.open();
      body.appendChild(layoutRow);
    } else {
      const keysRow = document.createElement('div');
      keysRow.className = 'set-row';
      keysRow.innerHTML = '<div class="set-info"><strong>Keyboard Controls (Windows / PC)</strong><small>Change Space, Jump, Nitro, WASD, Arrows &amp; hotkeys as you like</small></div><button id="open-keys-tab">⌨️ Customize Keys</button>';
      keysRow.querySelector('button').onclick = () => {
        listeningKeyTarget = null;
        state.activeSettingsTab = 'keys';
        renderSettingsModal();
      };
      body.appendChild(keysRow);
    }
    addSegRow(
      'Active Vehicle / Sharyat Mode',
      'Switch between 2 Khillar Bulls (Bailgada) or Horse + Bull (Ghoda-Bail)',
      [
        { value: 'bailgada', label: '🐂🐂 Bailgada' },
        { value: 'ghodabail', label: '🐎🐂 Ghoda-Bail' },
      ],
      state.raceMode,
      (v) => { setRaceMode(v); }
    );
    addSliderRow(
      'Steering Sensitivity',
      'How quickly your bulls/horse turn left & right (वळण वेग)',
      0.6, 1.8, 0.05, settings.get('steerSensitivity'), (v) => `${v.toFixed(2)}×`,
      (v) => { settings.set('steerSensitivity', v); }
    );
    addSegRow(
      'Handling & Dirt Drift Feel',
      'Customize cart stability vs realistic dirt slide on curves',
      [
        { value: 'arcade', label: 'High Grip (Easy)' },
        { value: 'balanced', label: 'Balanced' },
        { value: 'pro_drift', label: 'Pro Dirt Drift' },
      ],
      settings.get('handlingStyle'),
      (v) => { settings.set('handlingStyle', v); }
    );
    addSegRow(
      'Track Length Scale',
      'Customize race distance across all 10 playgrounds (लांबी)',
      [
        { value: 0.7, label: 'Sprint (~480m)' },
        { value: 1.0, label: 'Long Natural (~750m)' },
        { value: 1.35, label: 'Marathon (~1000m)' },
      ],
      settings.get('trackLengthScale'),
      (v) => {
        settings.set('trackLengthScale', v);
        applyLiveSettings(true);
        showActionPopup(`🛣️ TRACK LENGTH UPDATED!`);
      }
    );
    if (isTouchMode) {
      addToggleRow(
        'Android Auto-Run Sprint',
        'Automatically sprint on touchscreens so thumbs focus on Steer + J/N/B',
        settings.get('autoRunTouch'),
        (v) => { settings.set('autoRunTouch', v); applyLiveSettings(false); }
      );
      addSegRow(
        'Android Button Size (J / N / B)',
        'Adjust touch button scale for your thumb comfort',
        [
          { value: 0.85, label: 'Small' },
          { value: 1.0, label: 'Compact (Default)' },
          { value: 1.18, label: 'Large' },
        ],
        settings.get('touchScale'),
        (v) => { settings.set('touchScale', v); applyLiveSettings(false); }
      );
      addToggleRow(
        'Haptic Vibration Feedback',
        'Tactile rumble on jumps, Nitro ignition & Gulal victory',
        settings.get('hapticsEnabled'),
        (v) => { settings.set('hapticsEnabled', v); }
      );
    } else {
      addToggleRow(
        'Auto-Run (Hands-Free Throttle)',
        'Sprint automatically on Windows so you only steer, boost, jump & trigger Nitro',
        settings.get('autoRunDesktop'),
        (v) => { settings.set('autoRunDesktop', v); }
      );
    }
  } else if (tab === 'keys') {
    const bindings = getBindings();
    const toolbar = document.createElement('div');
    toolbar.className = 'kb-toolbar';
    const presetsWrap = document.createElement('div');
    presetsWrap.className = 'kb-presets';
    Object.entries(KEY_PRESETS).forEach(([pid, preset]) => {
      const pb = document.createElement('button');
      pb.type = 'button';
      pb.className = 'kb-preset-btn';
      pb.textContent = preset.label;
      pb.title = preset.desc;
      pb.addEventListener('click', () => {
        listeningKeyTarget = null;
        settings.set('keyBindings', buildPresetBindings(pid));
        syncKeyHints();
        renderSettingsModal();
        showActionPopup(`⌨️ PRESET: ${preset.label.toUpperCase()}`);
      });
      presetsWrap.appendChild(pb);
    });
    const resetKeysBtn = document.createElement('button');
    resetKeysBtn.type = 'button';
    resetKeysBtn.className = 'kb-preset-btn';
    resetKeysBtn.textContent = '↺ Reset Keys';
    resetKeysBtn.addEventListener('click', () => {
      listeningKeyTarget = null;
      settings.set('keyBindings', getDefaultKeyBindings());
      syncKeyHints();
      renderSettingsModal();
      showActionPopup('↺ KEYBOARD KEYS RESET!');
    });
    presetsWrap.appendChild(resetKeysBtn);
    toolbar.appendChild(presetsWrap);

    const tip = document.createElement('div');
    tip.className = 'kb-tip';
    tip.textContent = listeningKeyTarget
      ? 'Press any key to assign • Esc cancels'
      : 'Click any slot to remap • × or Right-Click clears';
    toolbar.appendChild(tip);
    body.appendChild(toolbar);

    KEY_GROUPS.forEach((grp) => {
      const gTitle = document.createElement('div');
      gTitle.className = 'kb-group-title';
      gTitle.textContent = grp.label;
      body.appendChild(gTitle);

      KEY_ACTIONS.filter((a) => a.group === grp.id).forEach((act) => {
        const pair = bindings[act.id] || [null, null];
        const row = document.createElement('div');
        row.className = 'kb-row';
        row.innerHTML = `<div class="set-info"><strong>${escapeHtml(act.label)}</strong><small>${escapeHtml(act.marathi)}</small></div><div class="kb-slots"></div>`;
        const slotsEl = row.querySelector('.kb-slots');

        [0, 1].forEach((slotIdx) => {
          const wrap = document.createElement('div');
          wrap.className = 'kb-slot-wrap';
          const code = pair[slotIdx];
          const isListening = listeningKeyTarget?.actionId === act.id && listeningKeyTarget?.slotIndex === slotIdx;

          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = `kb-key-btn ${isListening ? 'listening' : ''} ${!code && !isListening ? 'unbound' : ''}`;
          btn.textContent = isListening ? 'Press key...' : (code ? formatActionKeys({ tmp: [code] }, 'tmp') : (slotIdx === 0 ? 'Unbound' : '+ Alt'));
          btn.title = slotIdx === 0 ? 'Primary key (click to change)' : 'Alternate key (click to add/change)';
          btn.addEventListener('click', (ev) => {
            ev.currentTarget.blur();
            listeningKeyTarget = isListening ? null : { actionId: act.id, slotIndex: slotIdx };
            renderSettingsModal();
          });
          btn.addEventListener('contextmenu', (ev) => {
            ev.preventDefault();
            if (!code) return;
            const { bindings: next } = assignKeySlot(getBindings(), act.id, slotIdx, null);
            settings.set('keyBindings', next);
            listeningKeyTarget = null;
            syncKeyHints();
            renderSettingsModal();
          });
          wrap.appendChild(btn);

          if (code && !isListening) {
            const clr = document.createElement('button');
            clr.type = 'button';
            clr.className = 'kb-clear-btn';
            clr.textContent = '×';
            clr.title = 'Clear key';
            clr.addEventListener('click', () => {
              const { bindings: next } = assignKeySlot(getBindings(), act.id, slotIdx, null);
              settings.set('keyBindings', next);
              listeningKeyTarget = null;
              syncKeyHints();
              renderSettingsModal();
            });
            wrap.appendChild(clr);
          }
          slotsEl.appendChild(wrap);
        });
        body.appendChild(row);
      });
    });
  } else {
    if (!isTouchMode) {
      const isFull = Boolean(document.fullscreenElement);
      addSegRow(
        'Windows Display Mode',
        'Switch between resizable Windowed mode and borderless Fullscreen',
        [
          { value: 'windowed', label: '🪟 Windowed' },
          { value: 'fullscreen', label: '⛶ Fullscreen' },
        ],
        isFull ? 'fullscreen' : 'windowed',
        (v) => {
          if ((v === 'fullscreen') !== Boolean(document.fullscreenElement)) toggleFullscreen();
        }
      );
      addToggleRow(
        'Pause When Switching Windows (Alt+Tab)',
        'Automatically pause active race & mute audio when the window loses focus',
        settings.get('pauseOnBlur'),
        (v) => { settings.set('pauseOnBlur', v); }
      );
    }
    addSegRow(
      'Default Race Camera Angle',
      'Preferred camera perspective when launching from Phata',
      [
        { value: 'chase', label: '🎥 Chase' },
        { value: 'broadcast', label: '📺 Side TV' },
        { value: 'jockey', label: '🤠 Jockey POV' },
        { value: 'orbit', label: '🌐 Orbit' },
      ],
      settings.get('defaultCamera'),
      (v) => {
        settings.set('defaultCamera', v);
        if (state.gamePhase === 'racing') setCameraMode(v);
      }
    );
    addToggleRow(
      'Slow-motion finish replay',
      'Watch the final sprint from three camera angles before Gulal',
      settings.get('finishReplay'),
      (v) => settings.set('finishReplay', v)
    );
    addToggleRow(
      'Dynamic Camera Shake',
      'Subtle galloping earth rumble during high-speed Nitro sprints',
      settings.get('cameraShake'),
      (v) => { settings.set('cameraShake', v); }
    );
    addToggleRow(
      'Live Broadcast Voice Ticker',
      'Show ON-AIR Marathi commentary quote & spectrum bar banner',
      settings.get('showVoiceTicker'),
      (v) => {
        settings.set('showVoiceTicker', v);
        if (!v) ui.voiceToast.classList.add('hidden');
      }
    );
  }
}

const openSettingsModal = () => {
  audio.unlock();
  if (!state.isPaused && ['countdown', 'racing'].includes(state.gamePhase)) setPaused(true);
  ui.pauseModal.classList.add('hidden');
  closeAllModals();
  renderSettingsModal();
  ui.settingsModal.classList.remove('hidden');
};

function highlightPlayingDialoguePad(clipId) {
  ui.dialoguePadsGrid.querySelectorAll('.dlg-pad').forEach((btn) => {
    const active = Boolean(clipId) && btn.dataset.clipId === clipId;
    btn.classList.toggle('playing', active);
    const pill = btn.querySelector('.dlg-play-pill');
    if (pill) pill.textContent = active ? '🔊' : '▶';
  });
}

function renderSoundboardModal() {
  ui.chkRealOnly.checked = audio.realClipsOnly;

  // 1. Render 4 Unique Broadcast Audio Style Cards
  ui.voiceStylesGrid.innerHTML = '';
  VOICE_STYLES.forEach((st) => {
    const card = document.createElement('button');
    card.className = `voice-style-card ${audio.voiceStyle === st.id ? 'active' : ''}`;
    card.style.setProperty('--style-col', st.color);
    card.innerHTML = `
      <div class="vsc-head">
        <span>${st.label}</span>
        <span class="vsc-ico">${st.icon}</span>
      </div>
      <div class="vsc-marathi">${st.marathi}</div>
      <p class="vsc-desc">${st.desc}</p>
    `;
    card.addEventListener('click', () => {
      audio.unlock();
      audio.setVoiceStyle(st.id);
      syncAllUI();
      renderSoundboardModal();
      showActionPopup(`${st.icon} STYLE: ${st.label}`);
      // Instant signature preview so player immediately hears the unique DSP style!
      const previewId = st.id === 'dj_drop' ? '11_dj_aawaz' : st.id === 'pa_horn' ? '02_naad_ekach' : st.id === 'tv_studio' ? '04_mahasangram' : '01_shivaji_jay';
      audio.playRealDialogue(previewId, { priority: true, allowRepeat: true });
    });
    ui.voiceStylesGrid.appendChild(card);
  });

  // 2. Render Group Filter Tabs
  ui.dialogueGroupTabs.innerHTML = '';
  DIALOGUE_GROUPS.forEach((g) => {
    const tab = document.createElement('button');
    tab.className = `dlg-tab ${state.activeDlgGroup === g.id ? 'active' : ''}`;
    tab.textContent = `${g.icon} ${g.label}`;
    tab.addEventListener('click', () => {
      state.activeDlgGroup = g.id;
      renderSoundboardModal();
    });
    ui.dialogueGroupTabs.appendChild(tab);
  });

  // 3. Render 16 Interactive Live Marathi Dialogue Pads
  const list = state.activeDlgGroup === 'all'
    ? REAL_DIALOGUES
    : REAL_DIALOGUES.filter((d) => d.group === state.activeDlgGroup);

  ui.dialoguePadsGrid.innerHTML = '';
  list.forEach((dlg) => {
    const isPlaying = audio.activeClipId === dlg.id && audio.isRealDialoguePlaying();
    const pad = document.createElement('button');
    pad.className = `dlg-pad ${isPlaying ? 'playing' : ''}`;
    pad.dataset.clipId = dlg.id;
    pad.innerHTML = `
      <div class="dlg-pad-left">
        <span class="dlg-pad-ico">${dlg.icon}</span>
        <div class="dlg-pad-info">
          <strong>${dlg.title}</strong>
          <span class="dlg-pad-mr">${dlg.mr}</span>
          <span class="dlg-pad-meta">${dlg.speaker}</span>
        </div>
      </div>
      <span class="dlg-play-pill">${isPlaying ? '🔊' : '▶'}</span>
    `;
    pad.addEventListener('click', () => {
      audio.unlock();
      if (!audio.voicesEnabled) {
        audio.setVoicesEnabled(true);
        syncAllUI();
      }
      audio.playRealDialogue(dlg, { priority: true, allowRepeat: true });
      haptic(14);
    });
    ui.dialoguePadsGrid.appendChild(pad);
  });
}

const openSoundboardModal = () => {
  audio.unlock();
  closeAllModals();
  renderSoundboardModal();
  ui.soundboardModal.classList.remove('hidden');
};

const openProfileModal = () => {
  audio.unlock();
  closeAllModals();
  renderProfileModal();
  ui.profileModal.classList.remove('hidden');
};
const openInventoryModal = () => {
  audio.unlock();
  closeAllModals();
  renderInventoryModal();
  ui.inventoryModal.classList.remove('hidden');
};
const openMissionsModal = () => {
  audio.unlock();
  closeAllModals();
  renderMissionsModal();
  ui.missionsModal.classList.remove('hidden');
};
const openLevelsModal = () => {
  audio.unlock();
  closeAllModals();
  buildLevelsModal();
  ui.levelsModal.classList.remove('hidden');
};
const openMapsModal = () => {
  audio.unlock();
  closeAllModals();
  syncAllUI();
  ui.mapsModal.classList.remove('hidden');
};

// Lobby & Modal Buttons
ui.btnLobbyStart.addEventListener('click', () => startRace());
ui.lobbyBtnExplore.addEventListener('click', () => { audio.unlock(); enterExploreMode(); });
ui.lobbyBtnSeason.addEventListener('click', () => { audio.unlock(); cycleSeason(); });
ui.btnBackLobby.addEventListener('click', () => enterLobbyMode());
ui.btnFinishLobby.addEventListener('click', () => enterLobbyMode());

ui.btnOpenProfile.addEventListener('click', openProfileModal);
ui.btnCloseProfile.addEventListener('click', () => ui.profileModal.classList.add('hidden'));
ui.btnSaveProfile.addEventListener('click', () => {
  profile.updateIdentity({
    playerName: ui.inpPlayerName.value,
    teamName: ui.inpTeamName.value,
    district: ui.selDistrict.value,
    avatar: profile.avatar,
  });
  rebuildRacersPreservePos();
  syncAllUI();
  ui.profileModal.classList.add('hidden');
  showActionPopup('✅ PROFILE SAVED!');
});
ui.btnResetStats.addEventListener('click', () => {
  if (confirm('Reset career stats and records?')) {
    profile.resetStats();
    career.resetCareer();
    renderProfileModal();
    syncAllUI();
  }
});

ui.lobbyOpenInventory.addEventListener('click', () => { returnToFinishModal = false; openInventoryModal(); });
ui.btnOpenInvHud.addEventListener('click', () => { returnToFinishModal = false; openInventoryModal(); });
ui.btnFinishInv.addEventListener('click', () => {
  returnToFinishModal = true;
  ui.finishModal.classList.add('hidden');
  openInventoryModal();
});
ui.btnCloseInventory.addEventListener('click', () => {
  ui.inventoryModal.classList.add('hidden');
  if (returnToFinishModal && state.gamePhase === 'finished') {
    returnToFinishModal = false;
    ui.finishModal.classList.remove('hidden');
  } else {
    returnToFinishModal = false;
  }
});
ui.chkUnlockGear.addEventListener('change', (e) => {
  inventory.setUnlockAllGear(e.target.checked);
  renderInventoryModal();
  syncAllUI();
});

ui.lobbyOpenMissions.addEventListener('click', openMissionsModal);
ui.btnCloseMissions.addEventListener('click', () => ui.missionsModal.classList.add('hidden'));

ui.lobbyOpenLevels.addEventListener('click', openLevelsModal);
ui.cardPickLevel.addEventListener('click', openLevelsModal);
ui.btnOpenLevelsHud.addEventListener('click', openLevelsModal);
ui.btnCloseLevels.addEventListener('click', () => ui.levelsModal.classList.add('hidden'));

ui.lobbyOpenMaps.addEventListener('click', openMapsModal);
ui.cardPickMap.addEventListener('click', openMapsModal);
ui.btnCloseMaps.addEventListener('click', () => ui.mapsModal.classList.add('hidden'));

// Live Dialogues & Unique Voice Style Console Wiring
ui.lobbyBtnDialogues.addEventListener('click', openSoundboardModal);
ui.lobbyOpenDialogues.addEventListener('click', openSoundboardModal);
ui.btnDialoguesHud.addEventListener('click', openSoundboardModal);
ui.btnCloseSoundboard.addEventListener('click', () => ui.soundboardModal.classList.add('hidden'));

// Customizable Settings Modal Wiring (Desktop Lobby, HUD & Android Pause Menu!)
ui.lobbyBtnSettings.addEventListener('click', openSettingsModal);
ui.btnSettingsHud.addEventListener('click', openSettingsModal);
ui.btnPauseSettings.addEventListener('click', () => {
  ui.pauseModal.classList.add('hidden');
  openSettingsModal();
});
ui.btnCloseSettings.addEventListener('click', () => {
  listeningKeyTarget = null;
  ui.settingsModal.classList.add('hidden');
  if (state.isPaused && (state.gamePhase === 'racing' || state.gamePhase === 'countdown')) {
    ui.pauseModal.classList.remove('hidden');
  }
});
ui.btnResetSettings.addEventListener('click', () => {
  listeningKeyTarget = null;
  settings.resetDefaults();
  applyLiveSettings(true);
  syncKeyHints();
  renderSettingsModal();
  showActionPopup('↺ SETTINGS RESET TO DEFAULTS!');
});
ui.settingsTabs.querySelectorAll('.set-tab').forEach((btn) => {
  btn.addEventListener('click', () => {
    listeningKeyTarget = null;
    state.activeSettingsTab = btn.dataset.tab;
    renderSettingsModal();
  });
});

// End-of-Race Grand Gulal Celebration Instant SKIP Button!
ui.btnSkipCelebration.addEventListener('click', () => {
  audio.unlock();
  haptic(14);
  finishCelebrationAndShowPodium();
});
ui.chkRealOnly.addEventListener('change', (e) => {
  audio.setRealClipsOnly(e.target.checked);
  showActionPopup(e.target.checked ? '🎙️ RECORDED VOICES ONLY' : '🗣️ HYBRID REAL + TTS MODE');
});
ui.btnSbRandomHype.addEventListener('click', () => {
  audio.triggerHypeCall();
  haptic(16);
});

ui.lobbyToggleMode.addEventListener('click', () => {
  audio.unlock();
  setRaceMode(state.raceMode === 'bailgada' ? 'ghodabail' : 'bailgada');
});
ui.cardCycleDiff.addEventListener('click', () => {
  audio.unlock();
  const next = PRESET_ORDER[(PRESET_ORDER.indexOf(state.difficultyPreset) + 1) % PRESET_ORDER.length];
  setDifficultyPreset(next);
});

document.querySelectorAll('.preset-btn').forEach((btn) => {
  btn.addEventListener('click', () => setDifficultyPreset(btn.dataset.preset));
});

ui.chkUnlockAll.addEventListener('change', (e) => {
  career.setUnlockAll(e.target.checked);
  buildLevelsModal();
  syncAllUI();
});

ui.btnLvDown.addEventListener('click', () => {
  audio.unlock();
  if (state.level > 1) selectLevel(state.level - 1, true);
});
ui.btnLvUp.addEventListener('click', () => {
  audio.unlock();
  if (state.level < 100 && career.isUnlocked(state.level + 1)) selectLevel(state.level + 1, true);
  else openLevelsModal();
});

// HUD Nitro & Jump On-Screen Buttons
ui.btnHudNitro.addEventListener('click', (e) => { e.currentTarget.blur(); triggerPlayerNitro(); });
ui.btnHudJump.addEventListener('click', (e) => { e.currentTarget.blur(); triggerPlayerJump(); });

// Audio Toggles
const toggleBand = () => {
  audio.unlock();
  audio.setBandEnabled(!audio.bandEnabled);
  if (audio.bandEnabled) audio.playTutariFanfare(false);
  syncAllUI();
};
const toggleVoices = () => {
  audio.unlock();
  audio.setVoicesEnabled(!audio.voicesEnabled);
  if (audio.voicesEnabled) audio.triggerMarathiVoice('crowdCheer', true);
  syncAllUI();
};
const toggleMute = () => {
  audio.unlock();
  audio.setMuted(!audio.muted);
  syncAllUI();
};

ui.lobbyBtnBand.addEventListener('click', toggleBand);
ui.btnBandHud.addEventListener('click', toggleBand);
ui.lobbyBtnVoices.addEventListener('click', toggleVoices);
ui.btnVoiceHud.addEventListener('click', toggleVoices);
ui.lobbyBtnMute.addEventListener('click', toggleMute);
ui.btnAudio.addEventListener('click', toggleMute);

// In-Game Top Controls
ui.btnBailgada.addEventListener('click', () => { audio.unlock(); setRaceMode('bailgada'); });
ui.btnGhodabail.addEventListener('click', () => { audio.unlock(); setRaceMode('ghodabail'); });
ui.btnStartRace.addEventListener('click', () => startRace());
ui.btnCamera.addEventListener('click', () => cycleCameraMode());
ui.btnToggleDock.addEventListener('click', () => {
  ui.playgroundDock.classList.remove('hidden');
  document.body.classList.toggle('dock-collapsed');
});

ui.btnRaceAgain.addEventListener('click', () => startRace());
ui.btnNextLevel.addEventListener('click', () => {
  const nextLv = state.level < 100 ? state.level + 1 : 100;
  if (career.isUnlocked(nextLv)) {
    selectLevel(nextLv, true);
  }
});
ui.btnPrevGround.addEventListener('click', () => selectPlayground(state.playgroundIndex - 1));
ui.btnNextGroundBar.addEventListener('click', () => selectPlayground(state.playgroundIndex + 1));

// Fullscreen & Android Landscape Helper
function toggleFullscreen() {
  audio.unlock();
  const docEl = document.documentElement;
  if (!document.fullscreenElement) {
    if (docEl.requestFullscreen) {
      docEl.requestFullscreen().then(() => {
        if (screen.orientation && screen.orientation.lock) {
          screen.orientation.lock('landscape').catch(() => {});
        }
      }).catch(() => {});
    }
  } else if (document.exitFullscreen) {
    document.exitFullscreen().catch(() => {});
  }
}

ui.lobbyBtnFullscreen.addEventListener('click', toggleFullscreen);
ui.btnFullscreenHud.addEventListener('click', toggleFullscreen);

// Multi-Touch Android Hold Button Binder (supports simultaneous dual-thumb touch!)
function bindHoldTouch(el, onStateChange) {
  let activePointerId = null;
  const setActive = (active) => {
    el.classList.toggle('pressed', active);
    onStateChange(active);
  };
  el.addEventListener('pointerdown', (e) => {
    if (activePointerId !== null) return;
    e.preventDefault();
    audio.unlock();
    activePointerId = e.pointerId;
    if (el.setPointerCapture) {
      try { el.setPointerCapture(e.pointerId); } catch {}
    }
    haptic(10);
    setActive(true);
  });
  const release = (e) => {
    if (activePointerId !== null && e.pointerId !== activePointerId) return;
    e.preventDefault();
    activePointerId = null;
    setActive(false);
  };
  el.addEventListener('pointerup', release);
  el.addEventListener('pointercancel', release);
  el.addEventListener('lostpointercapture', (e) => {
    if (activePointerId !== null && e.pointerId !== activePointerId) return;
    activePointerId = null;
    setActive(false);
  });
}

// Smooth Slide-Capable Dual Steering Pad (tap ◀ / ▶ OR slide thumb smoothly left <-> right!)
let activeSteerPointerId = null;
function applySteerFromPointer(e) {
  const rect = ui.touchSteerPad.getBoundingClientRect();
  const rel = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1; // -1 (far left) .. +1 (far right)
  const dead = 0.08;
  let axis = 0;
  if (Math.abs(rel) > dead) {
    // Smooth snappy curve: full steer easily reachable on ◀ / ▶ buttons, micro-adjustments near center
    const norm = Math.min(1, (Math.abs(rel) - dead) / 0.42);
    axis = Math.sign(rel) * (0.45 + 0.55 * norm);
  }
  touchInput.steerAxis = THREE.MathUtils.clamp(axis, -1, 1);
  touchInput.left = false;
  touchInput.right = false;
  ui.touchLeft.classList.toggle('pressed', axis < -0.15);
  ui.touchRight.classList.toggle('pressed', axis > 0.15);
}

function clearSteerPad() {
  activeSteerPointerId = null;
  touchInput.steerAxis = 0;
  touchInput.left = false;
  touchInput.right = false;
  ui.touchLeft.classList.remove('pressed');
  ui.touchRight.classList.remove('pressed');
}

ui.touchSteerPad.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  audio.unlock();
  activeSteerPointerId = e.pointerId;
  if (ui.touchSteerPad.setPointerCapture) {
    try { ui.touchSteerPad.setPointerCapture(e.pointerId); } catch {}
  }
  haptic(8);
  applySteerFromPointer(e);
});

ui.touchSteerPad.addEventListener('pointermove', (e) => {
  if (activeSteerPointerId !== e.pointerId) return;
  e.preventDefault();
  applySteerFromPointer(e);
});

const releaseSteer = (e) => {
  if (activeSteerPointerId !== null && e.pointerId !== activeSteerPointerId) return;
  e.preventDefault();
  clearSteerPad();
};
ui.touchSteerPad.addEventListener('pointerup', releaseSteer);
ui.touchSteerPad.addEventListener('pointercancel', releaseSteer);
ui.touchSteerPad.addEventListener('lostpointercapture', clearSteerPad);

bindHoldTouch(ui.touchBrake, (on) => { touchInput.brake = on; });
bindHoldTouch(ui.touchHaak, (on) => { touchInput.haak = on; });

ui.touchAutoRun.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  audio.unlock();
  touchInput.autoRun = !touchInput.autoRun;
  ui.touchAutoRun.classList.toggle('active', touchInput.autoRun);
  ui.touchAutoRun.title = touchInput.autoRun ? 'Auto-Run: ON' : 'Auto-Run: OFF';
  showActionPopup(touchInput.autoRun ? '⚡ AUTO-RUN ON' : '⚡ AUTO-RUN OFF');
  haptic(12);
});

ui.touchJump.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  audio.unlock();
  ui.touchJump.classList.add('pressed');
  triggerPlayerJump();
  setTimeout(() => ui.touchJump.classList.remove('pressed'), 160);
});

ui.touchNitro.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  audio.unlock();
  triggerPlayerNitro();
});

function resetTouchInputs() {
  clearSteerPad();
  touchInput.brake = false;
  touchInput.haak = false;
  ui.touchBrake.classList.remove('pressed');
  ui.touchHaak.classList.remove('pressed');
}

function setPaused(paused) {
  if (state.gamePhase !== 'racing' && state.gamePhase !== 'countdown') return;
  if (paused) resetTouchInputs();
  else if (document.activeElement && !isTypingInInput() && typeof document.activeElement.blur === 'function') {
    document.activeElement.blur();
  }
  state.isPaused = paused;
  ui.pauseModal.classList.toggle('hidden', !paused);
  ui.btnPauseSound.textContent = audio.muted ? '🔇 Sound: OFF' : '🔊 Sound: ON';
  if (paused && state.levelConfig) {
    ui.pauseSub.textContent = `Level ${state.level} • ${state.levelConfig.playground.marathi}`;
  }
}

ui.btnMobilePause.addEventListener('click', () => setPaused(true));
ui.btnPauseResume.addEventListener('click', () => setPaused(false));
ui.btnPauseRestart.addEventListener('click', () => startRace());
ui.btnPauseCamera.addEventListener('click', () => {
  cycleCameraMode();
  showActionPopup(`🎥 CAMERA: ${CAMERA_LABELS[state.cameraMode].toUpperCase()}`);
});
ui.btnPauseStyle.addEventListener('click', () => {
  audio.unlock();
  const next = audio.cycleVoiceStyle();
  syncAllUI();
  showActionPopup(`${next.icon} STYLE: ${next.label}`);
  audio.playRealDialogue('11_dj_aawaz', { priority: true, allowRepeat: true });
});
ui.btnPauseHype.addEventListener('click', () => {
  audio.triggerHypeCall();
});
ui.btnPauseSound.addEventListener('click', () => {
  toggleMute();
  ui.btnPauseSound.textContent = audio.muted ? '🔇 Sound: OFF' : '🔊 Sound: ON';
});
ui.btnPauseLobby.addEventListener('click', () => enterLobbyMode());

// Native Android Hardware Back Button Handler (called from MainActivity.java!)
window.onAndroidBackPressed = () => {
  if (listeningKeyTarget) { listeningKeyTarget = null; renderSettingsModal(); return true; }
  const dialog = document.querySelector('dialog[open]');
  if (dialog) { dialog.close(); return true; }
  if (!ui.settingsModal.classList.contains('hidden')) { ui.btnCloseSettings.click(); return true; }
  if (!ui.inventoryModal.classList.contains('hidden')) { ui.btnCloseInventory.click(); return true; }
  if (previewMode !== null) { enterLobbyMode(); return true; }
  if (state.gamePhase === 'celebrating' || state.gamePhase === 'replay') {
    finishCelebrationAndShowPodium();
    return true;
  }
  const anyModal = [ui.profileModal, ui.inventoryModal, ui.missionsModal, ui.levelsModal, ui.mapsModal, ui.soundboardModal, ui.settingsModal]
    .some((m) => !m.classList.contains('hidden'));
  if (anyModal) {
    closeAllModals();
    return true;
  }
  if (state.isPaused) {
    setPaused(false);
    return true;
  }
  if (state.gamePhase === 'racing' || state.gamePhase === 'countdown') {
    setPaused(true);
    return true;
  }
  if (state.gamePhase === 'explore' || state.gamePhase === 'finished') {
    enterLobbyMode();
    return true;
  }
  return false; // Already in Lobby -> allow Android to exit app cleanly
};

window.addEventListener('resize', () => {
  const nowTouch = detectMobileTouch();
  if (nowTouch !== isTouchMode) {
    isTouchMode = nowTouch;
    settings.isMobile = isTouchMode;
    document.body.classList.toggle('is-touch', isTouchMode);
    if (state.gamePhase === 'racing' || state.gamePhase === 'countdown') {
      ui.touchControls.classList.toggle('hidden', !isTouchMode);
      ui.btnMobilePause.classList.toggle('hidden', !isTouchMode);
    }
  }
  touchLayout.apply();
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  syncResolution();
});

function unlockAudioWithWelcome() {
  audio.unlock();
  if (!state.welcomePlayed && state.gamePhase === 'lobby' && audio.voicesEnabled && !audio.muted) {
    state.welcomePlayed = true;
    // Play authentic welcome slogan once when user enters the Sharyat Lobby!
    setTimeout(() => {
      if (state.gamePhase === 'lobby' && !audio.isRealDialoguePlaying()) {
        audio.playRealDialogue('02_naad_ekach', { priority: false });
      }
    }, 350);
  }
}

window.addEventListener('pointerdown', unlockAudioWithWelcome, { once: true });
window.addEventListener('touchstart', unlockAudioWithWelcome, { once: true, passive: true });

// Skip Service Worker inside native Capacitor Android WebView (assets are already bundled locally
// and a stale cache-first SW can break APK upgrades). Keep SW enabled for Web / PWA builds.
const isNativeCapacitor = Boolean(window.Capacitor?.isNativePlatform?.());
if ('serviceWorker' in navigator) {
  if (isNativeCapacitor) {
    navigator.serviceWorker.getRegistrations()
      .then((regs) => regs.forEach((reg) => reg.unregister()))
      .catch(() => {});
  } else if (
    location.hostname !== 'game.mahasharyat.local' &&
    (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')
  ) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }
}

// ---------------------------------------------------------------------------
// Main Animation Loop
// ---------------------------------------------------------------------------

const clock = new THREE.Clock();
let fpsFrames = 0;
let fpsAccum = 0;
let hudElapsed = 1;
let lastPausedRender = -Infinity;

function handleAppBackground() {
  clock.getDelta();
  fpsFrames = 0;
  fpsAccum = 0;
  keys.clear();
  resetTouchInputs();
  audio.suspend();
  if (!state.isPaused && ['racing', 'countdown'].includes(state.gamePhase)) setPaused(true);
}

function handleAppForeground() {
  clock.getDelta();
  fpsFrames = 0;
  fpsAccum = 0;
  if (!document.hidden) audio.resume();
}

window.onAndroidPause = handleAppBackground;
window.onAndroidResume = handleAppForeground;

document.addEventListener('visibilitychange', () => {
  if (document.hidden) handleAppBackground();
  else handleAppForeground();
});

window.addEventListener('blur', () => {
  keys.clear();
  resetTouchInputs();
  if (!isTouchMode && settings.get('pauseOnBlur')) {
    audio.suspend();
    if (!state.isPaused && ['racing', 'countdown'].includes(state.gamePhase)) setPaused(true);
  }
});

window.addEventListener('focus', () => {
  if (!document.hidden && !isTouchMode) audio.resume();
});

document.addEventListener('fullscreenchange', () => {
  if (!ui.settingsModal.classList.contains('hidden') && state.activeSettingsTab === 'gameplay') {
    renderSettingsModal();
  }
});

function animate() {
  requestAnimationFrame(animate);
  if (contextLost) return;

  const wallTime = clock.getDelta();
  const dt = Math.min(wallTime, 0.1);
  const elapsed = clock.elapsedTime;

  if (!state.isPaused && !document.hidden && state.gamePhase === 'racing') resolution.sample(renderer, wallTime);
  if (settings.get('showFps')) {
    fpsFrames++;
    fpsAccum += wallTime;
    if (fpsAccum >= 0.45) {
      ui.fpsBadge.textContent = `${Math.round(fpsFrames / fpsAccum)} FPS · ${renderer.domElement.width} × ${renderer.domElement.height}`;
      fpsFrames = 0;
      fpsAccum = 0;
    }
  }

  if (state.isPaused) {
    if (elapsed - lastPausedRender > 0.33) {
      renderer.render(scene, camera);
      lastPausedRender = elapsed;
    }
    return;
  }

  if (state.activePlayground) {
    const { track, config, obstacles } = state.activePlayground;
    const progress = state.player ? THREE.MathUtils.clamp(state.player.distance / track.raceLength, 0, 1) : 0;

    audio.update(dt, {
      phase: state.gamePhase === 'replay' ? 'celebrating' : state.gamePhase,
      speed: state.player ? state.player.speed : 0,
      progress,
      isWet: config.surface.wet,
      boosting: state.player ? state.player.boosting : false,
      nitroActive: state.player ? state.player.nitroActive : false,
      airborne: state.player ? state.player.isAirborne : false,
    });

    const focus = state.player ? state.player.root.position : camera.position;
    if (state.gamePhase === 'replay') {
      const angle = finishReplay.index;
      const held = finishReplay.atLine;
      const done = finishReplay.update(dt, state.racers, track, camera);
      if (angle !== finishReplay.index) {
        ui.celebSub.textContent = `0${finishReplay.index + 1} / 03 · ${finishReplay.angle}`;
      }
      if (held) {
        if (done) beginGulal();
        return; // Keep the exact frame on screen without redrawing it.
      }
      if (finishReplay.atLine) {
        ui.celebTitle.textContent = 'PHOTO FINISH';
        ui.celebSub.textContent = `#${state.pendingFinishData.playerRank} · ${state.player.finishTime.toFixed(3)} s`;
        ui.celebTimerTxt.textContent = 'Finish';
      }
      const slow = dt / 3;
      state.activePlayground.update(elapsed - finishReplay.elapsed * 2/3, slow, audio.beatPulse, focus, camera.position);
      particles.update(slow, focus);
      renderer.render(scene, camera);
      return;
    }
    const beatForWorld = state.gamePhase === 'celebrating' ? Math.max(0.85, audio.beatPulse) : audio.beatPulse;
    state.activePlayground.update(elapsed, dt, beatForWorld, focus, camera.position);

    if (state.gamePhase === 'countdown') {
      state.countdownLeft -= dt;
      const ceilSec = Math.ceil(state.countdownLeft);
      if (ceilSec !== state.lastCountdownInt) {
        state.lastCountdownInt = ceilSec;
        const marathiDigits = { 3: '३', 2: '२', 1: '१' };
        if (ceilSec >= 1 && ceilSec <= 3) {
          ui.countdownText.textContent = marathiDigits[ceilSec];
          ui.countdownSub.textContent =
            ceilSec === 3
              ? `LEVEL ${state.level} • ${state.levelConfig.season.label.toUpperCase()}`
              : ceilSec === 2
              ? (isTouchMode
                  ? 'WATCH FOR HOLES & STONES (🦘 J = JUMP)'
                  : `WATCH FOR HOLES & STONES (${formatActionKeys(getBindings(), 'jump', '/').toUpperCase()} = JUMP)`)
              : 'READY FOR BHIRRR LAUNCH!';
          ui.countdownText.style.animation = 'none';
          void ui.countdownText.offsetWidth;
          ui.countdownText.style.animation = 'countdownPulse 0.5s ease';
          audio.playCountdownBeat(ceilSec);
        } else if (ceilSec <= 0) {
          state.gamePhase = 'racing';
          document.getElementById('countdown-prizes').hidden = true;
          ui.countdownText.textContent = 'भिर्र्र! पळा!';
          const b = getBindings();
          ui.countdownSub.textContent = isTouchMode
            ? '◀ ▶ STEER • 🦘 J JUMP • 🔥 N NITRO • 🐎 B BOOST!'
            : `${formatActionKeys(b, 'throttle', '/').toUpperCase()} RUN • ${formatActionKeys(b, 'boost', '/').toUpperCase()} BOOST • ${formatActionKeys(b, 'nitro', '/').toUpperCase()} NITRO • ${formatActionKeys(b, 'jump', '/').toUpperCase()} JUMP!`;
          audio.playCountdownBeat('go');
          clearCountdownHideTimer();
          countdownHideTimer = setTimeout(() => {
            countdownHideTimer = null;
            if (state.gamePhase === 'racing') ui.countdownBanner.classList.add('hidden');
          }, 1200);
        }
      }
    }

    // Bound the distance travelled between collision checks even on a slow GPU.
    const steps = state.gamePhase === 'racing' ? Math.max(1, Math.ceil(dt * 60)) : 1;
    const step = dt / steps;
    const input = getPlayerInput();
    for (let i = 0; i < steps; i++) {
      if (state.gamePhase === 'racing') state.raceTime += step;
      for (const racer of state.racers) {
        racer.update(step, track, config.surface, input, state.gamePhase, state.raceTime,
          state.racers, particles, state.levelConfig, obstacles,
          racer.isPlayer ? handlePlayerRacerEvent : null);
      }
      if (state.gamePhase === 'racing' && state.player.distance >= track.raceLength - 125 && settings.get('finishReplay')) {
        finishReplay.record(state.racers, state.raceTime);
      }
      if (state.gamePhase === 'racing' && state.player.finished) break;
    }

    if (state.gamePhase === 'racing' && state.player && state.player.finished) {
      startGulalCelebration(false);
      if (state.gamePhase === 'replay') {
        renderer.render(scene, camera);
        return;
      }
    }

    // Continuous Grand Gulal Powder Showers over ALL racers & cheering crowd during Celebration!
    if (state.gamePhase === 'celebrating') {
      state.celebrationTimeLeft -= dt;
      state.celebrationElapsed += dt;
      state.gulalBurstTimer -= dt;
      ui.celebTimerTxt.textContent = `${Math.max(1, Math.ceil(state.celebrationTimeLeft))}s`;

      if (state.gulalBurstTimer <= 0) {
        state.gulalBurstTimer = 0.42;
        particles.spawnGrandGulalShower(focus, state.racers);
      }
      if (state.celebrationTimeLeft <= 0) {
        finishCelebrationAndShowPodium();
      }
    }

    particles.update(dt, focus);

    updateCamera(dt, elapsed);
    hudElapsed += dt;
    if (hudElapsed >= 0.08 && (state.gamePhase === 'racing' || state.gamePhase === 'countdown')) {
      updateHUD();
      hudElapsed = 0;
    }
  }

  // Real-time 5-band FFT Audio Spectrum Visualizer Bars inside Live Broadcast Chyron!
  if (voiceEqSpans.length && !ui.voiceToast.classList.contains('hidden')) {
    const spec = audio.getVoiceSpectrum();
    const fallbackActive = !audio.isRealDialoguePlaying();
    for (let i = 0; i < voiceEqSpans.length; i++) {
      const level = fallbackActive
        ? 0.25 + 0.55 * Math.abs(Math.sin(elapsed * 11 + i * 1.3))
        : spec[i];
      voiceEqSpans[i].style.height = `${Math.max(3, Math.round(3 + level * 11))}px`;
    }
  }

  renderer.render(scene, camera);
}

// ---------------------------------------------------------------------------
// Boot Application
// ---------------------------------------------------------------------------

async function init() {
  buildPlaygroundUI();

  try {
    await assets.loadAll((progress, key) => {
      ui.loadingBar.style.width = `${Math.round(progress * 100)}%`;
      ui.loadingStatus.textContent = `Loading Sharyat Arena (${Math.round(progress * 100)}%)`;
    });

    ui.loadingStatus.textContent = 'Loading Sharyat Inventory, Missions, Seasons & 100 Levels...';

    const params = new URLSearchParams(window.location.search);
    const reqLv = parseInt(params.get('lv') || '1', 10);
    if (Number.isFinite(reqLv) && reqLv >= 1 && reqLv <= 100) state.level = reqLv;

    const reqSeason = params.get('season');
    if (reqSeason && (reqSeason === 'auto' || SEASONS[reqSeason])) state.seasonOverride = reqSeason;

    state.levelConfig = getLevelConfig(state.level, state.difficultyPreset, state.seasonOverride);
    state.playgroundIndex = state.levelConfig.playgroundIndex;
    state.raceMode = state.levelConfig.recommendedMode;

    const reqPg = parseInt(params.get('pg') || '', 10);
    if (Number.isFinite(reqPg) && reqPg >= 1 && reqPg <= PLAYGROUNDS.length) state.playgroundIndex = reqPg - 1;

    const reqMode = params.get('mode');
    if (reqMode === 'ghodabail' || reqMode === 'bailgada') state.raceMode = reqMode;
    audio.setRaceMode(state.raceMode);

    applyLiveSettings(false);
    rebuildPlaygroundWorld();

    const reqView = params.get('view');
    if (reqView === 'explore') enterExploreMode();
    else if (reqView === 'race') startRace();
    else if (reqView === 'celebrate') {
      startRace();
      // Place all carts right past Finish Kaman for instant Grand Gulal Celebration preview!
      const tr = state.activePlayground.track;
      state.racers.forEach((r, idx) => {
        r.distance = tr.raceLength + 3 - idx * 3.5;
        r.finished = true;
        r.finishTime = 26.4 + idx * 0.48;
        r.syncTransformToTrack(tr);
      });
      startGulalCelebration(true);
    } else enterLobbyMode();

    const reqOpen = params.get('open');
    if (reqOpen === 'inventory') openInventoryModal();
    else if (reqOpen === 'profile') openProfileModal();
    else if (reqOpen === 'missions') openMissionsModal();
    else if (reqOpen === 'soundboard') openSoundboardModal();
    else if (reqOpen === 'settings') openSettingsModal();

    ui.loadingOverlay.classList.add('fade-out');
    setTimeout(() => ui.loadingOverlay.classList.add('hidden'), 500);

    animate();
  } catch (err) {
    console.error('Failed to initialize Sharyat 3D:', err);
    ui.loadingStatus.textContent = `Error loading 3D assets: ${err.message}`;
  }
}

init();
