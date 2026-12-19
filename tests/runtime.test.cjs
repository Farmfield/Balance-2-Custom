const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'app.json'), 'utf8'));
const pkg = require('../package.json');
const runtime = fs.readFileSync(path.join(root, 'watchface/index.js'), 'utf8');
const catalogue = require('../scripts/device-catalogue.cjs');
const CHARS = ' 0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ.:%-';

function sandbox(width, settings = {}, initialScreen = 1, initialFile = null) {
  const widgets = [], listeners = [];
  let screen = initialScreen, fileData = initialFile;
  const ids = new Proxy({}, { get: (_, key) => key });
  const editSettings = settings;
  function createWidget(type, props) {
    const w = {
      widgetType: type, ...props,
      setProperty(key, value) { if (key === 'MORE') Object.assign(this, value); else this[key] = value },
      getProperty(key) {
        if (key === 'CURRENT_TYPE') return editSettings[props.edit_id] !== undefined ? editSettings[props.edit_id] : props.default_type;
        if (key === 'TEXT') return '21';
        if (key === 'MORE') return { text: '21' };
        return undefined;
      },
      addEventListener(event, cb) { this.events = this.events || {}; this.events[event] = cb }
    };
    widgets.push(w);
    return w;
  }
  const values = { BATTERY: 78, STEP: 8496, DISTANCE: 6400, CALORIE: 1234 };
  function sensor(name) {
    const s = {
      event: { CHANGE: 'CHANGE', LAST: 'LAST', MINUTEEND: 'MINUTE' },
      addEventListener(event, cb) { listeners.push([s, event, cb]) },
      removeEventListener(event, cb) { const i = listeners.findIndex(l => l[0] === s && l[2] === cb); if (i >= 0) listeners.splice(i, 1) },
      init() {}, uninit() {}
    };
    if (name === 'TIME') Object.assign(s, { hour: 10, minute: 9, week: 5, day: 27, month: 11, utc: 1797696000000 });
    else if (name === 'HEART') s.last = 56;
    else if (name === 'WEATHER') s.getForecastWeather = () => ({ forecastData: { data: [{ index: 0, low: 19, high: 26 }] }, tideData: { data: [{ sunrise: { hour: 7, minute: 12 }, sunset: { hour: 15, minute: 42 } }] } });
    else if (name === 'WORLD_CLOCK') { s.getWorldClockCountInfo = () => 1; s.getWorldClockInfo = () => ({ hour: 4, minute: 9 }) }
    else Object.defineProperty(s, 'current', { get: () => values[name] });
    return s;
  }
  const hmUI = {
    widget: ids, prop: ids, show_level: { ONLY_NORMAL: 1, ONLY_AOD: 2, ONLY_EDIT: 4 }, align: ids, data_type: ids,
    createWidget, getTextLayout: (text) => ({ width: text.length * 16 })
  };
  const hmSensor = { id: ids, event: { CHANGE: 'CHANGE', LAST: 'LAST', MINUTEEND: 'MINUTE' }, createSensor: sensor };
  const hmSetting = { getScreenType: () => screen, screen_type: { WATCHFACE: 1, AOD: 2 }, getDeviceInfo: () => ({ width, height: width, screenShape: 1 }) };
  const hmFS = {
    O_RDONLY: 1, O_WRONLY: 2, O_CREAT: 4, O_TRUNC: 8,
    open() { return 7 }, close() {},
    read(fd, buffer) { if (!fileData) return -1; const bytes = new Uint8Array(buffer); for (let i = 0; i < fileData.length; i++) bytes[i] = fileData.charCodeAt(i); return fileData.length },
    write(fd, buffer) { const bytes = new Uint8Array(buffer); let out = ''; for (let i = 0; i < bytes.length && bytes[i]; i++) out += String.fromCharCode(bytes[i]); fileData = out; return 512 }
  };
  let face;
  vm.runInNewContext(runtime, { WatchFace: def => { face = def }, hmUI, hmSensor, hmSetting, hmFS, Date, Math, JSON, Map, Array, Object, String, Number, isFinite, parseInt });
  face.build();
  const delegate = widgets.find(w => w.resume_call);
  const textOf = slot => {
    const angleOf = w => Math.atan2(w.x + w.w / 2 - 240, -(w.y + w.h / 2 - 240)) * 180 / Math.PI;
    return widgets.filter(w => w.src && w.src.startsWith('rim/') && w.show_level === 1 && w.VISIBLE !== false && (w.src.includes('/label/') || w.src.includes('/value/')))
      .map(w => { const a = angleOf(w), d = ((a - slot * 60 + 540) % 360) - 180; return { c: CHARS[parseInt(path.basename(w.src))], d }; })
      .filter(o => !isNaN(o.d) && Math.abs(o.d) < 31)
      .sort((p, q) => slot >= 2 && slot <= 4 ? q.d - p.d : p.d - q.d)
      .map(o => o.c).join('');
  };
  return {
    widgets, listeners, face, delegate, editSettings, textOf,
    setScreen(s) { screen = s },
    trigger(name, event) { listeners.filter(l => l[1] === event).forEach(l => l[2]()) },
    get fileData() { return fileData }, set fileData(v) { fileData = v }
  };
}

test('manifest declares the registered identity and three native-resolution targets', () => {
  assert.equal(manifest.app.appType, 'watchface');
  assert.equal(manifest.app.appId, 1138581);
  assert.equal(manifest.app.appName, 'Balance 2.1');
  assert.deepEqual(manifest.app.version, { code: 13, name: '1.1.0' });
  assert.equal(manifest.app.version.name, pkg.version);
  assert.deepEqual(Object.keys(manifest.targets), ['r480', 'r466', 'r454']);
  for (const [name, target] of Object.entries(catalogue.TARGETS)) {
    assert.equal(manifest.targets[name].designWidth, target.designWidth);
    assert.deepEqual(manifest.targets[name].platforms, catalogue.platformsFor(name));
  }
  const sources = Object.values(manifest.targets).flatMap(t => t.platforms.map(p => p.deviceSource));
  for (const required of [9568512, 9572611, 8519936, 11141376, 11145472, 418, 8192256, 10944768, 10948867, 10813697, 8126720]) assert.ok(sources.includes(required));
  assert.equal(new Set(sources).size, sources.length);
});

test('runtime keeps layered artwork, companion fields and Infocal-style editor settings', () => {
  assert.match(runtime, /\/\/ GENERATED_DESIGN/);
  assert.match(runtime, /layers\/base-/);
  assert.match(runtime, /layers\/contours-/);
  assert.match(runtime, /'value\/'\+mainColour/);
  assert.match(runtime, /WATCHFACE_EDIT_GROUP/);
  assert.match(runtime, /select_list/);
  assert.match(runtime, /getDeviceInfo/);
  assert.match(runtime, /FIELD_COUNT = 12/);
  assert.match(runtime, /100904|500000|100700/);
  assert.match(runtime, /heart\.last/);
  assert.match(runtime, /WEATHER_CURRENT/);
  assert.match(runtime, /balance21-aod\.bin/);
});

test('committed assets exist for every resolution and option', () => {
  for (const name of ['r480', 'r466', 'r454']) {
    const dir = path.join(root, 'assets', name);
    for (const f of ['layers/base-0.png', 'layers/base-20.png', 'layers/contours-0.png', 'layers/contours-20.png', 'weather-frames/000.png', 'weather-frames/100.png',
      'rim/label/40.png', 'rim/aod/40.png', 'rim/value/0/40.png', 'rim/value/20/40.png', 'edit/background.png', 'edit/row-5-11.png', 'edit/row-9-1.png', 'edit/select-9.png', 'edit/unselect-9.png',
      'preview.png', 'icon.png']) {
      assert.ok(fs.existsSync(path.join(dir, f)), name + '/' + f);
    }
    assert.equal(fs.readdirSync(path.join(dir, 'edit')).filter(f => /^row-/.test(f)).length, 6 * 12 + 21 + 21 + 2 + 2);
  }
  assert.equal(fs.readdirSync(path.join(root, 'assets/r480/layers')).length, 42);
});

test('default slots show date, world time, distance, battery, steps and next sun event', () => {
  const s = sandbox(480);
  assert.ok(s.widgets.find(w => w.src === 'layers/base-0.png'));
  assert.equal(s.widgets.find(w => w.src === 'layers/contours-0.png').VISIBLE, true);
  assert.equal(s.textOf(0), 'FRI 27 NOV');
  assert.equal(s.textOf(1), 'EST. 04:09');
  assert.equal(s.textOf(2), 'DIST 6.4 KM');
  assert.equal(s.textOf(3), 'BATT 78%');
  assert.equal(s.textOf(4), 'STEPS 8496');
  assert.equal(s.textOf(5), 'SET 15:42');
  assert.equal(s.widgets.find(w => w.image_length === 101).image_array.length, 101);
  assert.equal(s.widgets.some(w => w.text === '56' && w.font_array), true);
});

test('each edge slot can show any complication or be left empty', () => {
  const settings = {};
  const s = sandbox(480, settings);
  const groups = s.widgets.filter(w => w.widgetType === 'WATCHFACE_EDIT_GROUP');
  assert.deepEqual(groups.map(g => g.edit_id), [201, 202, 203, 204, 205, 206, 307, 308, 310, 501]);
  assert.equal(groups.filter(g => g.select_list).length, 6, 'the six field rows open native lists');
  // slot0 -> Heart rate (7), slot1 -> Temperature (8), slot2 -> Empty (11), slot3 -> Calories (6), slot4 -> Sunrise (9), slot5 -> Sunset (10)
  settings[201] = 100100 + 7; settings[202] = 100100 + 100 + 8; settings[203] = 100100 + 200 + 11;
  settings[204] = 100100 + 300 + 6; settings[205] = 100100 + 400 + 9; settings[206] = 100100 + 500 + 10;
  s.delegate.resume_call();
  assert.equal(s.textOf(0), 'HR 56');
  assert.equal(s.textOf(1), 'TEMP 21C');
  assert.equal(s.textOf(2), '');
  assert.equal(s.textOf(3), 'CAL 1234');
  assert.equal(s.textOf(4), 'RISE 07:12');
  assert.equal(s.textOf(5), 'SET 15:42');
  // back to defaults
  for (let i = 0; i < 6; i++) settings[201 + i] = 100100 + i * 100 + i;
  s.delegate.resume_call();
  assert.equal(s.textOf(0), 'FRI 27 NOV');
  assert.equal(s.textOf(2), 'DIST 6.4 KM');
});

test('settings change layers, height lines and rim value colours', () => {
  const settings = {};
  const s = sandbox(480, settings);
  const base = s.widgets.find(w => w.src === 'layers/base-0.png');
  const contours = s.widgets.find(w => w.src === 'layers/contours-0.png');
  settings[307] = 100920; // main -> Orange (index 7 = 100707)
  settings[307] = 100707; settings[308] = 100721; settings[310] = 500000;
  s.delegate.resume_call();
  assert.equal(base.src, 'layers/base-7.png');
  assert.equal(contours.src, 'layers/contours-1.png');
  assert.equal(contours.VISIBLE, false);
  const valueRim = s.widgets.filter(w => (w.src || '').startsWith('rim/value/7/') && w.show_level === 1);
  assert.ok(valueRim.length > 0 && valueRim.some(w => w.VISIBLE !== false));
  settings[307] = 100700; settings[308] = 100720; settings[310] = 500001;
  s.delegate.resume_call();
  assert.equal(base.src, 'layers/base-0.png');
  assert.equal(contours.VISIBLE, true);
});

test('466 and 454 screens scale widget geometry to native pixels', () => {
  for (const width of [466, 454]) {
    const s = sandbox(width);
    const tap = s.widgets.find(w => w.widgetType === 'IMG_CLICK');
    assert.equal(tap.w, Math.round(270 * width / 480));
    assert.equal(tap.h, Math.round(110 * width / 480));
    assert.equal(tap.x, Math.round(105 * width / 480));
    assert.equal(s.widgets.find(w => w.widgetType === 'FILL_RECT').w, width);
    const glyph = s.widgets.find(w => (w.src || '').startsWith('rim/value/0/1.png'));
    assert.equal(glyph.w, Math.round(32 * width / 480));
    assert.equal(glyph.center_x, Math.round(16 * width / 480));
    const edit = s.widgets.find(w => w.widgetType === 'WATCHFACE_EDIT_GROUP');
    assert.equal(edit.y, Math.round(110 * width / 480));
    assert.equal(edit.h, Math.round(24 * width / 480));
  }
});

test('Full AOD restores the snapshot of the configured edge fields and Time AOD stays lean', () => {
  const payload = JSON.stringify({ version: 1, fields: ['FRI 27 NOV', 'EST. 04:09', 'HR 56', 'BATT 78%', 'STEPS 8496', 'SET 15:42'] });
  const settings = { 501: 100901 };
  const cold = sandbox(480, settings, 2, payload);
  const coldRim = cold.widgets.filter(w => (w.src || '').startsWith('rim/aod/') && w.show_level === 2);
  assert.ok(coldRim.some(w => w.VISIBLE !== false));
  assert.ok(cold.widgets.some(w => w.src === 'aod-ticks.png' && w.VISIBLE !== false));
  const s = sandbox(480, settings);
  s.delegate.resume_call();
  s.delegate.pause_call();
  assert.match(s.fileData, /"fields":\["FRI 27 NOV","EST\. 04:09","DIST 6\.4 KM"/);
  s.setScreen(2); s.delegate.resume_call();
  const aodRim = s.widgets.filter(w => (w.src || '').startsWith('rim/aod/') && w.show_level === 2);
  assert.ok(aodRim.some(w => w.VISIBLE !== false));
  settings[501] = 100900; s.setScreen(1); s.delegate.resume_call(); s.setScreen(2); s.delegate.resume_call();
  assert.equal(s.widgets.find(w => w.src === 'aod-ticks.png').VISIBLE, false);
  assert.equal(aodRim.every(w => w.VISIBLE === false), true);
});
