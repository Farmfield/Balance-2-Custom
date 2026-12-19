const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'app.json'), 'utf8'));
const pkg = require('../package.json');
const runtime = fs.readFileSync(path.join(root, 'watchface/index.js'), 'utf8');
const assets = path.join(root, 'assets/active-max');

test('manifest keeps the registered face identity and device sources', () => {
  assert.equal(manifest.app.appType, 'watchface');
  assert.equal(manifest.app.appId, 1138581);
  assert.equal(manifest.app.appName, 'Balance 2.1');
  assert.deepEqual(manifest.app.version, { code: 12, name: '1.0.11' });
  assert.equal(manifest.app.version.name, pkg.version);
  assert.deepEqual(
    manifest.targets['active-max'].platforms.map(p => p.deviceSource).sort((a, b) => a - b),
    [9568512, 9568513, 9568515, 9572608, 9572609, 9572611, 10813697, 10813699]
  );
});

test('runtime keeps the original six-field features and AOD choices', () => {
  assert.match(runtime, /\/\/ GENERATED_DESIGN/);
  assert.match(runtime, /'RISE ':'SET '/);
  assert.match(runtime, /WEATHER_CURRENT/);
  assert.match(runtime, /heart\.last/);
  assert.match(runtime, /balance21-aod\.bin/);
  assert.match(runtime, /WATCHFACE_EDIT_GROUP/);
});

test('committed assets are complete', () => {
  for (const file of ['background.png', 'aod-ticks.png', 'heart-dot.png', 'weather-tap.png', 'icon.png', 'preview.png']) {
    assert.ok(fs.existsSync(path.join(assets, file)), file + ' missing');
  }
  const count = dir => fs.readdirSync(path.join(assets, dir)).length;
  assert.equal(count('weather'), 29);
  assert.equal(count('weather-frames'), 101);
  assert.equal(count('rim/white'), 41);
  assert.equal(count('rim/blue'), 41);
  assert.equal(count('rim/aod'), 41);
  assert.equal(count('time/aod'), 10);
  assert.equal(count('time/hour'), 10);
  assert.equal(count('time/minute'), 10);
});
