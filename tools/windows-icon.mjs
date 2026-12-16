// Package the supplied logo at the sizes required by each platform.
import { writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(new URL('./build-cache/launcher/index.js', import.meta.url));
const sharp = require('sharp');
async function icon(width, fraction = 1) {
  const inset = Math.round((width - width*fraction)/2);
  const size = width - 2*inset;
  return sharp('public/mahasharyat.jpg')
    .resize(size,size,{fit:'contain',background:'black',kernel:'lanczos3'})
    .extend({top:inset,bottom:inset,left:inset,right:inset,background:'black'})
    .png().toBuffer();
}
for (const size of [192,512]) writeFileSync('public/icon-'+size+'.png', await icon(size));
writeFileSync('public/maskable.png',await icon(512,.73));
const res = 'android/app/src/main/res/';
for(const [name,ratio] of Object.entries({mdpi:1,hdpi:1.5,xhdpi:2,xxhdpi:3,xxxhdpi:4})) {
  const dir = res+'mipmap-'+name+'/';
  writeFileSync(dir+'ic_launcher.png',await icon(48*ratio,.96));
  writeFileSync(dir+'ic_launcher_round.png',await icon(48*ratio,.75));
  writeFileSync(dir+'ic_launcher_foreground.png',await icon(108*ratio,.5));
}
mkdirSync(res+'drawable-nodpi', {recursive:true});
writeFileSync(res+'drawable-nodpi/sharyat_splash.png',await icon(768,.53));

const sizes = [16,24,32,48,64,128,256];
const header = Buffer.alloc(6 + sizes.length * 16);
header.writeUInt16LE(1,2);
header.writeUInt16LE(sizes.length,4);
let offset = header.length;
const images = [];
for(const [i,width] of sizes.entries()) {
  const png = await icon(width);
  const pos = 6+i*16;
  header[pos] = header[pos+1] = width%256;
  header.writeUInt16LE(1,pos+4);
  header.writeUInt16LE(32,pos+6);
  header.writeUInt32LE(png.length,pos+8);
  header.writeUInt32LE(offset,pos+12);
  offset += png.length;
  images.push(png);
}
writeFileSync('desktop/Mahasharyat.ico',Buffer.concat([header,...images]));
