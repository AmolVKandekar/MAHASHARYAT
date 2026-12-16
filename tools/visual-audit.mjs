// Run with "node tools/visual-audit.mjs" from the game root. No production changes.
import { createServer } from 'vite';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';

const origin = 'http://127.0.0.1:5186';
const grid = 'lv=1&mode=bailgada&view=race&grid=1';
const portraits = ['bull','horse','rider','hands','crowd'];
const cases = process.argv.includes('--budget') ? [
  ['dry-shadow','lv=1&mode=bailgada&view=race&density=3&sun=1',844,390],
  ['dry-contact','lv=1&mode=bailgada&view=race&density=3&noShadow=1',844,390],
  ['wet-contact','lv=29&mode=ghodabail&view=race&season=rainy&density=3&noShadow=1',844,390],
  ['wet-shadow','lv=29&mode=ghodabail&view=race&season=rainy&density=3&sun=1',844,390],
  ['dry-1x','lv=1&mode=bailgada&view=race&density=3&native=1&sun=1',844,390],
] : process.argv.includes('--mobile') ? [
  ['phone-lobby','lv=1&mode=bailgada&density=3',844,390],
  ['phone-dry','lv=1&mode=bailgada&view=race&density=3',844,390],
  ['phone-rain','lv=29&mode=ghodabail&view=race&season=rainy&density=3',844,390],
  ['phone-native','lv=1&mode=bailgada&view=race&density=3&fullRes=1',844,390],
] : process.argv.includes('--replays') ? [
  ['chase','lv=1&view=race&lastStretch=1&angle=0'],
  ['trackside','lv=1&view=race&lastStretch=1&angle=1'],
  ['line','lv=1&view=race&mode=bailgada&lastStretch=1&angle=2'],
  ['circuit','lv=3&pg=3&view=race&lastStretch=1&angle=2'],
  ['horse-line','lv=29&view=race&mode=ghodabail&lastStretch=1&angle=2',844,390],
] : process.argv.includes('--portraits') ? portraits.map(id => [id, 'lv=1&mode=bailgada&portrait='+id])
  : process.argv.includes('--compare') ? [
  ['control', grid],
  ['no-shadow', grid + '&noShadow=1'],
  ['native', grid + '&native=1'],
  ['no-blur', grid + '&flat=1'],
  ['no-msaa', grid + '&noAA=1'],
  ['combined', grid + '&native=1&flat=1&noAA=1&noShadow=1&near=1'],
  ['repeat', grid],
  ['low', grid + '&low=1'],
  ['dry', 'lv=1&mode=bailgada&view=race'],
  ['rain', 'lv=29&mode=ghodabail&view=race&season=rainy'],
  ['night', 'lv=28&mode=bailgada&view=race'],
  ['night-lite', 'lv=28&mode=bailgada&view=race&lights=2'],
] : [
  ['lobby', 'lv=1&mode=bailgada'],
  ['grid', 'lv=1&mode=bailgada&view=race&grid=1'],
  ['near', 'lv=1&mode=bailgada&view=race&grid=1&near=1'],
  ['low', 'lv=1&mode=bailgada&view=race&grid=1&low=1'],
  ['sprint', 'lv=1&mode=bailgada&view=race'],
  ['rain', 'lv=29&mode=ghodabail&view=race&season=rainy'],
  ['night', 'lv=28&mode=bailgada&view=race'],
  ['gulal', 'lv=24&mode=ghodabail&view=celebrate&season=sunset'],
  ['touch', 'lv=29&mode=ghodabail&view=race&season=rainy', 844, 390],
];
if (process.argv.includes('--validate')) {
  cases.unshift(...portraits.map(id => [id,'lv=1&mode=bailgada&portrait='+id]));
  cases.push(['balanced','lv=1&mode=bailgada&view=race&balanced=1'],
    ['night-balanced','lv=28&mode=bailgada&view=race&balanced=1'],
    ['rain-balanced','lv=29&mode=ghodabail&view=race&season=rainy&balanced=1']);
}
const token = randomUUID();
await mkdir('tools/results', { recursive: true });
const out = await mkdtemp('tools/results/run-');

// This function is inserted only into the Vite test session, in main.js scope.
function startSample() {
  const options = new URLSearchParams(location.search);
  const id = options.get('sample');
  if (options.has('lastStretch')) {
    state.gamePhase = 'racing';
    ui.countdownBanner.classList.add('hidden');
    keys.add('KeyW');
    for (const [index,r] of state.racers.entries()) {
      r.distance = state.activePlayground.track.raceLength - 82 - 5 * index;
      r.speed = 26;
      r.syncTransformToTrack(state.activePlayground.track);
    }
  }
  if (!id) {
    function playSilently() {
      animate();
      requestAnimationFrame(playSilently);
    }
    playSilently();
    return;
  }
  if (options.has('portrait')) showPortrait(options.get('portrait'));
  if (options.has('flat')) {
    const style = document.createElement('style');
    style.textContent = '* { backdrop-filter: none !important; }';
    document.head.appendChild(style);
  }
  if (options.has('lights')) {
    const lamps = state.activePlayground.group.children.filter(n => n.isPointLight);
    const distance = n => n.position.distanceToSquared(state.player.root.position);
    lamps.sort((a,b) => distance(a) - distance(b));
    for (const n of lamps.slice(Number(options.get('lights')))) n.visible = false;
  }
  let hidden = 0;
  if (options.has('grid')) {
    state.countdownLeft = 999;
    ui.countdownBanner.classList.add('hidden');
    if (options.has('near')) {
      for (const node of state.activePlayground.group.children) {
        if (node.getObjectByName('Villager_0_Anim') && node.position.distanceTo(state.player.root.position) > 100) {
          node.userData.auditHidden = true;
          node.visible = false;
          hidden++;
        }
      }
    }
  } else if (state.gamePhase === 'countdown') {
    state.gamePhase = 'racing';
    ui.countdownBanner.classList.add('hidden');
    keys.add('KeyW');
  }
  const gl = renderer.getContext();
  const gpu = gl.getExtension('WEBGL_debug_renderer_info');
  const canvas = renderer.domElement;
  const frames = [];
  let start, last, skipped = 0, measured = 0;
  const warmup = 1250;
  const duration = options.has('portrait') ? 1400 : id === 'gulal' ? 4200 : 6000;
  renderer.info.autoReset = false; // count the shadow pass too
  function sample() {
    const t = performance.now();
    if (document.hidden) {
      parent.postMessage({ error: 'Tab hidden during ' + id + '. Restart this test in the foreground.' }, location.origin);
      return;
    }
    start ??= t;
    if (last - start >= warmup && skipped >= 5) {
      const { calls, triangles } = renderer.info.render;
      frames.push([t - last, calls, triangles]);
      measured += t - last;
      const shotReady = options.has('angle') ? state.gamePhase === 'replay'
        && finishReplay.index === Number(options.get('angle'))
        && (finishReplay.index === 2 ? finishReplay.atLine :
          (finishReplay.elapsed / finishReplay.duration * 3) % 1 > .55) : measured >= duration;
      if (shotReady && frames.length >= 6) {
        const ms = frames.map(f => f[0]).sort((a,b) => a-b);
        const avg = i => frames.reduce((s, f) => s + f[i], 0) / frames.length;
        const result = {
          id, viewport: [innerWidth, innerHeight], pixels: [canvas.width, canvas.height],
          renderer: gpu ? gl.getParameter(gpu.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
          mobile: isTouchMode, preset: settings.get('graphicsPreset'), map: state.activePlayground.config.id,
          phase: state.gamePhase, mode: state.raceMode, hiddenCrowds: hidden, measured,
          antialias: gl.getContextAttributes().antialias, shadows: renderer.shadowMap.enabled,
          lamps: state.activePlayground.group.children.filter(n => n.isPointLight && n.visible).length,
          lanes: state.activePlayground.obstacles.map(o => o.lateral),
          samples: ms.length, fps: 1000 / avg(0), p95: ms[Math.ceil(.95 * ms.length) - 1],
          over50: ms.filter(n => n > 50).length, calls: avg(1), triangles: avg(2), frames
        };
        renderer.info.reset();
        renderer.render(scene, camera);
        parent.postMessage({ result, shot: canvas.toDataURL('image/jpeg', .94) }, location.origin);
        return;
      }
    }
    skipped++;
    last = t;
    renderer.info.reset();
    animate();
    requestAnimationFrame(sample);
  }
  requestAnimationFrame(sample);
}

// Use a fresh document for every case and a fixed viewport even in a narrow pane.
function runSuite(cases, token) {
  const view = document.querySelector('iframe');
  const label = document.querySelector('output');
  let index = 0;
  function load() {
    let [id, query, w = 1280, h = 720] = cases[index];
    label.textContent = (index + 1) + ' / ' + cases.length + '    ' + id;
    const size = new URLSearchParams(location.search);
    w = Number(size.get('width')) || w;
    h = Number(size.get('height')) || h;
    view.width = w;
    view.height = h;
    window.onresize = () => view.style.transform = 'scale(' + Math.min(innerWidth/w,(innerHeight-36)/h,1) + ')';
    window.onresize();
    const page = new URLSearchParams(location.search).get('page');
    view.src = page ? '/?' + page : '/?sample=' + id + '&' + query;
  }
  addEventListener('message', async e => {
    if (e.origin !== location.origin || e.source !== view.contentWindow) return;
    if (e.data.error) { label.textContent = e.data.error; return; }
    if (e.data.result?.id !== cases[index]?.[0]) return;
    const response = await fetch('/record/' + token, { method:'POST', body:JSON.stringify(e.data) });
    if (!response.ok) { label.textContent = 'Could not save this run'; return; }
    if (++index < cases.length) load();
    else label.textContent = 'Finished. Results saved in tools/results.';
  });
  load();
}

const server = await createServer({
  server: { host: '127.0.0.1', port: 5186, strictPort: true, hmr: false, cors: false, watch: null },
  plugins: [{
    name: 'sharyat-audit',
    enforce: 'pre',
    transform(code, id) {
      // No real profile reads, writes, audio or service worker activity.
      if (id.includes('/src/game/')) return code.replaceAll('localStorage.', '(new URLSearchParams(location.search).has("sandbox") ? sessionStorage : {getItem:()=>null,setItem:()=>{}}).');
      if (id.endsWith('/src/tracks/PlaygroundBuilder.js')) {
        return code.replace('node.visible = node.position.distanceToSquared', 'node.visible = !node.userData.auditHidden && node.position.distanceToSquared');
      }
      if (!id.endsWith('/src/main.js')) return;
      const updated = code.replaceAll('\r\n', '\n')
        .replace("import { SharyatAudio } from './audio/SharyatAudio.js';", '')
        .replace('antialias: !isTouchMode || window.devicePixelRatio < 2.5',
          "antialias: !new URLSearchParams(location.search).has('noAA') && (!isTouchMode || window.devicePixelRatio < 2.5)")
        .replaceAll('window.devicePixelRatio', "(Number(new URLSearchParams(location.search).get('density')) || window.devicePixelRatio)")
        .replace('new SharyatAudio()', 'new Proxy({beatPulse:0, muted:true, getVoiceStyleInfo:()=>VOICE_STYLES[0]}, {get:(o,k)=>o[k] ?? (()=>{})})')
        .replace("if ('serviceWorker' in navigator", "if (false && 'serviceWorker' in navigator")
        .replace('applyLiveSettings(false);\n    rebuildPlaygroundWorld();',
          `if (params.has('low')) settings.applyGraphicsPreset('low');
           if (params.has('balanced')) settings.applyGraphicsPreset('medium');
           if (params.has('fullRes')) settings.set('pixelRatioScale', 'native');
           if (params.has('sun')) settings.set('shadowQuality','medium');
           if (params.has('noShadow')) settings.set('shadowQuality', 'off');
           if (params.has('native')) settings.set('pixelRatioScale', 1);
           applyLiveSettings(false);
           rebuildPlaygroundWorld();`)
        .replace('requestAnimationFrame(animate);', '')
        .replace(/\n    animate\(\);/, '\n    startSample();');
      if (!updated.includes('    startSample();') || updated.includes('new SharyatAudio()') || updated.includes('requestAnimationFrame(animate)')) {
        throw Error('Game loop changed. Review audit instrumentation.');
      }
      return updated + '\n' + startSample.toString();
    },
    configureServer(s) {
      s.middlewares.use(async (req, res, next) => {
        if (req.url.split('?')[0] === '/audit') {
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          res.end(`<!doctype html><title>Sharyat 3D • Visual audit</title>
            <style>body{background:#121212;color:#fff;margin:0;overflow:hidden;font:16px/36px system-ui}
            iframe{display:block;transform-origin:top left;border:0}output{padding-left:12px}</style>
            <output></output><iframe title="Game"></iframe>
            <script>(${runSuite})(${JSON.stringify(cases)},'${token}')</script>`);
          return;
        }
        if (req.url !== '/record/' + token || req.method !== 'POST' || req.headers.origin !== origin) return next();
        try {
          let raw = '';
          for await (const chunk of req) {
            raw += chunk;
            if (raw.length > 5000000) throw Error('Report too large');
          }
          const { result, shot } = JSON.parse(raw);
          if (!cases.some(([id]) => result.id === id) || !shot.startsWith('data:image/jpeg;base64,')) throw Error('Invalid report');
          await writeFile(out + '/' + result.id + '.jpg', Buffer.from(shot.split(',')[1], 'base64'));
          await writeFile(out + '/' + result.id + '.json', JSON.stringify(result));
          const { frames, ...summary } = result;
          console.log(JSON.stringify(summary));
          res.end('OK');
        } catch (err) { console.error(err); res.writeHead(400).end(); }
      });
    }
  }]
});
await server.listen();
console.log(origin + '/audit', out);
