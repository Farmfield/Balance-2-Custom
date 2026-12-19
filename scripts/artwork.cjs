// Balance 2 Custom artwork generator (480 reference resolution).
// Builds the layered artwork used by the runtime settings:
//   layers/base-<main>.png       panels, ticks, diagonals, graphs, heart label
//   layers/contours-<accent>.png height lines in each accent colour
//   rim/value/<main>/*.png       edge complication value glyphs
//   rim/label/*.png, rim/aod/*   white labels and AOD glyphs
//   weather-frames/*.png         transparent native WEATHER_CURRENT dot frames
//   edit/*                       native editor rows for AOD, complications, height lines, colours
// Requires: sharp and opentype.js plus the Windows Bahnschrift font (C:/Windows/Fonts/bahnschrift.ttf).
// Committed outputs live in assets/r480; run scripts/build-resolution-assets.cjs afterwards for r466/r454.
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const ot = require('opentype.js');

const project = path.resolve(__dirname, '..');
const out = path.join(project, 'assets/r480');
const maskFile = path.join(project, 'source/contours-mask.png');

const STANDARD = [
  ['Teal', '217785'], ['Turquoise', '2cbfae'], ['Mint', '5acb99'], ['Green', '50b65b'],
  ['Lime', '96bd3f'], ['Yellow', 'e5cc43'], ['Gold', 'e5a43c'], ['Orange', 'ff6b2c'],
  ['Coral', 'ef6351'], ['Red', 'e84444'], ['Crimson', 'cb3b60'], ['Rose', 'df548d'],
  ['Pink', 'e375bb'], ['Magenta', 'cb4cc7'], ['Purple', '9d60d7'], ['Violet', '785ed7'],
  ['Indigo', '5b6dd6'], ['Blue', '438edb'], ['Sky', '4fb7df'], ['Cyan', '39c7d4']
];
const MAIN_COLOURS = [['Original blue', '8ec5dd']].concat(STANDARD);
const ACCENT_COLOURS = [['Original teal', '4f6e71']].concat(STANDARD);

const fontBytes = fs.readFileSync('C:/Windows/Fonts/bahnschrift.ttf');
const font = ot.parse(fontBytes.buffer.slice(fontBytes.byteOffset, fontBytes.byteOffset + fontBytes.byteLength));
const chars = ' 0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ.:%-';
const point = (r, a) => [240 + r * Math.sin(a * Math.PI / 180), 240 - r * Math.cos(a * Math.PI / 180)];
const arc = (r, a, b, stroke, width, extra = '') => `<path d="M${point(r,a)} A${r} ${r} 0 0 1 ${point(r,b)}" fill="none" stroke="${stroke}" stroke-width="${width}" ${extra}/>`;
const svgDoc = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${body}</svg>`;
const hexRgb = hex => hex.replace('#', '').match(/../g).map(v => parseInt(v, 16));
const rgbHex = rgb => rgb.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');

function hsl(rgb) {
  const [r, g, b] = rgb.map(v => v / 255), hi = Math.max(r, g, b), lo = Math.min(r, g, b), d = hi - lo, l = (hi + lo) / 2;
  let h = 0, s = 0;
  if (d) { s = d / (1 - Math.abs(2 * l - 1)); h = hi === r ? ((g - b) / d) % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h / 6 + 1) % 1; }
  return [h, s, l];
}
function fromHsl([h, s, l]) {
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h * 6) % 2 - 1)), m = l - c / 2;
  const ch = h < 1 / 6 ? [c, x, 0] : h < 2 / 6 ? [x, c, 0] : h < 3 / 6 ? [0, c, x] : h < 4 / 6 ? [0, x, c] : h < 5 / 6 ? [x, 0, c] : [c, 0, x];
  return ch.map(v => Math.max(0, Math.min(255, Math.round((v + m) * 255))));
}

// Panel band colour: a dark, desaturated shade of the selected main colour.
// The original #263e47 is kept exactly for the default blue.
function panelColour(mainHex, index) {
  if (index === 0) return '263e47';
  const [h, s, l] = hsl(hexRgb(mainHex));
  return rgbHex(fromHsl([h, Math.max(0.02, Math.min(1, s * 0.42)), Math.max(0.06, Math.min(1, l * 0.30))]));
}
// Height line colour: same hue shift Classic uses for its contour palette.
function contourColour(accentHex, index) {
  if (index === 0) return '4f6e71';
  const reference = hsl([41, 149, 166]), source = hsl([66, 92, 94]), target = hsl(hexRgb(accentHex));
  const tint = fromHsl([(source[0] + target[0] - reference[0] + 1) % 1, Math.min(1, source[1] * target[1] / reference[1]), Math.min(1, source[2] * target[2] / reference[2])]);
  return rgbHex(tint.map(v => Math.min(255, v * 1.2)));
}

async function png(name, w, h, body) {
  const dest = path.join(out, name);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  await sharp(Buffer.from(svgDoc(w, h, body)), { density: 288 }).resize(w, h).png().toFile(dest);
}
function text(value, x, y, size, color, tracking = 0, weight = 0) {
  const p = new ot.Path();
  let advance = 0;
  for (const c of value) {
    const glyph = font.charToGlyph(c);
    p.extend(glyph.getPath(advance, 0, size));
    advance += glyph.advanceWidth * size / font.unitsPerEm + tracking;
  }
  const box = p.getBoundingBox();
  return `<path d="${p.toPathData(3)}" transform="translate(${x-(box.x1+box.x2)/2} ${y-(box.y1+box.y2)/2})" fill="${color}" ${weight ? `stroke="${color}" stroke-width="${weight}" stroke-linejoin="round"` : ''}/>`;
}

function baseBody(mainHex, index) {
  const panel = '#' + panelColour(mainHex, index);
  const main = '#' + mainHex;
  let body = '';
  for (let i = 0; i < 6; i++) body += arc(212, i * 60 - 22.3, i * 60 + 22.3, panel, 35, 'stroke-linecap="round"');
  for (let i = 0; i < 60; i++) {
    if ((i >= 12 && i <= 18) || (i >= 42 && i <= 48)) continue;
    if (i === 0 || i === 30) { const [x, y] = point(174, i * 6); body += `<circle cx="${x}" cy="${y}" r="6.5" fill="#eef4f8"/>`; continue; }
    const major = i % 5 === 0;
    body += `<path d="M${point(major ? 169 : 174, i * 6)}L${point(179, i * 6)}" stroke="${major ? '#eef4f8' : '#b6c3c8'}" stroke-width="${major ? 6.5 : 2.6}" opacity="${major ? .9 : .7}"/>`;
  }
  body += `<g fill="none" stroke="#94a0a6" stroke-width="2" opacity=".78"><path d="M139 136L181 183"/><path d="M341 136L299 183"/><path d="M139 350L181 302"/><path d="M341 350L299 302"/></g>`;
  for (const [a, b] of [[-44, 44], [136, 224]]) for (let i = 0; i < 16; i++) {
    const step = (b - a) / 16;
    body += arc(151, a + step * (i + .09), a + step * (i + .91), 'url(#graph)', 3.4);
  }
  body += `<path d="M211 315C205 307 196 313 200 319L211 330L222 319C226 313 217 307 211 315Z" transform="translate(0 6)" fill="#7e898f"/>`;
  body += text('HEART RATE', 240, 358, 18, '#919a9f', 1.3, .1);
  return { defs: `<defs><linearGradient id="graph" x1="135" y1="0" x2="345" y2="0" gradientUnits="userSpaceOnUse"><stop stop-color="${main}"/><stop offset="1" stop-color="#7e898f"/></linearGradient></defs>`, body };
}

async function recolourAlpha(sourceFile, hex) {
  const { data, info } = await sharp(sourceFile).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const rgb = hexRgb(hex);
  for (let i = 0; i < data.length; i += 4) { data[i] = rgb[0]; data[i + 1] = rgb[1]; data[i + 2] = rgb[2]; }
  return sharp(data, { raw: info }).png().toBuffer();
}

async function writeLayers() {
  fs.mkdirSync(path.join(out, 'layers'), { recursive: true });
  // Contour mask (white RGB, alpha = coverage) recoloured for each accent option.
  const mask = await sharp(maskFile).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < ACCENT_COLOURS.length; i++) {
    const rgb = hexRgb(contourColour(ACCENT_COLOURS[i][1], i));
    const data = Buffer.from(mask.data);
    for (let p = 0; p < data.length; p += 4) { data[p] = rgb[0]; data[p + 1] = rgb[1]; data[p + 2] = rgb[2]; }
    await sharp(data, { raw: mask.info }).png().toFile(path.join(out, `layers/contours-${i}.png`));
  }
  // Base layers for each main colour.
  for (let i = 0; i < MAIN_COLOURS.length; i++) {
    const { defs, body } = baseBody(MAIN_COLOURS[i][1], i);
    const src = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="480">${defs}${body}</svg>`;
    await sharp(Buffer.from(src), { density: 288 }).resize(480, 480).png().toFile(path.join(out, `layers/base-${i}.png`));
  }
}

async function writeGlyphs() {
  const edge = { size: 25.3, weight: 0.4048 };
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i];
    await png(`rim/label/${i}.png`, 32, 32, c === ' ' ? '' : text(c, 16, 16, edge.size, '#ffffff', 0, edge.weight));
    await png(`rim/aod/${i}.png`, 32, 32, c === ' ' ? '' : text(c, 16, 16, edge.size, '#858b8c', 0, edge.weight));
    for (let m = 0; m < MAIN_COLOURS.length; m++) {
      await png(`rim/value/${m}/${i}.png`, 32, 32, c === ' ' ? '' : text(c, 16, 16, edge.size, '#' + MAIN_COLOURS[m][1], 0, edge.weight));
    }
  }
}

async function writeWeatherFrames() {
  const crop = { x: 126, y: 80, w: 228, h: 65 };
  const dir = path.join(out, 'weather-frames');
  fs.mkdirSync(dir, { recursive: true });
  for (let i = 0; i <= 100; i++) {
    const [x, y] = point(151, -44 + .88 * i);
    const dot = `<circle cx="${(x - crop.x).toFixed(2)}" cy="${(y - crop.y).toFixed(2)}" r="6.3" fill="#f5f6f5" stroke="#000000" stroke-width="2.25"/>`;
    await sharp(Buffer.from(svgDoc(crop.w, crop.h, dot)), { density: 288 }).resize(crop.w, crop.h).png().toFile(path.join(dir, String(i).padStart(3, '0') + '.png'));
  }
}

async function writeMisc() {
  // Native AOD tick ring (Time and Full AOD share it).
  let ticks = '';
  for (let i = 0; i < 60; i++) {
    if ((i >= 12 && i <= 18) || (i >= 42 && i <= 48)) continue;
    if (i === 0 || i === 30) { const [x, y] = point(174, i * 6); ticks += `<circle cx="${x}" cy="${y}" r="6.5" fill="#858b8c"/>`; continue; }
    const major = i % 5 === 0;
    ticks += `<path d="M${point(major ? 169 : 174, i * 6)}L${point(179, i * 6)}" stroke="#858b8c" stroke-width="${major ? 6.5 : 2.6}"/>`;
  }
  await png('aod-ticks.png', 480, 480, ticks);
  await png('heart-dot.png', 17, 17, `<circle cx="8.5" cy="8.5" r="6.3" fill="#f5f6f5" stroke="#000000" stroke-width="2.25"/>`);
  await png('weather-tap.png', 270, 110, '');
}

// Infocal Z style editor: compact 24 px rows. The six edge slots open full-screen
// complication lists; colours, height lines and AOD cycle in place.
const FIELDS = ['Date', 'World time', 'Distance', 'Battery', 'Steps', 'Next sun event', 'Calories', 'Heart rate', 'Temperature', 'Sunrise', 'Sunset', 'Empty'];
const PREFIX = ['Top', 'Top right', 'Bottom right', 'Bottom', 'Bottom left', 'Top left'];
const EDIT = { height: 24, startY: 110, step: 24 };
const EDIT_ROWS = [
  ...PREFIX.map(p => ({ label: p, options: FIELDS.map(name => ({ name })), kind: 'field' })),
  { label: 'Main', options: MAIN_COLOURS.map(([name, hex]) => ({ name, hex })), kind: 'colour' },
  { label: 'Accent', options: ACCENT_COLOURS.map(([name, hex]) => ({ name, hex })), kind: 'colour' },
  { label: 'Height lines', options: [{ name: 'Off' }, { name: 'On' }], kind: 'check' },
  { label: 'AOD', options: [{ name: 'Time' }, { name: 'Full' }], kind: 'text' }
];

function editRowSvg(width, height, row, option, index) {
  const W = width, H = height;
  const label = row.kind === 'colour' ? `${row.label}: ${option.name}` : `${row.label}: ${option.name}`;
  let art = `<rect width="${W}" height="${H}" rx="6" fill="#10191b"/><text x="10" y="${H - 5}" font-family="Arial" font-size="21" fill="#f4f6f5">${label}</text>`;
  if (row.kind === 'colour') art += `<circle cx="${W - 19}" cy="14" r="8" fill="#${option.hex}"/>`;
  else if (row.kind === 'check') {
    art += `<rect x="${W - 29}" y="5" width="18" height="18" rx="2" fill="none" stroke="#f4f6f5" stroke-width="1.5"/>`;
    if (index === 1) art += `<path d="M${W - 26} 14l4 4 7-9" fill="none" stroke="#71bfca" stroke-width="2"/>`;
  }
  return art;
}

async function writeEditor() {
  const dir = path.join(out, 'edit');
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  await png('edit/background.png', 480, 480, '<rect width="480" height="480" fill="black"/><text x="240" y="58" text-anchor="middle" font-family="Arial" font-size="26" fill="#f4f6f5">Balance 2 Custom</text><text x="240" y="432" text-anchor="middle" font-family="Arial" font-size="17" fill="#93a6aa">Tap a row to change</text>');
  await png('edit/tip.png', 360, 32, '<rect width="360" height="32" fill="#000000"/>');
  const widths = [];
  for (let r = 0; r < EDIT_ROWS.length; r++) {
    const row = EDIT_ROWS[r], y = EDIT.startY + r * EDIT.step;
    const dy = Math.max(Math.abs(y - 240), Math.abs(y + EDIT.height - 240));
    const w = Math.min(360, Math.floor(2 * Math.sqrt(240 * 240 - dy * dy)) - 12);
    widths.push(w);
    for (let n = 0; n < row.options.length; n++) {
      await png(`edit/row-${r}-${n}.png`, w, EDIT.height, editRowSvg(w, EDIT.height, row, row.options[n], n));
    }
    await png(`edit/select-${r}.png`, w, EDIT.height, `<rect x="1.5" y="1.5" width="${w - 3}" height="${EDIT.height - 3}" rx="6" fill="none" stroke="#71bfca" stroke-width="2"/>`);
    await png(`edit/unselect-${r}.png`, w, EDIT.height, `<rect x="1" y="1" width="${w - 2}" height="${EDIT.height - 2}" rx="6" fill="none" stroke="#29464b" stroke-width="1"/>`);
  }
  EDIT.widths = widths;
}

async function main() {
  fs.mkdirSync(out, { recursive: true });
  await writeLayers();
  await writeGlyphs();
  await writeWeatherFrames();
  await writeMisc();
  await writeEditor();
  const meta = { chars, main: MAIN_COLOURS, accent: ACCENT_COLOURS, weatherCrop: { x: 126, y: 80, w: 228, h: 65 }, fields: FIELDS,
    edit: { height: EDIT.height, startY: EDIT.startY, step: EDIT.step, widths: EDIT.widths } };
  fs.writeFileSync(path.join(project, 'source/artwork-options.json'), JSON.stringify(meta, null, 2) + '\n');
  console.log(`Balance 2 Custom artwork generated in assets/r480 (${MAIN_COLOURS.length} main, ${ACCENT_COLOURS.length} accent).`);
}
if (require.main === module) main().catch(error => { console.error(error); process.exitCode = 1; });
module.exports = { MAIN_COLOURS, ACCENT_COLOURS, STANDARD, panelColour, contourColour };
