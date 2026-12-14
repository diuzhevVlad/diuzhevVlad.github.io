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
  const frames = 100;
  const frame = async (i) =>
    Buffer.from(await page.evaluate((t) => window.draw(t), i / frames), 'base64');
  const poster = await frame(0);
  if (!poster.equals(await frame(frames))) throw new Error('Scene does not loop seamlessly');
  execFileSync(
    'ffmpeg',
    ['-loglevel', 'error', '-y', '-i', 'pipe:0', '-vf', 'palettegen=max_colors=48', palette],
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
      '20',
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
  // Use the same frames in both formats, with an infinite loop.
  execFileSync('ffmpeg', [
    '-loglevel',
    'error',
    '-y',
    '-i',
    'public/junction.gif',
    '-pix_fmt',
    'yuv444p',
    '-c:v',
    'libaom-av1',
    '-cpu-used',
    '6',
    '-row-mt',
    '1',
    '-threads',
    '6',
    '-crf',
    '31',
    '-loop',
    '0',
    'public/junction.avif',
  ]);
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
  const TAU = Math.PI * 2;
  const gray = '#292929',
    ink = '#182431',
    orange = '#fa480c';
  const unit = (n) => Math.min(1, Math.max(0, n));
  // Coordinates in metres relative to the sensor. X is forward, Y is right.
  const project = (x, y, z = 0) => [284 + 11.2 * x + 12.1 * y, 267 - 9 * x + 8.33 * y - 11 * z];
  const fade = (u, v) => unit((292 - Math.abs(u - 300)) / 62) * unit((216 - Math.abs(v - 220)) / 54);
  function stroke(points, color, width, opacity, fill = false) {
    ctx.beginPath();
    for (const p of points) ctx.lineTo(...project(...p));
    ctx.lineWidth = width;
    ctx.globalAlpha = opacity;
    ctx.strokeStyle = ctx.fillStyle = color;
    if (fill) ctx.fill();
    else ctx.stroke();
  }
  function spot(p, r, color, opacity) {
    ctx.fillStyle = color;
    ctx.globalAlpha = opacity;
    ctx.beginPath();
    ctx.arc(...project(...p), r, 0, TAU);
    ctx.fill();
  }
  let seed = 87;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // A repeatable 30 m section of street. Keep points fixed in the world.
  const map = [];
  const buildings = [];
  function sample(x, y, z, alpha = 1, size = 1.15) {
    map.push([
      x + (random() - 0.5) * 0.11,
      y + (random() - 0.5) * 0.11,
      z + (random() - 0.5) * 0.09,
      alpha * (0.4 + 0.6 * random()),
      size * (0.6 + 0.8 * random()),
    ]);
  }
  for (const [side, kerb] of [
    [-1, -9.5],
    [1, 5.7],
  ]) {
    for (let i = 0; i < 2200; i++) {
      const x = 7.6 - 23.2 * random();
      const y = kerb + side * (i % 3 === 0 ? 0 : i % 3 === 1 ? 0.26 : 2.55);
      sample(x, y, 0.16, 0.75);
    }
    for (const x of [7.6, 14.4]) {
      for (let i = 0; i < 430; i++) sample(x, kerb + side * random() * 9, 0.16, 0.68);
    }
    for (const x of [-14, -6, 5.6]) {
      const y = kerb + side * 1.35;
      buildings.push([x, y, 0.25, 0.25, 4.6]);
      for (let i = 0; i < 190; i++) sample(x, y, random() * 4.6, 0.9);
      for (let i = 0; i < 700; i++) {
        const a = random() * TAU,
          h = random() * 2 - 1;
        const radius = Math.sqrt(1 - h * h) * Math.sqrt(random()) * 1.55;
        sample(x + radius * Math.cos(a), y + radius * Math.sin(a), 4.3 + h * 1.86, 0.86, 1.55);
      }
    }
    // Scan bands along the facades and window reveals.
    for (const [x, w, h] of [
      [-15.35, 6.6, 7.2],
      [-8.35, 8.4, 10.4],
      [0.65, 6.7, 6.8],
    ]) {
      const y = kerb + side * (3.25 + random());
      buildings.push([x + w / 2, y + side * 2.5, w, 5, h]);
      for (let i = 0; i < 3700; i++) {
        const front = i % 4 !== 0;
        const u = random() * (front ? w : 5);
        const z = Math.round(random() * h * 5) / 5;
        if (u % 2.1 < 1.46 && (h - z) % 3.1 > 1 && (h - z) % 3.1 < 2.8 && random() < 0.94) continue;
        sample(x + (front ? u : 0), y + (front ? 0 : side * u), z, front ? 0.66 : 0.9);
      }
    }
  }
  for (let i = 0; i < 2200; i++) {
    const x = 7.6 - random() * 23.2;
    const y = [-5.7, -2.02, -1.78, 1.9][i % 4];
    if (i % 4 === 0 || i % 4 === 3) if (Math.abs(x) % 4 > 1.8) continue;
    sample(x, y, 0, 0.7, 1);
  }
  for (const x of [5.1, 15.2]) {
    for (let y = -9; y < 5.4; y += 0.92)
      for (let i = 0; i < 65; i++) sample(x + random() * 1.7, y + random() * 0.42, 0, 0.46, 1);
  }

  // Distances along a ray in the horizontal plane. Clip against the vertical
  // span of each solid separately for each laser elevation.
  const height = 2;
  const bins = 960;
  const channels = [
    2.8, 3.35, 3.95, 4.6, 5.4, 6.4, 7.6, 9, 10.65, 12.6, 15, 18, 22, 28, 36, 48, 70, 100,
  ];
  const directions = Array.from({ length: bins }, (_, i) => [
    Math.cos((i * TAU) / bins),
    Math.sin((i * TAU) / bins),
  ]);

  function solid(x, y, angle, length, width, base, top, owner = null) {
    const c = Math.cos(angle),
      s = Math.sin(angle);
    return { c, s, u: x * c + y * s, v: -x * s + y * c, l: length / 2, w: width / 2, base, top, owner };
  }

  function scan(vehicles, street) {
    const solids = [...street];
    const tracks = vehicles.map((path) => ({ path, hits: 0 }));
    for (const track of tracks) {
      const [x, y, a] = track.path(0);
      // The chassis and narrower cabin are opaque, including their roofs.
      solids.push(solid(x, y, a, 4.35, 1.88, 0.12, 0.87, track));
      solids.push(
        solid(x - 0.23 * Math.cos(a), y - 0.23 * Math.sin(a), a, 2.38, 1.64, 0.87, 1.57, track),
      );
    }
    const points = [];
    const rays = [];
    for (let i = 0; i < bins; i++) {
      const [dx, dy] = directions[i];
      const ranges = channels.slice();
      const nearest = new Array(channels.length).fill(null);
      for (const box of solids) {
        const du = dx * box.c + dy * box.s || 1e-12;
        const dv = dy * box.c - dx * box.s || 1e-12;
        const u0 = (box.u - box.l) / du,
          u1 = (box.u + box.l) / du;
        const v0 = (box.v - box.w) / dv,
          v1 = (box.v + box.w) / dv;
        const enter = Math.max(0, Math.min(u0, u1), Math.min(v0, v1));
        const exit = Math.min(Math.max(u0, u1), Math.max(v0, v1));
        if (enter > exit || enter > 23) continue;
        // z(r) = height * (1 - r / groundRange). A beam may clear
        // a nearer roof and strike a different object farther away.
        for (let k = 0; k < channels.length; k++) {
          const r = Math.max(enter, channels[k] * (1 - box.top / height));
          if (r >= ranges[k] || r > exit || r > channels[k] * (1 - box.base / height)) continue;
          ranges[k] = r;
          nearest[k] = box;
        }
      }
      for (let k = 0; k < channels.length; k++) {
        const r = ranges[k],
          box = nearest[k];
        if (r > 23) continue;
        const car = box?.owner;
        if (car) {
          // Fewer azimuth samples at close range keep individual returns legible.
          if (i % Math.max(1, Math.round(17 / r)) !== 0) continue;
          car.hits++;
        }
        // Keep the road and facades sparse so individual scan lines are legible.
        else if (i % (box ? 6 : Math.max(1, Math.round(30 / r))) !== 0) continue;
        const noise = Math.sin(i * 81.3 + k * 137.1) * 0.026;
        points.push([
          (r + noise) * dx,
          (r + noise) * dy,
          height * (1 - r / channels[k]),
          i,
          car ? 1 : 0,
        ]);
      }
      const k = 11,
        r = ranges[k];
      rays.push([dx * r, dy * r, height * (1 - r / channels[k])]);
    }
    return { tracks, points, rays };
  }
  function pose([x, y, heading]) {
    const c = Math.cos(heading),
      s = Math.sin(heading);
    return (u, v, z = 0) => [x + u * c - v * s, y + u * s + v * c, z];
  }
  function detection(path, strength) {
    const base = path(0);
    const local = pose(base);
    const visible = fade(...project(...local(0, 0, 0.85)));
    if (!visible) return;
    // Show raw returns at the edge, then the track and its forecast.
    const distance = Math.hypot(base[0], base[1]);
    const alpha = visible * strength * unit((19 - distance) / 3);
    const confidence = unit((16 - distance) / 3);
    // Forecast in the current sensor frame, sampled at equal time intervals.
    for (let k = 1; k <= 13; k++) {
      const [x, y, angle] = path(k * 0.125);
      const p = [x + 2.35 * Math.cos(angle), y + 2.35 * Math.sin(angle), 0.1];
      spot(p, 2.1 - 0.055 * k, orange, confidence * alpha * fade(...project(...p)) * (1 - 0.043 * k));
    }
    const corners = (z) =>
      [
        [-2.35, -1.1],
        [2.35, -1.1],
        [2.35, 1.1],
        [-2.35, 1.1],
        [-2.35, -1.1],
      ].map(([u, v]) => local(u, v, z));
    const top = corners(1.92),
      bottom = corners(0.03);
    stroke(bottom, gray, 1, alpha * 0.52);
    for (let i = 0; i < 4; i++) stroke([top[i], bottom[i]], gray, 1, alpha * 0.7);
    stroke(top, gray, 1.25, alpha * 0.88);
  }

  function ego() {
    const body = [
      [-2.22, -0.92],
      [-2.1, -1.03],
      [1.92, -1.03],
      [2.22, -0.84],
      [2.22, 0.84],
      [1.92, 1.03],
      [-2.1, 1.03],
      [-2.22, 0.92],
    ];
    const roof = [
      [-1.28, -0.74],
      [0.34, -0.74],
      [0.34, 0.74],
      [-1.28, 0.74],
    ];
    const face = (pts, color, alpha = 1) => stroke(pts, color, 1, alpha, true);
    const level = (poly, z) => poly.map(([x, y]) => [x, y, z]);
    face(level(body, 0.04), ink, 0.24);
    for (const x of [-1.4, 1.4]) for (const y of [-0.93, 0.93]) spot([x, y, 0.34], 5, ink, 1);
    face(
      [
        [-2.22, 0.94, 0.18],
        [2.2, 0.94, 0.18],
        [2.2, 0.94, 0.94],
        [-2.22, 0.94, 0.94],
      ],
      '#b2320c',
    );
    face(
      [
        [-2.22, -0.92, 0.2],
        [-2.22, 0.96, 0.2],
        [-2.22, 0.96, 0.94],
        [-2.22, -0.92, 0.94],
      ],
      '#dd3904',
    );
    face(level(body, 0.93), orange);
    face(
      [
        [-1.9, -0.9, 0.94],
        [-1.9, 0.9, 0.94],
        [-1.28, 0.74, 1.6],
        [-1.28, -0.74, 1.6],
      ],
      ink,
    );
    face(
      [
        [-1.9, 0.9, 0.94],
        [1.52, 0.9, 0.94],
        [0.34, 0.74, 1.6],
        [-1.28, 0.74, 1.6],
      ],
      ink,
    );
    stroke(
      [
        [-0.34, 0.9, 0.93],
        [-0.34, 0.74, 1.6],
      ],
      orange,
      1.7,
      1,
    );
    face(
      [
        [1.72, -0.9, 0.94],
        [1.72, 0.9, 0.94],
        [0.34, 0.74, 1.6],
        [0.34, -0.74, 1.6],
      ],
      ink,
    );
    face(level(roof, 1.6), '#ff6022');
    for (const y of [-0.86, 0.42])
      stroke(
        [
          [-2.23, y, 0.73],
          [-2.23, y + 0.44, 0.73],
        ],
        '#fff',
        1.7,
        0.95,
      );
    for (const x of [-1.4, 1.4]) {
      spot([x, 1.01, 0.31], 4.6, ink, 1);
      spot([x, 1.02, 0.31], 2.1, '#eee', 1);
    }
    spot([0, 0, 1.82], 6, ink, 1);
    spot([0, 0, 1.96], 4.6, '#fff', 1);
    spot([0, 0, 2], 2.65, orange, 1);
  }
  // Constant-radius turn from the outer lane into a side street.
  function turn(s, crossing) {
    const radius = 5.25;
    const arc = (radius * Math.PI) / 2;
    const x = crossing - 1.6 - radius;
    if (s < 0) return [x + s, 3.8, 0];
    if (s > arc) return [x + radius, 3.8 + radius + s - arc, Math.PI / 2];
    const a = s / radius;
    return [x + radius * Math.sin(a), 3.8 + radius * (1 - Math.cos(a)), a];
  }
  window.draw = (t) => {
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, 600, 440);
    const angle = t * TAU * 2 - 0.23;
    // A five-second loop. The ego car advances 30 m and oncoming traffic
    // moves 60 m relative to it. Each path takes lookahead time in seconds.
    const vehicles = [];
    for (let i = -1; i <= 3; i++) {
      for (const [offset, y] of [
        [5, -3.8],
        [-6, -7.6],
      ]) {
        const x = offset + 30 * i - 60 * t;
        if (Math.abs(x) < 25) vehicles.push((dt) => [x - 6 * dt, y, Math.PI]);
      }
    }
    vehicles.push((dt) => [
      11 + 1.4 * Math.sin(t * TAU) + (6 + ((1.4 * TAU) / 5) * Math.cos(t * TAU)) * dt,
      0,
      0,
    ]);
    for (let i = -3; i <= 1; i++)
      vehicles.push((dt) => turn(47 * (t + i) + 9.4 * dt, 11 - 30 * (t + i)));
    // The pre-built gray map does not depend on the current scan.
    ctx.fillStyle = gray;
    for (const [wx, y, z, a, d] of map) {
      for (let block = -1; block <= 2; block++) {
        const x = wx + 30 * (block - t);
        if (Math.abs(x) > 28) continue;
        const [u, v] = project(x, y, z);
        const f = fade(u, v);
        if (!f) continue;
        ctx.globalAlpha = a * f * (y > 6 && z > 1 ? 0.56 : 1);
        ctx.fillRect(u, v, d, d);
      }
    }
    const street = [];
    for (const [x, y, length, width, top] of buildings) {
      for (let block = -1; block <= 2; block++) {
        const cx = x + 30 * (block - t);
        if (Math.abs(cx) < 28) street.push(solid(cx, y, 0, length, width, 0, top));
      }
    }
    const { tracks, points, rays } = scan(vehicles, street);
    const head = (Math.round((angle / TAU) * bins) + bins) % bins;
    // Display a slowed sweep, ending each sample at an actual intersection.
    for (let i = 0; i < 68; i++) {
      const end = rays[(head - i + bins) % bins];
      const alpha = fade(...project(...end)) * (1 - i / 68);
      stroke([[0, 0, height], end], orange, i === 0 ? 1.15 : 0.66, alpha * (i === 0 ? 0.8 : 0.11));
    }
    for (const { path, hits } of tracks) if (hits >= 4) detection(path, unit(hits / 28));
    ctx.fillStyle = orange;
    for (const [x, y, z, bin, car] of points) {
      const [u, v] = project(x, y, z);
      const age = ((head - bin + bins) % bins) / bins;
      const flash = unit(1 - age * 10);
      const size = car ? 1.48 : 1.28;
      ctx.globalAlpha = fade(u, v) * (car ? 0.84 + 0.16 * flash : 0.38 + 0.62 * flash);
      ctx.fillRect(u - size / 2, v - size / 2, size, size);
    }
    ego();
    // Soften the edges as detections enter or leave the viewport.
    ctx.globalAlpha = 1;
    for (const [x, y] of [
      [600, 0],
      [0, 440],
    ]) {
      const vignette = ctx.createLinearGradient(0, 0, x, y);
      vignette.addColorStop(0, 'white');
      vignette.addColorStop(0.075, 'rgba(255,255,255,0)');
      vignette.addColorStop(0.925, 'rgba(255,255,255,0)');
      vignette.addColorStop(1, 'white');
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, 600, 440);
    }
    return canvas.toDataURL().split(',')[1];
  };
}
