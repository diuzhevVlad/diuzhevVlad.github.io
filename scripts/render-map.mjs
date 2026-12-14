// Optional offline renderer. The site serves the exported files without running this script.
import { chromium } from 'playwright';
import { spawn, execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
});
const tmp = await mkdtemp(join(tmpdir(), 'lidar-'));
const palette = join(tmp, 'palette.png');
try {
  const page = await browser.newPage();
  await page.evaluate(createScene);
  const frames = 150;
  const frame = async (i) =>
    Buffer.from(await page.evaluate((t) => window.draw(t), i / frames), 'base64');
  const poster = await frame(0);
  execFileSync(
    'ffmpeg',
    ['-loglevel', 'error', '-y', '-i', 'pipe:0', '-vf', 'palettegen=max_colors=32', palette],
    { input: poster },
  );
  execFileSync(
    'ffmpeg',
    [
      '-loglevel',
      'error',
      '-y',
      '-i',
      'pipe:0',
      '-i',
      palette,
      '-lavfi',
      'paletteuse=dither=none',
      'public/junction.png',
    ],
    { input: poster },
  );
  const encoder = spawn(
    'ffmpeg',
    [
      '-loglevel',
      'error',
      '-y',
      '-f',
      'image2pipe',
      '-framerate',
      '25',
      '-i',
      'pipe:0',
      '-i',
      palette,
      '-lavfi',
      'paletteuse=dither=none:diff_mode=rectangle',
      '-loop',
      '0',
      'public/junction.gif',
    ],
    { stdio: ['pipe', 'ignore', 'inherit'] },
  );
  const done = once(encoder, 'close');
  for (let i = 0; i < frames; i++) {
    if (!encoder.stdin.write(i ? await frame(i) : poster)) await once(encoder.stdin, 'drain');
  }
  encoder.stdin.end();
  if ((await done)[0] !== 0) throw new Error('GIF encoding failed');
} finally {
  await browser.close();
  await rm(tmp, { recursive: true, force: true });
}

function createScene() {
  const canvas = document.createElement('canvas');
  canvas.width = 780;
  canvas.height = 572;
  const ctx = canvas.getContext('2d', { alpha: false });
  ctx.scale(1.3, 1.3);
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, 600, 440);
  const ink = '#142029',
    red = '#ff470f';
  let seed = 92;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function dot(x, y, z, opacity = 0.65, size = 1.1, color = ink) {
    const u = 301 + 12 * x + 9 * y;
    const v = 262 - 4.9 * x + 6.6 * y - 12.5 * z;
    const a = Math.min(1, (295 - Math.abs(u - 300)) / 57, (211 - Math.abs(v - 218)) / 44);
    if (a <= 0) return;
    ctx.fillStyle = color;
    ctx.globalAlpha = a * opacity * (0.46 + 0.54 * rand());
    const d = size * (0.68 + rand() * 0.65);
    ctx.fillRect(u + (rand() - 0.5) * 1.6, v + (rand() - 0.5) * 1.6, d, d);
  }
  function line(x, y, z, X, Y, Z, opacity = 0.9, size = 1.1) {
    const n = Math.ceil(14 * Math.hypot(X - x, Y - y, Z - z));
    for (let i = 0; i < n; i++) {
      const t = rand();
      dot(x + t * (X - x), y + t * (Y - y), z + t * (Z - z), opacity, size);
    }
  }
  // Дорога и тротуары
  for (let i = 0; i < 32000; i++) {
    const x = rand() * 40 - 20,
      y = rand() * 28 - 14;
    if (Math.abs(x) < 3 || Math.abs(y) < 6) dot(x, y, 0, 0.32, 0.94);
    else dot(x, y, 0.2, 0.17, 0.9);
  }
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) {
      for (const y of [5.65, 6, 6.12, 8.5]) line(3.2 * t, y * s, 0.15, 20 * t, y * s, 0.15);
      line(3.2 * t, 6 * s, 0.15, 3.2 * t, 14 * s, 0.15);
      for (let x = 4; x < 19; x += 3.8) line(x * t, 2.9 * s, 0, (x + 1.6) * t, 2.9 * s, 0, 0.9, 1.3);
    }
    line(3.2 * s, 0, 0, 20 * s, 0, 0);
    for (let y = -5.4; y <= 5.4; y += 0.9) {
      for (let i = 0; i < 80; i++) dot(s * (4 + 1.75 * rand()), y + 0.42 * rand(), 0, 0.55, 1);
    }
  }
  function block(x, y, w, d, h) {
    for (let i = 0; i < h * (w + d) * 54; i++) {
      const front = rand() < w / (w + d);
      const u = rand() * (front ? w : d),
        z = rand() * h;
      const windowPane = u % 2.1 < 1.46 && (h - z) % 3.1 > 1 && (h - z) % 3.1 < 2.8;
      if (windowPane && rand() < 0.89) continue;
      dot(x + (front ? u : 0), y + (front ? 0 : -u), z, front ? 0.68 : 0.99, 1.15);
    }
    for (let i = 0; i < w * d * 15; i++) dot(x + rand() * w, y - rand() * d, h, 0.37);
    for (let z = h; z > 0; z -= 3.1) {
      line(x, y, z, x + w, y, z);
      line(x, y, z, x, y - d, z);
    }
    line(x, y, 0, x, y, h);
    line(x, y - d, h, x + w, y - d, h);
    line(x + w, y, h, x + w, y - d, h);
  }
  block(-17, -9.6, 6.4, 6, 7.4);
  block(-10, -10.2, 6, 6, 13.4);
  block(-9, -12, 2.7, 2, 14.2);
  block(3.7, -9.2, 8.4, 6, 9.8);
  block(13, -9.8, 6, 5, 6.8);
  function tree(x, y, h) {
    line(x, y, 0, x, y, h * 0.82, 1, 1.6);
    for (let i = 0; i < 1200; i++) {
      const a = rand() * 6.28,
        r = rand() ** 0.48,
        z = 2 * rand() - 1;
      const f = r * Math.sqrt(1 - z * z) * h * 0.31;
      dot(x + f * Math.cos(a), y + f * Math.sin(a), h * (0.76 + z * 0.37), 0.68, 1.4);
    }
  }
  for (const x of [-18, -13, -5, 5, 10, 16]) tree(x, -7.7, 3.4 + rand() * 2.2);
  for (const x of [-15, -10, 5, 15, 19]) tree(x, 9 + rand() * 1.7, 4 + rand() * 2.6);
  for (const [x, y] of [
    [-8, 6.4],
    [8, 6.4],
    [-14, -6.4],
    [13, -6.4],
  ]) {
    line(x, y, 0, x, y, 6, 1, 1.4);
    line(x, y, 6, x, y * 0.72, 6);
    line(x, y * 0.72, 6, x, y * 0.59, 6, 1, 2.2);
  }
  // Cache the fixed scan. Only the traffic and its projected paths move.
  const background = document.createElement('canvas');
  background.width = canvas.width;
  background.height = canvas.height;
  background.getContext('2d').drawImage(canvas, 0, 0);
  function straight(s) {
    return [s, 1.45, 0];
  }
  function right(s) {
    // A circular arc joins the two lanes with a continuous tangent.
    const r = 4.2,
      start = -1.45 - r,
      end = start + (r * Math.PI) / 2;
    if (s < start) return [s, 4.35, 0];
    if (s > end) return [-1.45, 4.35 + r + s - end, Math.PI / 2];
    const a = (s - start) / r;
    return [start + r * Math.sin(a), 4.35 + r * (1 - Math.cos(a)), a];
  }
  function car(path, s, sign) {
    const [x, y, a] = path(s);
    const fade = Math.min(1, (22 - Math.abs(x)) / 5, (16 - Math.abs(y)) / 5);
    if (fade <= 0) return;
    const c = sign * Math.cos(a),
      b = sign * Math.sin(a);
    // Forecast positions along the lane, spaced by distance travelled.
    for (let i = 0; i < 12; i++) {
      const [px, py] = path(s + 2.7 + i * 0.62);
      const alpha = fade * (1 - i / 12) * Math.min(1, (21 - Math.abs(px)) / 4, (16 - Math.abs(py)) / 4);
      if (alpha <= 0) continue;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = red;
      ctx.beginPath();
      ctx.arc(
        301 + sign * (12 * px + 9 * py),
        262 + sign * (-4.9 * px + 6.6 * py),
        1.6 - 0.06 * i,
        0,
        2 * Math.PI,
      );
      ctx.fill();
    }
    // Reuse the same 3D sample positions on every frame.
    seed = 416;
    for (let i = 0; i < 1800; i++) {
      const u = (rand() - 0.5) * 4.35;
      const roof = Math.min(1, Math.max(0, (1.76 - Math.abs(u + 0.16)) * 1.5));
      const side = rand() < 0.48;
      const z = (0.81 + roof * 0.72) * (side ? rand() : 1);
      const v =
        (side ? (rand() < 0.5 ? -1 : 1) : 2 * rand() - 1) * (0.94 - 0.17 * Math.max(0, z - 0.85));
      if (side && z > 0.93 && z < 1.46 && Math.abs(u + 0.14) > 0.08) continue;
      dot(sign * x + c * u - b * v, sign * y + b * u + c * v, z, fade * 0.98, 1.17, red);
    }
  }
  window.draw = (t) => {
    ctx.globalAlpha = 1;
    ctx.drawImage(background, 0, 0, 600, 440);
    for (const sign of [-1, 1]) {
      const offset = sign === 1 ? -10 : 0;
      for (let i = -2; i <= 1; i++) car(straight, offset + 48 * t + 24 * i, sign);
      for (let i = -1; i <= 1; i++) car(right, (sign === 1 ? -1 : -15) + 44 * (t + i), sign);
    }
    return canvas.toDataURL().split(',')[1];
  };
}
