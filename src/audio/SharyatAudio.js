import { REAL_DIALOGUES, REAL_DIALOGUE_MAP, VOICE_STYLES, VOICE_STYLE_MAP } from './RealDialogues.js';

// The dialogue files are cleaned and level-matched offline. Playback uses
// gentle EQ, smooth fades and a separate level for ambient crowd effects.
const MARATHI_SHOUTS = {
  preStart: [
    { mr: 'गाडे फडावर लागलेत! झेंडा तयार आहे... सगळ्यांनी लक्ष द्या!', speech: 'Gaade fadavar laglet! Zenda tayar aahe! Lakshya dya!', speaker: '🚩 झेंडा पंच (Starter)', pitch: 0.96, rate: 1.08 },
    { mr: 'बकासूर-मथुर सारखा थरार! जोडी घाटात उतरलीये!', speech: 'Bakasur Mathur sarkha tharar! Jodi ghatat utarliye!', speaker: '🎤 समालोचक (Commentator)', pitch: 1.05, rate: 1.12 },
    { mr: 'श्रीनाथ केसरी, हिंद केसरीचा नाद! सज्ज व्हा रे!', speech: 'Shrinath Kesari, Hind Kesari cha naad! Sajja wha re!', speaker: '🎤 समालोचक (Commentator)', pitch: 1.04, rate: 1.10 },
  ],
  start: [
    { mr: 'भिर्र्रऽऽऽ! सुटलंय वादळ! घाटात उडालीये धूळ!', speech: 'Bhirrrr! Sutlay wadal! Ghatat udaliye dhool!', speaker: '🎤 समालोचक (Commentator)', pitch: 1.14, rate: 1.20 },
    { mr: 'पळा रे पळा! आला रे आला बळीराजाचा लाडका राजा घाटात आला!', speech: 'Pala re pala! Aala re aala balirajacha ladka raja ghatat aala!', speaker: '🎤 समालोचक (Commentator)', pitch: 1.12, rate: 1.18 },
    { mr: 'भिर्र्रऽऽऽ! सुटले गाडे सुसाट! नाद एकच बैलगाडा शर्यत!', speech: 'Bhirrrr! Sutle gaade susaat! Naad ekach bailgada sharyat!', speaker: '🚩 झेंडा पंच (Starter)', pitch: 1.10, rate: 1.18 },
    { mr: 'सुटली जोडी वाऱ्यासारखी! घाटात आता खरा थरार सुरू!', speech: 'Sutli jodi waryasarkhi! Ghatat aata khara tharar suru!', speaker: '🎤 समालोचक (Commentator)', pitch: 1.12, rate: 1.16 },
  ],
  boostBailgada: [
    { mr: 'अरे भिर्र्र! ओढ राजा ओढ! ताकदीची लाईन लाव!', speech: 'Are bhirrr! Odh raja odh! Takadichi line laav!', speaker: '🤠 गाडीवान (Jockey)', pitch: 1.24, rate: 1.22 },
    { mr: 'हाक! शाब्बास खिल्लार! घाटाचा राजा तूच हाय!', speech: 'Haak! Shabbas Khillar! Ghatacha raja tooch haay!', speaker: '🤠 गाडीवान (Jockey)', pitch: 1.20, rate: 1.20 },
    { mr: 'चल पठ्या चल! मागे बघू नकोस, उडव धूळ!', speech: 'Chal pathya chal! Mage baghu nakos, udav dhool!', speaker: '🤠 गाडीवान (Jockey)', pitch: 1.26, rate: 1.22 },
    { mr: 'अरे हुर्रर्र! वाघासारखा सुटलाय आपला बैल!', speech: 'Are hurrrr! Waghasarkha sutlay aapla bail!', speaker: '🤠 गाडीवान (Jockey)', pitch: 1.22, rate: 1.20 },
  ],
  boostGhodabail: [
    { mr: 'हाक! सुटला घोडा वाऱ्यासारखा! ओढ रे जोडी!', speech: 'Haak! Sutla ghoda waryasarkha! Odh re jodi!', speaker: '🤠 गाडीवान (Jockey)', pitch: 1.24, rate: 1.22 },
    { mr: 'भिर्र्र! घोडा-बैल जोडी एक नंबर! नजर हटेना!', speech: 'Bhirrr! Ghoda bail jodi ek number! Nazar hatena!', speaker: '🤠 गाडीवान (Jockey)', pitch: 1.20, rate: 1.20 },
    { mr: 'चल राजा चल! वाऱ्याची भेटेना असा वेग लाव!', speech: 'Chal raja chal! Waryachi bhetena asa veg laav!', speaker: '🤠 गाडीवान (Jockey)', pitch: 1.22, rate: 1.22 },
  ],
  nitro: [
    { mr: 'बाप रे बाप! झंझावात नायट्रो सुरू! आगीचं वादळ सुटलंय!', speech: 'Baap re baap! Zanzawat nitro suru! Aagicha wadal sutlay!', speaker: '🔥 समालोचक (NITRO!)', pitch: 1.18, rate: 1.24 },
    { mr: 'तुफानी वेग! नजर हटेना आणि वाऱ्याची भेटेना!', speech: 'Tufani veg! Nazar hatena aani waryachi bhetena!', speaker: '🔥 समालोचक (NITRO!)', pitch: 1.16, rate: 1.22 },
    { mr: 'अरे देवा! काय पळतोय गाडा! घाटात धुराळा उडवला!', speech: 'Are deva! Kay paltoy gada! Ghatat dhurala udavla!', speaker: '👥 प्रेक्षक (Crowd)', pitch: 1.28, rate: 1.20 },
    { mr: 'नाद करायचा पण बैलगाडावाल्याचा कुणीच नाय करायचा!', speech: 'Naad karaycha pan bailgadawalyacha kunich nay karaycha!', speaker: '🔥 समालोचक (NITRO!)', pitch: 1.14, rate: 1.18 },
  ],
  jump: [
    { mr: 'अरे वा! काय जबरदस्त उडी मारली! हवेतून उडाला गाडा!', speech: 'Are wah! Kay jabardast udi marli! Havetun udala gada!', speaker: '🦘 समालोचक (JUMP!)', pitch: 1.22, rate: 1.22 },
    { mr: 'शाब्बास! वाघासारखी झेप घेतली रे भावा!', speech: 'Shabbas! Waghasarkhi zep ghetli re bhava!', speaker: '👥 प्रेक्षक (Crowd)', pitch: 1.26, rate: 1.20 },
    { mr: 'लई भारी उडी! प्रेक्षक थक्क झाले रे!', speech: 'Lai bhari udi! Prekshak thakka zale re!', speaker: '👥 प्रेक्षक (Crowd)', pitch: 1.24, rate: 1.18 },
  ],
  hurdleBonus: [
    { mr: 'अप्रतिम! अडथळा पार केला — नायट्रो चार्ज झाला!', speech: 'Apratim! Adthala paar kela! Nitro charge zala!', speaker: '⚡ समालोचक (BONUS!)', pitch: 1.18, rate: 1.22 },
    { mr: 'एक नंबर उडी! थेट अडथळ्यावरून भरारी मारली!', speech: 'Ek number udi! Thet adthalyavarun bharari marli!', speaker: '👥 प्रेक्षक (Crowd)', pitch: 1.25, rate: 1.20 },
  ],
  obstacleHit: [
    { mr: 'सांभाळ रे गाडीवान! खड्डा आला — उडी मार!', speech: 'Sambhal re gadiwan! Khadda aala! Udi maar!', speaker: '⚠️ समालोचक (Warning)', pitch: 0.98, rate: 1.16 },
    { mr: 'अरेरे! अडथळ्याला धडक बसली! पुन्हा वेग धर!', speech: 'Arere! Adthalyala dhadak basli! Punha veg dhar!', speaker: '👥 प्रेक्षक (Crowd)', pitch: 1.02, rate: 1.14 },
  ],
  crowdCheer: [
    { mr: 'होऽऽऽ! नाद एकच — फक्त बैलगाडा शर्यत!', speech: 'Hooo! Naad ekach, fakta bailgada sharyat!', speaker: '👥 प्रेक्षक (Crowd)', pitch: 1.25, rate: 1.15 },
    { mr: 'एक नंबर! लई भारी पळतोय रे! टाळ्या वाजवा!', speech: 'Ek number! Lai bhari paltoy re! Talya wajwa!', speaker: '👥 प्रेक्षक (Crowd)', pitch: 1.30, rate: 1.16 },
    { mr: 'ज्याचं खोरं मजबूत, त्याचाच घाटावर दबदबा!', speech: 'Jyacha khora majboot, tyachach ghatavar dabdaba!', speaker: '👥 प्रेक्षक (Crowd)', pitch: 0.94, rate: 1.12 },
    { mr: 'पुणे-सातारा-सांगली-कोल्हापूर सारखा थरार हाय आज!', speech: 'Pune Satara Sangli Kolhapur sarkha tharar haay aaj!', speaker: '🎤 समालोचक (Commentator)', pitch: 1.06, rate: 1.14 },
    { mr: 'धावत्या खुरांचा आवाज आणि काळजात धडकी भरवणारी टक्कर!', speech: 'Dhavatya khurancha aawaz aani kaljat dhadki bharavnari takkar!', speaker: '🎤 समालोचक (Commentator)', pitch: 1.02, rate: 1.14 },
    { mr: 'घाटाचा राजा कोण? तर आपलाच गाडा!', speech: 'Ghatacha raja kon? Tar aapalach gada!', speaker: '👥 प्रेक्षक (Crowd)', pitch: 1.22, rate: 1.16 },
  ],
  leadTaken: [
    { mr: 'शाब्बास! काटा-काटीच्या टक्करीत आपला गाडा पुढे निघाला!', speech: 'Shabbas! Kata katichya takkarit aapla gada pudhe nighala!', speaker: '🎤 समालोचक (LEAD!)', pitch: 1.14, rate: 1.20 },
    { mr: 'अप्रतिम ओव्हरटेक! आता घाटावर एक नंबर आपलाच!', speech: 'Apratim overtake! Aata ghatavar ek number aapalach!', speaker: '🎤 समालोचक (LEAD!)', pitch: 1.12, rate: 1.18 },
  ],
  finalSprint: [
    { mr: 'शेवटचा टप्पा! कमान समोर दिसतेय! जीवाचं रान कर!', speech: 'Shevatcha tappa! Kaman samor distey! Jivacha raan kar!', speaker: '🎤 समालोचक (FINAL!)', pitch: 1.16, rate: 1.22 },
    { mr: 'अंतिम १०० मीटर! गुलाल उधळायची वेळ आलीये! जोर लाव!', speech: 'Antim shambhar meter! Gulal udhalaychi vel aaliye! Zor laav!', speaker: '🎤 समालोचक (FINAL!)', pitch: 1.18, rate: 1.22 },
  ],
  victory: [
    { mr: 'गुलाल उधळा रे उधळा! घाटात फक्त आमच्याच नावाचा गुलाल!', speech: 'Gulal udhala re udhala! Ghatat fakta aamchyach nawacha gulal!', speaker: '🏆 समालोचक (गुलाल!)', pitch: 1.16, rate: 1.16 },
    { mr: 'विजय! हिंद केसरीचा मान पटकावला! ढोल-ताशा-हलगी वाजवा!', speech: 'Vijay! Hind Kesari cha maan patkavla! Dhol tasha halgi wajwa!', speaker: '🏆 समालोचक (CHAMPION!)', pitch: 1.14, rate: 1.16 },
    { mr: 'अंगावर घाम आणि विजयाचा गुलाल — चॅम्पियन झाला आपला गाडा!', speech: 'Angavar ghaam aani vijayacha gulal, champion zala aapla gada!', speaker: '🏆 समालोचक (गुलाल!)', pitch: 1.12, rate: 1.14 },
  ],
  finishOther: [
    { mr: 'छान टक्कर दिली! पुढच्या फेरीत गुलाल नक्की आपलाच!', speech: 'Chhan takkar dili! Pudhchya ferit gulal nakki aapalach!', speaker: '🎤 समालोचक (Commentator)', pitch: 1.02, rate: 1.10 },
    { mr: 'हार मानू नकोस! नायट्रो आणि उडी योग्य वेळी वापर — जिंकशील!', speech: 'Haar manu nakos! Nitro aani udi yogya veli wapar, jinkshil!', speaker: '🎤 समालोचक (Commentator)', pitch: 1.04, rate: 1.12 },
  ],
  entryArrival: [
    { mr: 'पिकअप टेम्पो आखाड्यात दाखल! महाराष्ट्राच्या मातीतला अस्सल राजा येत आहे!', speech: 'Pickup tempo aakhadyat daakhal! Aamcha raja yet aahe!', speaker: '🛻 प्रवेश उदघोषक (Entry!)', pitch: 1.08, rate: 1.12 },
    { mr: 'टाळ्यांचा कडकडाट होऊ द्या मंडळी! ढोल-ताशांच्या गजरात शानदार एन्ट्री!', speech: 'Talyaancha kadkadat hou dya mandali! Shandar entry!', speaker: '🥁 मिरवणूक (Royal Entry)', pitch: 1.12, rate: 1.14 },
  ],
  entryUnload: [
    { mr: 'रॅम्प उघडतोय! पहा ती चाल, काय तो रुबाब — मैदान गाजवायला उतरलेत!', speech: 'Ramp ughadtoy! Paha ti chaal, kay to rubab!', speaker: '🎤 समालोचक (Unloading)', pitch: 1.10, rate: 1.14 },
    { mr: 'नजर लागू नये म्हणून काजळ आणि गोंड्यांची सजावट! काय देखणी जोडी!', speech: 'Kay dekhni jodi! Maidan gaajvayala utarlet!', speaker: '👥 प्रेक्षक (Crowd)', pitch: 1.16, rate: 1.14 },
  ],
  entryReady: [
    { mr: 'अरे जरा फाट्याचा ताण बघून बांध रे! जोडी जुंपली आहे — आता सज्ज!', speech: 'Faatyacha taan baghun baandh re! Jodi jumpli aahe, sajja!', speaker: '🚩 झेंडा पंच (Phata)', pitch: 1.04, rate: 1.12 },
    { mr: 'नाद करायचा नाय! फटा सज्ज — आता सुरू होणार थरार!', speech: 'Naad karaycha nay! Phata sajja, aata suru honar tharar!', speaker: '🚩 झेंडा पंच (Phata)', pitch: 1.08, rate: 1.15 },
  ],
  farmFeed: [
    { mr: 'शाब्बास माझ्या राजांनो! पोटभर हरभरा आणि हिरवा चारा खा!', speech: 'Shabbas mazya rajanno! Potbhar hirva chara kha!', speaker: '👨‍🌾 शेतकरी (Farm)', pitch: 1.02, rate: 1.08 },
  ],
  farmWater: [
    { mr: 'थंडगार विहिरीचं पाणी पी रे सोन्या! शर्यतीसाठी तयार हो!', speech: 'Thandgar paani pi re sonya! Sharyatisathi tayar ho!', speaker: '👨‍🌾 शेतकरी (Farm)', pitch: 1.04, rate: 1.08 },
  ],
  farmPlay: [
    { mr: 'अरे वा! काय मस्ती आलीये माझ्या पठ्यांना! लई भारी!', speech: 'Are wah! Kay masti aaliye mazya pathyanna!', speaker: '👨‍🌾 शेतकरी (Farm)', pitch: 1.10, rate: 1.12 },
  ],
};

// Authentic 16-step Maharashtra Sharyat Halgi + Dhol + Sambal + Tasha + Zanj + Banjo Pattern!
const PATTERN_DHOL_BASS = [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0];
const PATTERN_DHOL_SLAP = [0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 1];
const PATTERN_HALGI     = [1, 0, 1, 1, 1, 0, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1];
const PATTERN_SAMBAL    = [0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1, 1, 0];
const PATTERN_TASHA     = [0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 0, 1, 1, 1, 1];
const PATTERN_ZANJ      = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0];
// Iconic upbeat Marathi Sharyat Folk Banjo melody (pentatonic Bhupali / Jatra riff in C!)
const BANJO_RIFF_HZ     = [523.3, 0, 659.3, 587.3, 659.3, 0, 784.0, 659.3, 587.3, 0, 659.3, 523.3, 440.0, 523.3, 587.3, 0];

export class SharyatAudio {
  constructor() {
    this.ctx = null;
    this.compressor = null;
    this.masterGain = null;
    this.duckGain = null;
    this.bandGain = null;
    this.crowdGain = null;
    this.sfxGain = null;

    this.muted = false;
    this.bandEnabled = true;
    this.voicesEnabled = true;
    this.volumes = {
      master: 0.90,
      band: 0.75,
      voice: 1.00,
      sfx: 0.85,
      crowd: 0.20,
    };

    this.bandStep = 0;
    this.barCount = 0;
    this.nextNoteTime = 0;
    this.beatPulse = 0;
    this.nextHoofTime = 0;
    this.crowdShoutTimer = 4.4;

    this.noiseBuffer = null;
    this.lastCheerTime = -Infinity;
    this.ttsUntil = 0;

    this.selectedVoice = null;
    this.lastSpeechTime = 0;
    this.onVoiceShout = null;

    // Authentic Extracted Live Marathi Dialogue Engine + 4 Broadcast DSP Styles
    this.voiceStyle = this._loadPref('sharyat_voice_style', 'tv_studio');
    if (!VOICE_STYLE_MAP[this.voiceStyle]) this.voiceStyle = 'tv_studio';
    this.realClipsOnly = this._loadPref('sharyat_real_only', 'true') !== 'false';
    this.currentRaceMode = 'bailgada';

    this.voiceMasterGain = null;
    this.voiceAnalyser = null;
    this.voiceFreqData = null;
    this.styleInputs = {};

    // Capacitor registers the local player before the game loads. Browsers
    // and Windows keep the Web Audio pipeline.
    this.androidPlayer = globalThis.Capacitor?.Plugins?.Commentary;
    this.nativeClip = false;
    this.decodedBuffers = new Map();    // id -> AudioBuffer
    this.decodingPromises = new Map();  // id -> Promise<AudioBuffer | null>
    this.activeClipSource = null;
    this.activeClipGain = null;
    this.activeClipId = null;
    this.activeClipEndTime = 0;
    this.lastClipByCategory = {};
    this.raceLines = null;
    this.speechRequest = 0;
    this.loadingSpeech = false;
    this.duckReleaseTimer = null;

    this._initSpeechVoices();
  }

  _loadPref(key, fallback) {
    try {
      const v = localStorage.getItem(key);
      return v !== null ? v : fallback;
    } catch {
      return fallback;
    }
  }

  _savePref(key, value) {
    try {
      localStorage.setItem(key, String(value));
    } catch {
      // Ignore storage quota / private mode restrictions
    }
  }

  resetCommentary(inRace = false) {
    this.raceLines = inRace ? new Set() : null;
    this.speechRequest++;
    this.loadingSpeech = false;
    this.lastSpeechTime = -Infinity;
    this.crowdShoutTimer = 4.4;
    this.stopActiveDialogue();
    this._stopSpeech();
    this._duckBackground(false);
    this.stopFinishDrums();
  }

  _stopSpeech() {
    this.ttsUntil = 0;
    clearTimeout(this.ttsReleaseTimer);
    if (typeof window === 'undefined') return;
    try { window.AndroidTTS?.stop?.(); } catch {}
    window.speechSynthesis?.cancel();
  }

  _lineKey(line) {
    return line.mr.normalize().replace(/[\p{P}\p{S}\s]/gu, '');
  }

  _unused(line) {
    return !this.raceLines?.has(this._lineKey(line));
  }

  // Only a bundled, supplied recording can enable this optional channel.
  async prepareFinishDrums(url) {
    if (!url || !this.ctx || this.finishBuffer || this.loadingDrums) return;
    this.loadingDrums = true;
    try {
      const response = await fetch(url);
      if (response.ok) this.finishBuffer = await this.ctx.decodeAudioData(await response.arrayBuffer());
    } catch {
      // A missing or undecodable file leaves the regular band in place.
    } finally {
      this.loadingDrums = false;
    }
  }

  startFinishDrums() {
    if (!this.finishBuffer || !this.ctx || !this.bandEnabled || this.muted) return;
    this.stopFinishDrums();
    const source = this.ctx.createBufferSource();
    source.buffer = this.finishBuffer;
    source.connect(this.bandGain);
    this.finishSource = source;
    source.onended = () => {
      if (source === this.finishSource) this.finishSource = null;
      source.disconnect();
    };
    source.start();
  }

  stopFinishDrums() {
    if (this.finishSource) {
      try { this.finishSource.stop(); } catch {}
      try { this.finishSource.disconnect(); } catch {}
      this.finishSource = null;
    }
  }

  suspend() {
    this.speechRequest++;
    this.loadingSpeech = false;
    this.stopActiveDialogue(0.02);
    this._stopSpeech();
    this.stopFinishDrums();
    this._duckBackground(false);
    if (this.ctx && this.ctx.state === 'running' && typeof this.ctx.suspend === 'function') {
      this.ctx.suspend().catch(() => {});
    }
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended' && !this.ctx.startRendering && typeof this.ctx.resume === 'function') {
      this.ctx.resume().then(() => {
        if (this.ctx) {
          this.nextNoteTime = this.ctx.currentTime + 0.08;
          this.nextHoofTime = this.ctx.currentTime + 0.08;
        }
      }).catch(() => {});
    }
  }

  setRaceMode(mode) {
    this.currentRaceMode = mode === 'ghodabail' ? 'ghodabail' : 'bailgada';
  }

  getVoiceStyleInfo() {
    return VOICE_STYLE_MAP[this.voiceStyle] || VOICE_STYLES[0];
  }

  setVoiceStyle(styleId) {
    if (!VOICE_STYLE_MAP[styleId]) return;
    this.voiceStyle = styleId;
    this._savePref('sharyat_voice_style', styleId);
  }

  cycleVoiceStyle() {
    const idx = VOICE_STYLES.findIndex((s) => s.id === this.voiceStyle);
    const next = VOICE_STYLES[(idx + 1) % VOICE_STYLES.length];
    this.setVoiceStyle(next.id);
    return next;
  }

  setRealClipsOnly(realOnly) {
    this.realClipsOnly = Boolean(realOnly);
    this._savePref('sharyat_real_only', this.realClipsOnly ? 'true' : 'false');
  }

  // Decode only requested files. Keep a small cache so a first tap never
  // launches sixteen simultaneous MP3 decoders against the renderer.
  async _decodeDialogue(clipId) {
    const clip = REAL_DIALOGUE_MAP[clipId];
    if (!this.ctx || !clip) return null;
    if (this.decodedBuffers.has(clipId)) return this.decodedBuffers.get(clipId);
    if (this.decodingPromises.has(clipId)) return this.decodingPromises.get(clipId);
    const task = (async () => {
      const res = await fetch(clip.file);
      if (!res.ok) throw Error('Voice file unavailable');
      const decoded = await this.ctx.decodeAudioData(await res.arrayBuffer());
      if (this.decodedBuffers.size >= 5) this.decodedBuffers.delete(this.decodedBuffers.keys().next().value);
      this.decodedBuffers.set(clipId, decoded);
      return decoded;
    })().catch(err => {
      console.warn('Could not decode dialogue', clipId, err);
      return null;
    }).finally(() => this.decodingPromises.delete(clipId));
    this.decodingPromises.set(clipId, task);
    return task;
  }

  _buildVoiceDspChains() {
    const ctx = this.ctx;
    this.voiceMasterGain = ctx.createGain();
    this.voiceMasterGain.gain.value = this.voicesEnabled ? this.volumes.voice : 0;
    this.voiceAnalyser = ctx.createAnalyser();
    this.voiceAnalyser.fftSize = 64;
    this.voiceAnalyser.smoothingTimeConstant = .72;
    this.voiceFreqData = new Uint8Array(this.voiceAnalyser.frequencyBinCount);
    this.voiceMasterGain.connect(this.voiceAnalyser);
    this.voiceAnalyser.connect(this.masterGain);

    // Colour is purely tonal. No saturation, delayed copies, noise bursts
    // or sub-bass overlays are added when a word starts.
    const input = (level, filters) => {
      const gain = ctx.createGain();
      gain.gain.value = level;
      let tail = gain;
      for (const [type, frequency, amount, q] of filters) {
        const eq = ctx.createBiquadFilter();
        eq.type = type;
        eq.frequency.value = frequency;
        eq.gain.value = amount;
        eq.Q.value = q;
        tail.connect(eq);
        tail = eq;
      }
      tail.connect(this.voiceMasterGain);
      return gain;
    };
    this.styleInputs = {
      tv_studio: input(1, [['peaking', 320, 1.1, .72], ['peaking', 2600, .7, .78]]),
      pa_horn: input(.96, [['highpass', 180, 0, .3], ['peaking', 1400, .9, .82], ['lowpass', 6250, 0, .3]]),
      dj_drop: input(.94, [['lowshelf', 340, 2, .7], ['peaking', 1100, .6, .75]]),
      raw: input(1, []),
    };
  }

  /**
   * Returns 5 real-time audio spectrum band levels [0..1] from the live Voice AnalyserNode!
   */
  getVoiceSpectrum() {
    const out = [0, 0, 0, 0, 0];
    if (!this.voiceAnalyser || !this.voiceFreqData || !this.ctx || this.ctx.state !== 'running') {
      return out;
    }
    this.voiceAnalyser.getByteFrequencyData(this.voiceFreqData);
    // Map voice-active bins (1..20) cleanly across 5 visual bars
    const ranges = [[1, 3], [3, 6], [6, 10], [10, 15], [15, 22]];
    for (let i = 0; i < 5; i++) {
      let sum = 0;
      const [lo, hi] = ranges[i];
      for (let b = lo; b < hi; b++) sum += this.voiceFreqData[b] || 0;
      out[i] = Math.min(1, (sum / ((hi - lo) * 255)) * 1.45);
    }
    return out;
  }

  isRealDialoguePlaying() {
    return Boolean(this.nativeClip || (this.ctx && this.activeClipSource && this.ctx.currentTime < this.activeClipEndTime));
  }

  stopActiveDialogue(fadeSec = 0.055) {
    if (this.nativeClip) {
      this.nativeClip = false;
      this.androidPlayer.stop().catch(() => {});
    }
    if (this.duckReleaseTimer) {
      clearTimeout(this.duckReleaseTimer);
      this.duckReleaseTimer = null;
    }
    if (this.activeClipSource && this.activeClipGain && this.ctx) {
      const src = this.activeClipSource;
      const g = this.activeClipGain;
      const now = this.ctx.currentTime;
      try {
        if (g.gain.cancelAndHoldAtTime) g.gain.cancelAndHoldAtTime(now);
        else {
          const current = g.gain.value;
          g.gain.cancelScheduledValues(now);
          g.gain.setValueAtTime(current, now);
        }
        g.gain.linearRampToValueAtTime(0, now + fadeSec);
        src.stop(now + fadeSec + 0.02);
      } catch {
        // Ignore already stopped source
      }
    }
    this.activeClipSource = null;
    this.activeClipGain = null;
    this.activeClipId = null;
    this.activeClipEndTime = 0;
  }

  /**
   * Plays a specific extracted real Marathi dialogue clip through the active unique Broadcast Style!
   */
  async playRealDialogue(clipOrId, { priority = true, styleOverride = null, allowRepeat = false } = {}) {
    const clip = typeof clipOrId === 'string' ? REAL_DIALOGUE_MAP[clipOrId] : clipOrId;
    if (!clip || (!allowRepeat && !this._unused(clip)) || this.muted || !this.voicesEnabled) return false;
    if (!priority && (this.loadingSpeech || this.isRealDialoguePlaying() || performance.now() < this.ttsUntil)) return false;
    if (!this.volumes.master || !this.volumes.voice) return false;
    this.unlock();
    if (!this.ctx && !this.androidPlayer) return false;

    // Reserve before decoding so two simultaneous events cannot schedule the same line.
    const styleInfo = VOICE_STYLE_MAP[styleOverride || this.voiceStyle] || VOICE_STYLES[0];
    const request = ++this.speechRequest;
    this.loadingSpeech = true;
    const key = this._lineKey(clip);
    const addedToPool = !allowRepeat && this.raceLines && !this.raceLines.has(key);
    if (addedToPool) this.raceLines.add(key);

    if (this.androidPlayer) {
      this._stopSpeech();
      this.stopActiveDialogue();
      this.nativeClip = true;
      try {
        const result = await this.androidPlayer.play({
          id: clip.id, style: styleInfo.id, volume: this.volumes.master * this.volumes.voice,
        });
        if (request !== this.speechRequest) return false;
        if (result.cancelled) {
          this.nativeClip = this.loadingSpeech = false;
          if (addedToPool) this.raceLines?.delete(key);
          this._duckBackground(false);
          return false;
        }
        this.loadingSpeech = false;
        this.activeClipId = clip.id;
        this.lastSpeechTime = performance.now();
        this._duckBackground(true, .23);
        this.duckReleaseTimer = setTimeout(() => {
          if (!this.nativeClip || request !== this.speechRequest) return;
          this.nativeClip = false;
          this.activeClipId = null;
          this._duckBackground(false);
        }, result.durationMs + 60);
        this.onVoiceShout?.(clip.mr, clip.speaker, {
          isRealAudio:true, style:styleInfo, clipId:clip.id, durationMs:result.durationMs + 450,
        });
        return true;
      } catch (error) {
        if (request !== this.speechRequest) return false;
        this.stopActiveDialogue();
        this._duckBackground(false);
        console.warn('Using Web Audio for commentary', error);
      }
    }
    if (!this.ctx) {
      this.loadingSpeech = false;
      if (addedToPool) this.raceLines?.delete(key);
      return false;
    }
    if (this.ctx.state === 'suspended' && !this.ctx.startRendering) {
      try { await this.ctx.resume(); } catch {}
    }
    const buffer = await this._decodeDialogue(clip.id);
    if (request !== this.speechRequest) return false;
    this.loadingSpeech = false;
    if (!buffer || !this.ctx || this.muted || !this.voicesEnabled) {
      if (addedToPool) this.raceLines?.delete(key);
      return false;
    }
    this._stopSpeech();
    this.stopActiveDialogue(0.05);

    const now = this.ctx.currentTime + .03;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const clipGain = this.ctx.createGain();
    const fade = Math.min(.024, buffer.duration / 4);
    clipGain.gain.setValueAtTime(0, now);
    clipGain.gain.linearRampToValueAtTime(1, now + fade);
    clipGain.gain.setValueAtTime(1, now + buffer.duration - fade);
    clipGain.gain.linearRampToValueAtTime(0, now + buffer.duration);

    const bus = this.styleInputs[styleInfo.id] || this.voiceMasterGain || this.masterGain;
    src.connect(clipGain);
    clipGain.connect(bus);

    // Clear broadcast auto-ducking so real Marathi commentary punches cleanly above Dhol/Halgi!
    this._duckBackground(true, .26);

    this.activeClipSource = src;
    this.activeClipGain = clipGain;
    this.activeClipId = clip.id;
    this.activeClipEndTime = now + buffer.duration;
    this.lastSpeechTime = performance.now();

    // Update chyron duration to match exact real clip length cleanly!
    if (this.onVoiceShout) {
      this.onVoiceShout(clip.mr, clip.speaker, {
        isRealAudio: true,
        style: styleInfo,
        clipId: clip.id,
        durationMs: Math.round(buffer.duration * 1000) + 450,
      });
    }

    src.onended = () => {
      src.disconnect?.();
      clipGain.disconnect?.();
      if (this.activeClipSource === src) {
        clearTimeout(this.duckReleaseTimer);
        this.activeClipSource = null;
        this.activeClipGain = null;
        this.activeClipId = null;
        this.activeClipEndTime = 0;
        this._duckBackground(false);
      }
    };

    src.start(now);

    // Safety release timer in case WebView suspends onended
    this.duckReleaseTimer = setTimeout(() => {
      if (this.activeClipSource === src) {
        this._duckBackground(false);
      }
    }, Math.round(buffer.duration * 1000) + 400);

    return true;
  }

  /**
   * Context-aware real dialogue selector (respects Bailgada vs Ghoda-Bail mode & avoids repeats!)
   */
  _pickRealDialogueForCategory(category) {
    const candidates = REAL_DIALOGUES.filter(
      (d) =>
        d.categories.includes(category) && this._unused(d) &&
        (category !== 'preStart' || d.id === '04_mahasangram') &&
        (!d.modeOnly || d.modeOnly === this.currentRaceMode)
    );
    if (!candidates.length) return null;
    const lastId = this.lastClipByCategory[category];
    const pool = candidates.length > 1 ? candidates.filter((c) => c.id !== lastId) : candidates;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    this.lastClipByCategory[category] = picked.id;
    return picked;
  }

  // The pickup is part of the heat. Reserve its recordings in the same
  // history as the countdown and let the actual clip drive the ticker.
  triggerEntryLine(category, customMarathi, speaker, clipId = null) {
    if (this.muted || !this.voicesEnabled) return;
    if (clipId && (this.androidPlayer || this.ctx?.state === 'running')) {
      return this.playRealDialogue(clipId, { priority: false });
    }
    if (!this.realClipsOnly) return this.triggerMarathiVoice(category, false);
    if (customMarathi) {
      this.onVoiceShout?.(customMarathi, speaker, {
        isRealAudio: false, style: this.getVoiceStyleInfo(), durationMs: 3200,
      });
    }
  }

  /**
   * Instant crowd/DJ hype trigger (H key on Desktop or Quick Hype button on Android!)
   */
  triggerHypeCall() {
    this.unlock();
    const clip = this._pickRealDialogueForCategory('hype');
    if (clip) {
      this.playRealDialogue(clip, { priority: true });
      this.playCrowdCheerSwell(1.1);
    }
  }

  _initSpeechVoices() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const pickVoice = () => {
      const voices = window.speechSynthesis.getVoices() || [];
      if (!voices.length) return;
      this.selectedVoice =
        voices.find((v) => v.lang.toLowerCase().startsWith('mr')) ||
        voices.find((v) => v.lang.toLowerCase().startsWith('hi')) ||
        voices.find((v) => v.lang.toLowerCase().includes('en-in')) ||
        voices.find((v) => v.name.toLowerCase().includes('india')) ||
        voices[0];
    };
    pickVoice();
    window.speechSynthesis.onvoiceschanged = pickVoice;
  }

  _connectMixer() {
    this.compressor = this.ctx.createDynamicsCompressor();
    this.compressor.threshold.value = -6;
    this.compressor.knee.value = 6;
    this.compressor.ratio.value = 8;
    this.compressor.attack.value = .003;
    this.compressor.release.value = .18;
    // Leave output headroom after the compressor's automatic makeup gain.
    const trim = this.ctx.createGain();
    trim.gain.value = .74;
    this.compressor.connect(trim);
    trim.connect(this.ctx.destination);
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0;
    this.masterGain.connect(this.compressor);

    this.duckGain = this.ctx.createGain();
    this.duckGain.gain.value = 1.0;
    this.duckGain.connect(this.masterGain);

    this.bandGain = this.ctx.createGain();
    this.bandGain.gain.value = this.bandEnabled ? 0.56 : 0;
    this.bandGain.connect(this.duckGain);

    this.crowdGain = this.ctx.createGain();
    this.crowdGain.gain.value = this.voicesEnabled ? 0.64 : 0;
    this.crowdGain.connect(this.duckGain);

    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = 0.80;
    this.effectsDuck = this.ctx.createGain();
    this.sfxGain.connect(this.effectsDuck);
    this.effectsDuck.connect(this.masterGain);

    this._buildVoiceDspChains();
    this.setVolumes(this.volumes);
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      try { this.ctx = new AudioCtx({ latencyHint: 'balanced' }); }
      catch { return; }

      this._connectMixer();
      if (!this.androidPlayer) this._decodeDialogue('04_mahasangram');

      const sr = this.ctx.sampleRate;
      const len = sr * 3;
      this.noiseBuffer = this.ctx.createBuffer(1, len, sr);
      const data = this.noiseBuffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.950 * b2 + white * 0.048;
        data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.16) * 1.35));
      }
      const fadeSamples = Math.floor(sr * 0.04);
      for (let i = 0; i < fadeSamples; i++) {
        const t = i / fadeSamples;
        data[i] = data[i] * t + data[len - fadeSamples + i] * (1 - t);
      }

      this.nextNoteTime = this.ctx.currentTime + 0.12;
      this.nextHoofTime = this.ctx.currentTime + 0.12;
    }

    if (this.ctx && this.ctx.state === 'suspended' && !this.ctx.startRendering) {
      this.ctx.resume().then(() => {
        if (this.ctx) {
          this.nextNoteTime = this.ctx.currentTime + 0.08;
          this.nextHoofTime = this.ctx.currentTime + 0.08;
        }
      }).catch(() => {});
    }
  }

  _duckBackground(ducking, level = .3) {
    if (!this.duckGain || !this.ctx) return;
    const now = this.ctx.currentTime;
    const fade = ducking ? .028 : .22;
    this.duckGain.gain.setTargetAtTime(ducking ? level : 1, now, fade);
    this.effectsDuck.gain.setTargetAtTime(ducking ? .48 : 1, now, fade);
  }

  setVolumes({ master, band, voice, sfx, crowd } = {}) {
    if (typeof master === 'number') this.volumes.master = Math.max(0, Math.min(1, master));
    if (typeof band === 'number') this.volumes.band = Math.max(0, Math.min(1, band));
    if (typeof voice === 'number') this.volumes.voice = Math.max(0, Math.min(1, voice));
    if (typeof crowd === 'number') this.volumes.crowd = Math.max(0, Math.min(1, crowd));
    if (this.nativeClip) {
      this.androidPlayer.setVolume({volume:this.volumes.master * this.volumes.voice}).catch(() => {});
    }
    if (typeof sfx === 'number') this.volumes.sfx = Math.max(0, Math.min(1, sfx));
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if ((!this.volumes.master || !this.volumes.voice) && this.ttsUntil > 0) {
      this._stopSpeech();
      this._duckBackground(false);
    }
    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0.0001 : 0.94 * this.volumes.master, now, 0.05);
    }
    if (this.bandGain) {
      this.bandGain.gain.setTargetAtTime(this.bandEnabled ? 0.72 * this.volumes.band : 0.0001, now, 0.05);
    }
    if (this.voiceMasterGain) {
      this.voiceMasterGain.gain.setTargetAtTime(this.voicesEnabled ? this.volumes.voice : 0, now, 0.05);
    }
    if (this.crowdGain) {
      this.crowdGain.gain.setTargetAtTime(this.voicesEnabled ? this.volumes.crowd : 0, now, 0.05);
    }
    if (this.sfxGain) {
      this.sfxGain.gain.setTargetAtTime(0.92 * this.volumes.sfx, now, 0.05);
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0.0001 : 0.94 * this.volumes.master, this.ctx.currentTime, 0.06);
    }
    if (muted) {
      this.speechRequest++;
      this.loadingSpeech = false;
      this.stopActiveDialogue(0.04);
      this._stopSpeech();
      this._duckBackground(false);
    }
  }

  setBandEnabled(enabled) {
    this.bandEnabled = enabled;
    if (this.bandGain && this.ctx) {
      this.bandGain.gain.setTargetAtTime(enabled ? 0.72 * this.volumes.band : 0.0001, this.ctx.currentTime, 0.08);
    }
  }

  setVoicesEnabled(enabled) {
    this.voicesEnabled = enabled;
    if (this.crowdGain && this.ctx) {
      this.crowdGain.gain.setTargetAtTime(enabled ? this.volumes.crowd : 0, this.ctx.currentTime, 0.08);
    }
    if (this.voiceMasterGain && this.ctx) {
      this.voiceMasterGain.gain.setTargetAtTime(enabled ? this.volumes.voice : 0, this.ctx.currentTime, 0.06);
    }
    if (!enabled) {
      this.speechRequest++;
      this.loadingSpeech = false;
      this.stopActiveDialogue(0.04);
      this._stopSpeech();
      this._duckBackground(false);
    }
  }

  // -------------------------------------------------------------------------
  // MARATHI BAND INSTRUMENTS (Dhol, Halgi, Sambal, Tasha, Zanj, Banjo, Tutari)
  // -------------------------------------------------------------------------

  playDholBass(gainVal = 0.34, t = null) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = t ?? this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(136, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.18);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainVal, now + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.24);
    osc.connect(g);
    g.connect(this.bandGain);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  playDholSlap(gainVal = 0.21, t = null) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = t ?? this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(252, now);
    osc.frequency.exponentialRampToValueAtTime(132, now + 0.09);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainVal, now + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.11);
    osc.connect(g);
    g.connect(this.bandGain);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  playHalgi(accent = false, t = null) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = t ?? this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(accent ? 385 : 332, now);
    osc.frequency.exponentialRampToValueAtTime(192, now + 0.072);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(accent ? 0.20 : 0.13, now + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.085);
    osc.connect(g);
    g.connect(this.bandGain);
    osc.start(now);
    osc.stop(now + 0.092);

    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1850;
      bp.Q.value = 2.0;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.0001, now);
      ng.gain.linearRampToValueAtTime(accent ? 0.12 : 0.065, now + 0.002);
      ng.gain.exponentialRampToValueAtTime(0.0008, now + 0.036);
      src.connect(bp);
      bp.connect(ng);
      ng.connect(this.bandGain);
      src.start(now, Math.random() * 1.5, 0.042);
    }
  }

  /** Solapuri Sambal (संबळ) resonant twin-tone folk drum! */
  playSambal(high = false, t = null) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = t ?? this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(high ? 290 : 185, now);
    osc.frequency.exponentialRampToValueAtTime(high ? 215 : 138, now + 0.085);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.16, now + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.11);
    osc.connect(g);
    g.connect(this.bandGain);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  /** Authentic Maharashtra Sharyat Banjo (बँजो) bright plucked folk melody! */
  playBanjoNote(freq, gainVal = 0.09, t = null) {
    if (!this.ctx || this.ctx.state !== 'running' || !freq) return;
    const now = t ?? this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, now);

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(freq * 2.2, now);
    bp.frequency.exponentialRampToValueAtTime(freq * 1.1, now + 0.12);
    bp.Q.value = 2.4;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainVal, now + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.16);

    osc.connect(bp);
    bp.connect(g);
    g.connect(this.bandGain);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  playTasha(gainVal = 0.11, t = null) {
    if (!this.ctx || !this.noiseBuffer || this.ctx.state !== 'running') return;
    const now = t ?? this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2800;
    bp.Q.value = 2.4;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainVal, now + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.052);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.bandGain);
    src.start(now, Math.random() * 1.5, 0.06);
  }

  playZanj(gainVal = 0.075, t = null) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = t ?? this.ctx.currentTime;
    const partials = [2420, 3290, 4610, 6150];
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 2600;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainVal, now + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0006, now + 0.16);
    hp.connect(g);
    g.connect(this.bandGain);
    for (const freq of partials) {
      const osc = this.ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.value = freq + (Math.random() - 0.5) * 40;
      osc.connect(hp);
      osc.start(now);
      osc.stop(now + 0.17);
    }
  }

  playTutariFanfare(isVictory = false) {
    if (!this.ctx || this.ctx.state !== 'running' || !this.bandEnabled) return;
    const notes = isVictory
      ? [
          { f: 261.6, t: 0.00, d: 0.22 },
          { f: 392.0, t: 0.20, d: 0.24 },
          { f: 523.3, t: 0.42, d: 0.30 },
          { f: 659.3, t: 0.70, d: 0.28 },
          { f: 523.3, t: 0.96, d: 0.56 },
        ]
      : [
          { f: 261.6, t: 0.00, d: 0.18 },
          { f: 392.0, t: 0.16, d: 0.22 },
          { f: 523.3, t: 0.36, d: 0.48 },
        ];

    const base = this.ctx.currentTime + 0.02;
    for (const n of notes) {
      const start = base + n.t;
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      osc1.type = 'sawtooth';
      osc2.type = 'sawtooth';
      osc1.frequency.setValueAtTime(n.f * 0.94, start);
      osc1.frequency.exponentialRampToValueAtTime(n.f, start + 0.05);
      osc2.frequency.setValueAtTime(n.f * 1.005, start);

      const vib = this.ctx.createOscillator();
      const vibG = this.ctx.createGain();
      vib.frequency.value = 5.6;
      vibG.gain.value = n.f * 0.013;
      vib.connect(vibG);
      vibG.connect(osc1.frequency);
      vib.start(start);
      vib.stop(start + n.d + 0.05);

      const brassFilter = this.ctx.createBiquadFilter();
      brassFilter.type = 'bandpass';
      brassFilter.frequency.setValueAtTime(960, start);
      brassFilter.Q.value = 1.6;

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(0.21, start + 0.045);
      g.gain.setValueAtTime(0.19, start + n.d * 0.7);
      g.gain.exponentialRampToValueAtTime(0.0008, start + n.d);

      osc1.connect(brassFilter);
      osc2.connect(brassFilter);
      brassFilter.connect(g);
      g.connect(this.bandGain);

      osc1.start(start);
      osc2.start(start);
      osc1.stop(start + n.d + 0.04);
      osc2.stop(start + n.d + 0.04);
    }
  }

  // -------------------------------------------------------------------------
  // DEDICATED GAMEPLAY SFX (NITRO IGNITION, CAPS LOCK JUMP, LANDING, HURDLE)
  // -------------------------------------------------------------------------

  playNitroIgnite() {
    if (this.ctx && this.ctx.state === 'running' && !this.muted && this.noiseBuffer) {
      const now = this.ctx.currentTime + 0.005;
      // Explosive fiery turbine surge whoosh!
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(320, now);
      bp.frequency.exponentialRampToValueAtTime(2200, now + 0.35);
      bp.frequency.exponentialRampToValueAtTime(650, now + 0.95);
      bp.Q.value = 1.4;

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.45, now + 0.06);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.98);

      src.connect(bp);
      bp.connect(g);
      g.connect(this.sfxGain);
      src.start(now, Math.random(), 1.0);

      // Rising bass power chord
      const osc = this.ctx.createOscillator();
      const og = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(95, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.32);
      og.gain.setValueAtTime(0.0001, now);
      og.gain.linearRampToValueAtTime(0.18, now + 0.04);
      og.gain.exponentialRampToValueAtTime(0.0008, now + 0.45);
      osc.connect(og);
      og.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.48);
    }
    this.playTutariFanfare(false);
    this.triggerMarathiVoice('nitro', true);
  }

  playJumpWhoosh() {
    if (!this.ctx || this.ctx.state !== 'running' || this.muted) return;
    const now = this.ctx.currentTime + 0.004;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.16);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.22, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.19);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.21);
  }

  playLandingThud(isWet = false) {
    if (!this.ctx || this.ctx.state !== 'running' || this.muted) return;
    const now = this.ctx.currentTime + 0.004;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isWet ? 92 : 120, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.15);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.32, now + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.18);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.20);
  }

  playHurdleCleared() {
    if (this.ctx && this.ctx.state === 'running' && !this.muted) {
      const now = this.ctx.currentTime + 0.01;
      [523.3, 659.3, 784.0].forEach((f, i) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, now + i * 0.06);
        g.gain.setValueAtTime(0.0001, now + i * 0.06);
        g.gain.linearRampToValueAtTime(0.16, now + i * 0.06 + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0008, now + i * 0.06 + 0.16);
        osc.connect(g);
        g.connect(this.sfxGain);
        osc.start(now + i * 0.06);
        osc.stop(now + i * 0.06 + 0.18);
      });
    }
    this.triggerMarathiVoice('hurdleBonus', false);
  }

  playObstacleHit() {
    this.playLandingThud(true);
    this.triggerMarathiVoice('obstacleHit', false);
  }

  // -------------------------------------------------------------------------
  // PEOPLES' VOICES, WHISTLES & MULTI-SPEAKER MARATHI SPEECH
  // -------------------------------------------------------------------------

  playCrowdWhistle() {
    if (!this.ctx || this.ctx.state !== 'running' || this.muted || !this.voicesEnabled || !this.volumes.crowd ||
        this.loadingSpeech || this.isRealDialoguePlaying() || performance.now() < this.ttsUntil) return;
    const now = this.ctx.currentTime + 0.01;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    const baseF = 1850 + Math.random() * 480;
    osc.frequency.setValueAtTime(baseF, now);
    osc.frequency.exponentialRampToValueAtTime(baseF * 1.36, now + 0.14);
    osc.frequency.exponentialRampToValueAtTime(baseF * 1.12, now + 0.34);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.028, now + 0.045);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.36);
    osc.connect(g);
    g.connect(this.crowdGain);
    osc.start(now);
    osc.stop(now + 0.38);
  }

  playCrowdCheerSwell(strength = 1.0) {
    if (!this.ctx || !this.noiseBuffer || this.ctx.state !== 'running' ||
        !this.voicesEnabled || !this.volumes.crowd || this.muted) return;
    const now = this.ctx.currentTime + 0.01;
    if (now - this.lastCheerTime < 2.5) return;
    this.lastCheerTime = now;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const f1 = this.ctx.createBiquadFilter();
    f1.type = 'bandpass';
    f1.frequency.setValueAtTime(640, now);
    f1.frequency.linearRampToValueAtTime(910, now + 0.35);
    f1.frequency.linearRampToValueAtTime(520, now + 1.05);
    f1.Q.value = 3.2;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.28 * strength, now + 0.18);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 1.15);
    src.connect(f1);
    f1.connect(g);
    g.connect(this.crowdGain);
    src.start(now, Math.random() * 1.0, 1.2);

    if (Math.random() > 0.35) {
      setTimeout(() => this.playCrowdWhistle(), 120 + Math.random() * 160);
    }
  }

  triggerMarathiVoice(category, priority = false) {
    if (this.muted || !this.voicesEnabled) return;

    const nowMs = performance.now();
    // Only launch and finish calls can interrupt an ongoing announcement.
    // Boosts, jumps and nitro should never cut a sentence in half.
    const boundary = ['start', 'victory', 'finishOther'].includes(category);
    if (!boundary && (this.loadingSpeech || this.isRealDialoguePlaying() || nowMs < this.ttsUntil)) return;
    if (!priority && nowMs - this.lastSpeechTime < 3400) return;
    if (this.volumes?.master === 0 || this.volumes?.voice === 0) return;

    const realClip = this._pickRealDialogueForCategory(category);
    const useRealClip = Boolean(realClip) && (this.realClipsOnly || priority || Math.random() < 0.72);
    if (useRealClip && realClip) {
      this.playRealDialogue(realClip, { priority });
      return;
    }

    if (this.realClipsOnly) return;

    // Optional hybrid mode can use system speech when the recording pool is exhausted.
    const pool = MARATHI_SHOUTS[category]?.filter(line => this._unused(line));
    if (!pool || !pool.length) return;
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    this.raceLines?.add(this._lineKey(chosen));
    this.speechRequest++;
    this.loadingSpeech = false;
    this.stopActiveDialogue();
    this._stopSpeech();

    if (this.onVoiceShout) {
      this.onVoiceShout(chosen.mr, chosen.speaker, {
        isRealAudio: false,
        style: this.getVoiceStyleInfo(),
      });
    }

    this.lastSpeechTime = nowMs;
    const request = this.speechRequest;
    const duration = Math.min(6500, Math.max(2200, chosen.speech.length * 60));
    const begin = () => {
      if (request !== this.speechRequest) return;
      this.ttsUntil = performance.now() + duration;
      this._duckBackground(true);
      clearTimeout(this.ttsReleaseTimer);
      this.ttsReleaseTimer = setTimeout(end, duration);
    };
    const end = () => {
      if (request !== this.speechRequest) return;
      clearTimeout(this.ttsReleaseTimer);
      this.ttsUntil = 0;
      this._duckBackground(false);
    };
    const volume = this.volumes.master * this.volumes.voice * .82;

    if (typeof window !== 'undefined' && window.AndroidTTS && typeof window.AndroidTTS.speak === 'function') {
      try {
        begin();
        window.AndroidTTS.speak(
          chosen.mr, chosen.speech, 1.02, 1, true, volume
        );
        return;
      } catch {
        this._duckBackground(false);
      }
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        if (priority) window.speechSynthesis.cancel();
        const isNativeIndic =
          this.selectedVoice &&
          (this.selectedVoice.lang.toLowerCase().startsWith('mr') ||
            this.selectedVoice.lang.toLowerCase().startsWith('hi'));

        const utter = new SpeechSynthesisUtterance(isNativeIndic ? chosen.mr : chosen.speech);
        if (this.selectedVoice) utter.voice = this.selectedVoice;
        utter.lang = isNativeIndic ? this.selectedVoice.lang : 'en-IN';
        utter.rate = 1.02;
        utter.pitch = 1;
        utter.volume = volume;
        utter.onstart = begin;
        utter.onend = end;
        utter.onerror = end;
        begin();
        window.speechSynthesis.speak(utter);
      } catch {
        this._duckBackground(false);
      }
    }
  }

  playCountdownBeat(numOrGo) {
    if (numOrGo === 'go') {
      this.playDholBass(0.44);
      this.playZanj(0.16);
      this.playTutariFanfare(false);
      this.triggerMarathiVoice('start', true);
    } else {
      this.playDholBass(0.34);
      this.playHalgi(true);
      this.playTasha(0.16);
      if (numOrGo === 3) {
        this.triggerMarathiVoice('preStart', true);
      }
    }
  }

  playBoostSnap(mode = 'bailgada') {
    if (this.ctx && this.ctx.state === 'running' && !this.muted && this.noiseBuffer) {
      const now = this.ctx.currentTime + 0.005;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1750;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.22, now + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.085);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.sfxGain);
      src.start(now, Math.random(), 0.09);
    }
    this.triggerMarathiVoice(mode === 'ghodabail' ? 'boostGhodabail' : 'boostBailgada', false);
  }

  playFinishFanfare(won = true) {
    this.playTutariFanfare(won);
    this.playCrowdCheerSwell(won ? 1.4 : 0.85);
    this.triggerMarathiVoice(won ? 'victory' : 'finishOther', true);
  }

  _scheduleHoofbeat(t, speed, isWet) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    const basePitch = isWet ? 76 : 108;
    osc.frequency.setValueAtTime(basePitch + Math.random() * 22, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.052);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(Math.min(0.13, speed * 0.0052), t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 0.058);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.064);
  }

  update(dt, { phase, speed, progress, isWet, boosting, nitroActive, airborne }) {
    this.beatPulse = Math.max(0, this.beatPulse - dt * 4.5);
    if (this.muted) return;
    // Native calls still run while WebView's AudioContext is suspended.
    // Let a long starting line finish instead of losing the next call.
    const webReady = this.ctx?.state === 'running';
    if (phase === 'racing' && this.voicesEnabled && (webReady || this.androidPlayer)) {
      this.crowdShoutTimer -= dt;
      if (this.crowdShoutTimer <= 0 && !this.loadingSpeech && !this.isRealDialoguePlaying() &&
          performance.now() >= this.ttsUntil && performance.now() - this.lastSpeechTime >= 3400) {
        this.crowdShoutTimer = 8.2 + Math.random() * 4;
        this.triggerMarathiVoice('crowdCheer', false);
      }
    }
    if (!webReady) return;

    const now = this.ctx.currentTime;
    const lookahead = 0.11;

    // Live Marathi Band (Dhol + Halgi + Sambal + Tasha + Zanj + Folk Banjo!)
    if (this.bandEnabled && !this.finishSource) {
      let bpm = 132;
      if (phase === 'countdown') bpm = 148;
      else if (phase === 'racing') bpm = 154 + progress * 20 + (boosting ? 6 : 0) + (nitroActive ? 16 : 0);
      else if (phase === 'celebrating') bpm = 170;
      else if (phase === 'finished') bpm = 162;

      const stepDur = 60 / bpm / 4;
      if (this.nextNoteTime < now - 0.15) {
        this.nextNoteTime = now + 0.04;
      }

      while (this.nextNoteTime < now + lookahead) {
        const t = this.nextNoteTime;
        const s = this.bandStep;
        const isHighEnergy = phase === 'racing' || phase === 'celebrating' || phase === 'finished';

        if (PATTERN_DHOL_BASS[s]) {
          this.playDholBass(isHighEnergy ? 0.32 : 0.18, t);
          this.beatPulse = 1.0;
        }
        if (PATTERN_DHOL_SLAP[s]) {
          this.playDholSlap(isHighEnergy ? 0.20 : 0.11, t);
          this.beatPulse = Math.max(this.beatPulse, 0.65);
        }
        if (PATTERN_HALGI[s]) {
          this.playHalgi(s % 4 === 0, t);
        }
        if (PATTERN_SAMBAL[s] && isHighEnergy) {
          this.playSambal(s % 2 === 1, t);
        }
        if (PATTERN_TASHA[s] && (isHighEnergy || s % 2 === 1)) {
          this.playTasha(isHighEnergy ? 0.11 : 0.055, t);
        }
        if (PATTERN_ZANJ[s] && isHighEnergy) {
          this.playZanj(0.072, t);
        }
        // Iconic Maharashtra Sharyat Banjo folk riff enters on alternating bars & during Nitro!
        if (BANJO_RIFF_HZ[s] && (nitroActive || (isHighEnergy && this.barCount % 2 === 1) || (phase === 'lobby' && this.barCount % 4 === 2))) {
          const pitchMult = nitroActive ? 1.122 : 1.0; // Energetic key-lift during Nitro!
          this.playBanjoNote(BANJO_RIFF_HZ[s] * pitchMult, nitroActive ? 0.11 : 0.075, t);
        }

        this.bandStep = (this.bandStep + 1) % 16;
        if (this.bandStep === 0) this.barCount++;
        this.nextNoteTime += stepDur;
      }
    }

    // Hoofbeats pause realistically while airborne during a Caps Lock Jump!
    if (phase === 'racing' && speed > 2.5 && !airborne) {
      const interval = Math.max(0.095, 0.34 - speed * 0.010);
      if (this.nextHoofTime < now - 0.15) {
        this.nextHoofTime = now + 0.02;
      }
      while (this.nextHoofTime < now + lookahead) {
        this._scheduleHoofbeat(this.nextHoofTime, speed, isWet);
        this.nextHoofTime += interval;
      }
    }
  }
}
