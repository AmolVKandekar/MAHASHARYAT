import { writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(new URL('./build-cache/launcher/index.js', import.meta.url));
const sharp = require('sharp');

/**
 * Removes the solid outer black background from public/mahasharyat.jpg using:
 *  1. Border-seeded BFS flood-fill (keeps all interior black outlines/eyes/nostrils intact!)
 *  2. Also removes the isolated exterior-looking pure-black pocket between the flag & left horn if enclosed
 *  3. Smooth 1-2px anti-aliased alpha ramp along the outer cream sticker edge so zero black halo remains
 *  4. Tight bounding-box crop with small balanced margin -> public/mahasharyat-logo.png
 */
async function buildTransparentLogo() {
  const { data, info } = await sharp('tools/source/mahasharyat.jpg')
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { width: w, height: h, channels: ch } = info;
  const lum = (i) => {
    const r = data[i], g = data[i + 1], b = data[i + 2];
    return Math.max(r, g, b);
  };
  const isOuterBlack = (x, y) => lum((y * w + x) * ch) <= 30;

  // 1. Border-seeded flood-fill for outer black pixels
  const bg = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0, tail = 0;
  const push = (x, y) => {
    if (x < 0 || x >= w || y < 0 || y >= h) return;
    const p = y * w + x;
    if (bg[p]) return;
    if (!isOuterBlack(x, y)) return;
    bg[p] = 1;
    queue[tail++] = p;
  };
  for (let x = 0; x < w; x++) { push(x, 0); push(x, h - 1); }
  for (let y = 0; y < h; y++) { push(0, y); push(w - 1, y); }

  while (head < tail) {
    const p = queue[head++];
    const x = p % w, y = (p - x) / w;
    push(x + 1, y); push(x - 1, y); push(x, y + 1); push(x, y - 1);
  }

  // 2. Make exterior pixels fully transparent; soften dark 1-2px edge fringe adjacent to bg
  const alpha = new Float32Array(w * h);
  for (let p = 0; p < w * h; p++) alpha[p] = bg[p] ? 0 : 1;

  for (let pass = 0; pass < 2; pass++) {
    const next = new Float32Array(alpha);
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const p = y * w + x;
        if (alpha[p] === 0) continue;
        const touchesBg =
          alpha[p - 1] < 0.25 || alpha[p + 1] < 0.25 ||
          alpha[p - w] < 0.25 || alpha[p + w] < 0.25 ||
          alpha[p - w - 1] < 0.25 || alpha[p - w + 1] < 0.25 ||
          alpha[p + w - 1] < 0.25 || alpha[p + w + 1] < 0.25;
        if (!touchesBg) continue;
        const l = lum(p * ch);
        if (l <= 95) {
          // Dark fringe pixel right outside the cream sticker border -> clean alpha feather
          next[p] = Math.min(alpha[p], Math.max(0, (l - 22) / 110));
        } else if (l <= 165) {
          next[p] = Math.min(alpha[p], 0.72);
        }
      }
    }
    alpha.set(next);
  }

  let minX = w, minY = h, maxX = 0, maxY = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = y * w + x;
      const aByte = Math.round(Math.max(0, Math.min(1, alpha[p])) * 255);
      data[p * ch + 3] = aByte;
      if (aByte > 24) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  // Add balanced transparent padding around tight artwork bounding box
  const pad = 16;
  const left = Math.max(0, minX - pad);
  const top = Math.max(0, minY - pad);
  const cw = Math.min(w - left, (maxX - minX + 1) + pad * 2);
  const ch2 = Math.min(h - top, (maxY - minY + 1) + pad * 2);

  const fullTransparent = await sharp(data, { raw: { width: w, height: h, channels: ch } })
    .extract({ left, top, width: cw, height: ch2 })
    .png({ compressionLevel: 9 })
    .toBuffer();

  const webLogo = await sharp(fullTransparent)
    .resize(720, 720, { fit: 'inside', withoutEnlargement: true, kernel: 'lanczos3' })
    .png({ compressionLevel: 9, palette: false })
    .toBuffer();
  writeFileSync('public/mahasharyat-logo.png', webLogo);
  console.log(`Saved public/mahasharyat-logo.png (<=720px, ${(webLogo.length / 1024).toFixed(1)} KB)`);

  // Save a preview image on sky-blue & dark backdrop in F:\AndroidTools for visual QC
  mkdirSync('F:/AndroidTools/logo_check', { recursive: true });
  const prevLogo = await sharp(fullTransparent).resize(420, 420, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).toBuffer();
  await sharp({ create: { width: 920, height: 480, channels: 4, background: { r: 105, g: 170, b: 230, alpha: 1 } } })
    .composite([
      { input: await sharp({ create: { width: 460, height: 480, channels: 4, background: { r: 24, g: 16, b: 24, alpha: 1 } } }).png().toBuffer(), left: 460, top: 0 },
      { input: prevLogo, left: 20, top: 30 },
      { input: prevLogo, left: 480, top: 30 },
    ])
    .png()
    .toFile('F:/AndroidTools/logo_check/preview.png');

  return fullTransparent;
}

const logoBuf = await buildTransparentLogo();

// Brand-matched gradient SVG backdrop for square/round launcher icons (no ugly black box!)
function launcherBgSvg(size, round = false) {
  const shape = round
    ? `<circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}" fill="url(#g)"/>`
    : `<rect width="${size}" height="${size}" rx="${Math.round(size * 0.19)}" fill="url(#g)"/>`;
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#ff7a00"/>
      <stop offset="56%" stop-color="#c91824"/>
      <stop offset="100%" stop-color="#24070e"/>
    </linearGradient></defs>${shape}</svg>`);
}

async function transparentIcon(width, fraction = 0.96) {
  const size = Math.round(width * fraction);
  const fg = await sharp(logoBuf)
    .resize(size, size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 }, kernel: 'lanczos3' })
    .toBuffer();
  return sharp({ create: { width, height: width, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: fg, gravity: 'center' }])
    .png()
    .toBuffer();
}

async function badgeIcon(width, fraction = 0.80, round = false, squareFull = false) {
  const size = Math.round(width * fraction);
  const bg = squareFull
    ? Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${width}">
        <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#ff7a00"/>
          <stop offset="56%" stop-color="#c91824"/>
          <stop offset="100%" stop-color="#24070e"/>
        </linearGradient></defs><rect width="${width}" height="${width}" fill="url(#g)"/></svg>`)
    : launcherBgSvg(width, round);
  const fg = await sharp(logoBuf)
    .resize(size, size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 }, kernel: 'lanczos3' })
    .toBuffer();
  return sharp(bg).resize(width, width).composite([{ input: fg, gravity: 'center' }]).png().toBuffer();
}

for (const size of [192, 512]) writeFileSync('public/icon-' + size + '.png', await transparentIcon(size, 0.95));
writeFileSync('public/maskable.png', await badgeIcon(512, 0.72, false, true));
mkdirSync('store-assets', { recursive: true });
writeFileSync('store-assets/playstore-icon-512.png', await badgeIcon(512, 0.84, false, true));

const res = 'android/app/src/main/res/';
for (const [name, ratio] of Object.entries({ mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 })) {
  const dir = res + 'mipmap-' + name + '/';
  writeFileSync(dir + 'ic_launcher.png', await badgeIcon(Math.round(48 * ratio), 0.86, false, false));
  writeFileSync(dir + 'ic_launcher_round.png', await badgeIcon(Math.round(48 * ratio), 0.78, true, false));
  writeFileSync(dir + 'ic_launcher_foreground.png', await transparentIcon(Math.round(108 * ratio), 0.62));
}
mkdirSync(res + 'drawable-nodpi', { recursive: true });
writeFileSync(res + 'drawable-nodpi/sharyat_splash.png', await transparentIcon(768, 0.72));

const sizes = [16, 24, 32, 48, 64, 128, 256];
const header = Buffer.alloc(6 + sizes.length * 16);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(sizes.length, 4);
let offset = header.length;
const images = [];
for (const [i, width] of sizes.entries()) {
  const png = await transparentIcon(width, 0.96);
  const pos = 6 + i * 16;
  header[pos] = header[pos + 1] = width % 256;
  header.writeUInt16LE(1, pos + 4);
  header.writeUInt16LE(32, pos + 6);
  header.writeUInt32LE(png.length, pos + 8);
  header.writeUInt32LE(offset, pos + 12);
  offset += png.length;
  images.push(png);
}
writeFileSync('desktop/Mahasharyat.ico', Buffer.concat([header, ...images]));
console.log('Regenerated all web, Android & Windows icons cleanly!');
