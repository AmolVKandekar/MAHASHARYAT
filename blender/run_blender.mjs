import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

function findBlender() {
  if (process.env.BLENDER_PATH && fs.existsSync(process.env.BLENDER_PATH)) {
    return process.env.BLENDER_PATH;
  }
  const baseDir = 'C:\\Program Files\\Blender Foundation';
  if (fs.existsSync(baseDir)) {
    const dirs = fs.readdirSync(baseDir).sort().reverse();
    for (const d of dirs) {
      const exe = path.join(baseDir, d, 'blender.exe');
      if (fs.existsSync(exe)) return exe;
    }
  }
  return 'blender';
}

const blenderExe = findBlender();
console.log(`Using Blender: ${blenderExe}`);
const res = spawnSync(blenderExe, ['--background', '--python', 'blender/generate_assets.py'], {
  stdio: 'inherit',
});
process.exit(res.status ?? 1);
