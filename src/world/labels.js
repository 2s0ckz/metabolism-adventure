import * as THREE from 'three';

/**
 * Draws text onto a canvas and returns a Sprite that always faces the camera.
 * opts: { fontSize, color, bg, border, padding, scale, maxWidth, sub }
 */
// Signs are drawn at twice the size they are displayed at (and shown at half
// scale) so the text stays crisp when you stand right in front of it.
const SS = 2;

export function makeLabel(text, opts = {}) {
  const fontSize = (opts.fontSize ?? 48) * SS;
  const subSize = Math.round(fontSize * 0.6);
  const padding = (opts.padding ?? 24) * SS;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const font = `700 ${fontSize}px "Segoe UI", system-ui, sans-serif`;
  const subFont = `500 ${subSize}px "Segoe UI", system-ui, sans-serif`;

  ctx.font = font;
  const maxWidth = (opts.maxWidth ?? 900) * SS;
  const lines = wrap(ctx, text, maxWidth);
  ctx.font = subFont;
  const subLines = opts.sub ? wrap(ctx, opts.sub, maxWidth) : [];

  ctx.font = font;
  let w = Math.max(...lines.map((l) => ctx.measureText(l).width));
  ctx.font = subFont;
  if (subLines.length) w = Math.max(w, ...subLines.map((l) => ctx.measureText(l).width));
  const lineH = fontSize * 1.2;
  const subH = subSize * 1.25;
  const h = lines.length * lineH + subLines.length * subH + (subLines.length ? 8 : 0);

  canvas.width = Math.ceil(w + padding * 2);
  canvas.height = Math.ceil(h + padding * 2);

  // background
  const r = 18 * SS;
  ctx.fillStyle = opts.bg ?? 'rgba(20, 26, 34, 0.86)';
  roundRect(ctx, 2 * SS, 2 * SS, canvas.width - 4 * SS, canvas.height - 4 * SS, r);
  ctx.fill();
  if (opts.border) {
    ctx.strokeStyle = opts.border;
    ctx.lineWidth = 6 * SS;
    roundRect(ctx, 4 * SS, 4 * SS, canvas.width - 8 * SS, canvas.height - 8 * SS, r);
    ctx.stroke();
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = opts.color ?? '#ffffff';
  ctx.font = font;
  let y = padding + lineH / 2;
  for (const l of lines) { ctx.fillText(l, canvas.width / 2, y); y += lineH; }
  ctx.font = subFont;
  ctx.fillStyle = opts.subColor ?? '#c9d3df';
  y += subLines.length ? 8 : 0;
  for (const l of subLines) { ctx.fillText(l, canvas.width / 2, y); y += subH; }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 16;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  const material = new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false });
  const sprite = new THREE.Sprite(material);
  const scale = (opts.scale ?? 0.012) / SS;
  sprite.scale.set(canvas.width * scale, canvas.height * scale, 1);
  sprite.userData.canvasSize = { w: canvas.width, h: canvas.height };
  return sprite;
}

function wrap(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
