const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
ctx.scale(3, 3);
function render(showCars) {
  let seed = 92;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  ctx.clearRect(0, 0, 600, 440);
  const style = getComputedStyle(canvas);
  const ink = style.color,
    red = style.getPropertyValue('--orange').trim();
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
  if (showCars) {
    for (const [x, y] of [
      [-9, 1.5],
      [1, -1.6],
      [11, 4.2],
      [-15, -4.2],
      [15, -1.6],
    ]) {
      for (let i = 0; i < 1650; i++) {
        const u = (rand() - 0.5) * 4.3,
          v = (rand() - 0.5) * 1.95;
        let z = 0.86 + 0.72 * Math.min(1, Math.max(0, (1.74 - Math.abs(u)) * 1.6));
        const side = rand() < 0.52;
        if (side) z *= rand();
        if (side && z > 1 && z < 1.46 && Math.abs(u) > 0.09) continue;
        dot(x + u, y + (side ? Math.sign(v) * 0.94 : v), z, 0.99, 1.28, red);
      }
    }
  }
}
const toggle = document.querySelector('#remove-cars');
const redraw = () => render(!toggle.checked);
toggle.addEventListener('change', redraw);
document.addEventListener('themechange', redraw);
redraw();
