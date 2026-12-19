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

function sandbox({ width = 480, settings = {}, shared = true, installed = [], initialScreen = 1, fileStore = { timer: '', 'timer-state.json': '' } } = {}) {
  let now = 100000, tick = null, launched = [], fileData = null;
  const widgets = [], sensors = {}, ids = new Proxy({}, { get: (_, key) => key });
  class Sensor {
    getHours() { return 10 } getMinutes() { return 9 } getTime() { return now }
    getDay() { return 5 } getDate() { return 27 } getMonth() { return 11 }
    getCurrent() { const d = { Distance: 6400, Step: 8496, Battery: 78, Calorie: 1234 }[this.sname]; return d !== undefined ? d : 78 }
    getLast() { return 56 }
    getCount() { return 1 } getInfo() { return { hour: 4, minute: 9 } }
    getForecastWeather() { return { forecastData: { data: [{ index: 0, low: 19, high: 26 }] }, tideData: { data: [{ sunrise: { hour: 7, minute: 12 }, sunset: { hour: 15, minute: 42 } }] } } }
    onChange(fn) { this.change = fn } onLastChange(fn) { this.last = fn } onPerMinute(fn) { this.minute = fn }
    offChange() {} offLastChange() {}
  }
  let scene = initialScreen;
  const modules = {
    '@zos/ui': {
      widget: ids, show_level: ids, prop: ids, align: ids, event: ids, data_type: ids,
      createWidget(type, props) {
        const w = {
          widgetType: type, ...props,
          setProperty(key, v) { if (key === 'MORE') Object.assign(this, v); else this[key] = v; },
          getProperty(k) {
            if (k === 'TEXT') return this.text === '--' || !this.font_array ? '' : this.text;
            if (k === 'MORE') return { text: '21' };
            if (k === 'CURRENT_TYPE') return settings[this.edit_id] !== undefined ? settings[this.edit_id] : this.default_type;
            return undefined;
          },
          addEventListener(_, fn) { this.tap = fn }
        };
        widgets.push(w);
        return w;
      }
    },
    '@zos/app': { getScene: () => scene, SCENE_WATCHFACE: 1, SCENE_AOD: 2 },
    '@zos/router': {
      launchApp: p => { launched.push(p.appId); return true },
      getAppIdByName: name => installed.includes(name) ? (name === 'Health Overview' ? 1139582 : 1139772) : 0
    },
    '@zos/device': { getDeviceInfo: () => ({ width, height: width, screenShape: 1 }) },
    '@zos/fs': { O_RDONLY: 1, O_WRONLY: 2, O_CREAT: 4, O_TRUNC: 8, openSync: () => 3, closeSync() {}, readSync(o) { if (!fileData) return -1; const b = new Uint8Array(o.buffer); for (let i = 0; i < fileData.length; i++) b[i] = fileData.charCodeAt(i); return fileData.length }, writeSync(o) { const b = new Uint8Array(o.buffer); let s = ''; for (let i = 0; i < b.length && b[i]; i++) s += String.fromCharCode(b[i]); fileData = s; return 512 } },
    '@zos/sensor': new Proxy({}, { get: (_, n) => class extends Sensor { constructor() { super(); this.sname = n; sensors[n] = this } } }),
  };
  if (shared) modules['@zos/share-storage'] = {
    TypedStorage: class { getString(k) { return fileStore[k] || '' } },
    FileSystem: class { readFileSync(o) { return fileStore[o.path] || '' } }
  };
  let face;
  vm.runInNewContext(runtime, {
    __$$R$$__: n => { if (!(n in modules)) throw Error('no module ' + n); return modules[n] },
    WatchFace: w => { face = w }, Date: class extends Date { static now() { return now } },
    setInterval(fn) { tick = fn; return 1 }, clearInterval() { tick = null }, console
  });
  face.build();
  const delegate = widgets.find(w => w.resume_call);
  const textOf = slot => {
    const angleOf = w => Math.atan2(w.x + w.w / 2 - 240, -(w.y + w.h / 2 - 240)) * 180 / Math.PI;
    return widgets.filter(w => w.src && w.src.startsWith('rim/') && w.show_level === 'ONLY_NORMAL' && w.VISIBLE !== false)
      .map(w => { const a = angleOf(w), d = ((a - slot * 60 + 540) % 360) - 180; return { c: CHARS[parseInt(path.basename(w.src))], d }; })
      .filter(o => o.c !== undefined && !isNaN(o.d) && Math.abs(o.d) < 31)
      .sort((p, q) => slot >= 2 && slot <= 4 ? q.d - p.d : p.d - q.d)
      .map(o => o.c).join('');
  };
  return {
    widgets, sensors, delegate, textOf, settings, launched,
    setTimerState(state) { fileStore['timer-state.json'] = state; fileStore.timer = state },
    get tick() { return tick }, get fileData() { return fileData }, set fileData(v) { fileData = v }, setScene(v) { scene = v },
    advance(ms) { now += ms }
  };
}

test('manifest declares the registered identity, API 2.0 runtime and three native-resolution targets', () => {
  assert.equal(manifest.app.appType, 'watchface');
  assert.equal(manifest.app.appId, 1138581);
  assert.equal(manifest.app.appName, 'Balance 2.1');
  assert.deepEqual(manifest.app.version, { code: 14, name: '1.2.0' });
  assert.equal(manifest.app.version.name, pkg.version);
  assert.ok(Number(manifest.runtime.apiVersion.minVersion.split('.')[0]) <= 2, 'API 2.0 runtime keeps T-Rex 2 (API 2.1) compatibility');
  for (const permission of ['data:os.device.info', 'data:user.hd.calorie', 'data:user.hd.heart_rate']) assert.ok(manifest.permissions.includes(permission), 'missing permission ' + permission);
  assert.deepEqual(Object.keys(manifest.targets), ['r480', 'r466', 'r454']);
  for (const [name, target] of Object.entries(catalogue.TARGETS)) {
    assert.equal(manifest.targets[name].designWidth, target.designWidth);
    assert.deepEqual(manifest.targets[name].platforms, catalogue.platformsFor(name));
  }
  const sources = Object.values(manifest.targets).flatMap(t => t.platforms.map(p => p.deviceSource));
  for (const required of [9568512, 9572611, 8519936, 11141376, 11145472, 418, 8192256, 10944768, 10948867, 10813697, 8126720]) assert.ok(sources.includes(required));
  assert.equal(new Set(sources).size, sources.length);
});

test('runtime keeps layered artwork, companion apps and Infocal-style editable settings', () => {
  for (const pattern of [/\/\/ GENERATED_DESIGN/, /layers\/base-/, /layers\/contours-/, /'value\/'\+mainColour/, /WATCHFACE_EDIT_GROUP/, /select_list/,
    /FIELD_COUNT = 12/, /heart\.last/, /WEATHER_CURRENT/, /balance21-aod\.bin/, /balance21-timer/, /readSharedTimer/, /timer-tap\.png/,
    /TIMER_APP_ID/, /HEALTH_APP_ID/, /countdownTemplate/, /updateWorldOrTimer/, /getAppIdByName/, /TIMER_ZONE_BOXES/]) {
    assert.match(runtime, pattern);
  }
});

test('committed assets exist for every resolution and option', () => {
  for (const name of ['r480', 'r466', 'r454']) {
    const dir = path.join(root, 'assets', name);
    for (const f of ['timer-tap.png', 'health-tap.png', 'weather-tap.png', 'layers/base-0.png', 'layers/base-20.png', 'layers/contours-0.png', 'layers/contours-20.png', 'weather-frames/000.png', 'weather-frames/100.png',
      'rim/label/40.png', 'rim/aod/40.png', 'rim/value/0/40.png', 'rim/value/20/40.png', 'edit/background.png', 'edit/row-5-11.png', 'edit/row-9-1.png', 'edit/select-9.png', 'edit/unselect-9.png',
      'preview.png', 'icon.png']) {
      assert.ok(fs.existsSync(path.join(dir, f)), name + '/' + f);
    }
    assert.equal(fs.readdirSync(path.join(dir, 'edit')).filter(f => /^row-/.test(f)).length, 6 * 12 + 21 + 21 + 2 + 2);
  }
  assert.equal(fs.readdirSync(path.join(root, 'assets/r480/layers')).length, 42);
});

test('default slots render with the original layers, weather tap and companion shortcuts', () => {
  const s = sandbox({ installed: ['Health Overview', 'Balance Timer'] });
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
  const weatherTap = s.widgets.find(w => w.widgetType === 'IMG_CLICK');
  assert.equal(weatherTap.src, 'weather-tap.png');
  assert.equal(weatherTap.type, 'WEATHER_CURRENT');
  const zones = s.widgets.filter(w => w.src === 'timer-tap.png');
  assert.equal(zones.length, 6);
  assert.equal(zones.filter(z => z.VISIBLE !== false).length, 1, 'only the World time slot opens the timer');
  zones[1].tap();
  s.widgets.find(w => w.src === 'health-tap.png').tap();
  assert.deepEqual(s.launched, [1139772, 1139582]);
  const offline = sandbox({ installed: [] });
  offline.widgets.find(w => w.src === 'timer-tap.png').tap();
  offline.widgets.find(w => w.src === 'health-tap.png').tap();
  assert.deepEqual(offline.launched, []);
});

test('each edge slot can show any complication or be left empty', () => {
  const settings = {};
  const s = sandbox({ settings });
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

test('Balance Timer countdown and timer tap follow any World time slot', () => {
  const settings = {};
  const s = sandbox({ settings, installed: ['Balance Timer'] });
  // slot0 -> World time (1), slot1 -> Empty (11)
  settings[201] = 100100 + 1; settings[202] = 100100 + 100 + 11;
  s.delegate.resume_call();
  assert.equal(s.textOf(0), 'EST. 04:09');
  assert.equal(s.textOf(1), '');
  const zones = s.widgets.filter(w => w.src === 'timer-tap.png');
  assert.equal(zones[0].VISIBLE, true);
  assert.equal(zones[1].VISIBLE, false);
  s.setTimerState(JSON.stringify({ version: 1, state: 'running', durationSeconds: 300, endMs: 100000 + 65000, token: 'abc' }));
  s.delegate.resume_call();
  assert.equal(s.textOf(0), 'TMR 01:05');
  assert.equal(s.textOf(1), '');
  s.advance(1000); s.tick();
  assert.equal(s.textOf(0), 'TMR 01:04');
  zones[0].tap();
  assert.deepEqual(s.launched, [1139772]);
  s.advance(64000); s.tick();
  assert.equal(s.textOf(0), 'EST. 04:09');
  assert.equal(s.tick, null, 'interval cleared when countdown ends');
});

test('active Balance Timer countdown ticks each second and legacy firmware falls back to world time', () => {
  const s = sandbox({ installed: ['Balance Timer'] });
  s.setTimerState(JSON.stringify({ version: 1, state: 'running', durationSeconds: 300, endMs: 100000 + 65000, token: 'abc' }));
  s.delegate.resume_call();
  assert.equal(s.textOf(1), 'TMR 01:05');
  assert.ok(s.tick, 'one-second interval armed while running');
  s.advance(1000); s.tick();
  assert.equal(s.textOf(1), 'TMR 01:04');
  s.advance(64000); s.tick();
  assert.equal(s.textOf(1), 'EST. 04:09');
  assert.equal(s.tick, null, 'interval cleared when countdown ends');
  const legacy = sandbox({ shared: false });
  assert.equal(legacy.textOf(1), 'EST. 04:09');
  assert.ok(legacy.widgets.find(w => w.src === 'layers/base-0.png'));
  assert.equal(legacy.tick, null);
});

test('settings change layers, height lines and rim value colours', () => {
  const settings = {};
  const s = sandbox({ settings });
  const base = s.widgets.find(w => w.src === 'layers/base-0.png');
  const contours = s.widgets.find(w => w.src === 'layers/contours-0.png');
  settings[307] = 100707; settings[308] = 100721; settings[310] = 500000;
  s.delegate.resume_call();
  assert.equal(base.src, 'layers/base-7.png');
  assert.equal(contours.src, 'layers/contours-1.png');
  assert.equal(contours.VISIBLE, false);
  const valueRim = s.widgets.filter(w => (w.src || '').startsWith('rim/value/7/') && w.show_level === 'ONLY_NORMAL');
  assert.ok(valueRim.length > 0 && valueRim.some(w => w.VISIBLE !== false));
  settings[307] = 100700; settings[308] = 100720; settings[310] = 500001;
  s.delegate.resume_call();
  assert.equal(base.src, 'layers/base-0.png');
  assert.equal(contours.VISIBLE, true);
});

test('466 and 454 screens scale widget geometry to native pixels', () => {
  for (const width of [466, 454]) {
    const s = sandbox({ width });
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
    const zone = s.widgets.find(w => w.src === 'timer-tap.png' && w.x === Math.round(376 * width / 480));
    assert.ok(zone, 'slot 1 timer zone scaled');
    assert.equal(zone.w, Math.round(104 * width / 480));
    const health = s.widgets.find(w => w.src === 'health-tap.png');
    assert.equal(health.x, Math.round(170 * width / 480));
    assert.equal(health.w, Math.round(140 * width / 480));
  }
});

test('Full AOD restores the snapshot of the configured edge fields and Time AOD stays lean', () => {
  const payload = JSON.stringify({ version: 1, fields: ['FRI 27 NOV', 'EST. 04:09', 'HR 56', 'BATT 78%', 'STEPS 8496', 'SET 15:42'] });
  const settings = { 501: 100901 };
  const cold = sandbox({ settings: { 501: 100901 }, initialScreen: 2 });
  cold.fileData = payload;
  cold.setScene(2); cold.delegate.resume_call();
  const coldRim = cold.widgets.filter(w => (w.src || '').startsWith('rim/aod/') && w.show_level === 'ONLY_AOD');
  assert.ok(coldRim.some(w => w.VISIBLE !== false));
  assert.ok(cold.widgets.some(w => w.src === 'aod-ticks.png' && w.VISIBLE !== false));
  const s = sandbox({ settings });
  s.delegate.resume_call();
  s.delegate.pause_call();
  assert.match(s.fileData, /"fields":\["FRI 27 NOV","EST\. 04:09","DIST 6\.4 KM"/);
  s.setScene(2); s.delegate.resume_call();
  const aodRim = s.widgets.filter(w => (w.src || '').startsWith('rim/aod/') && w.show_level === 'ONLY_AOD');
  assert.ok(aodRim.some(w => w.VISIBLE !== false));
  settings[501] = 100900; s.setScene(1); s.delegate.resume_call(); s.setScene(2); s.delegate.resume_call();
  assert.equal(s.widgets.find(w => w.src === 'aod-ticks.png').VISIBLE, false);
  assert.equal(aodRim.every(w => w.VISIBLE === false), true);
});
