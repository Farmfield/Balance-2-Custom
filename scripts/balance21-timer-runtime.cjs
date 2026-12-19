// Generates watchface/index.js from modern-adapter.txt (API 2.0+ bridge, guarded share-storage
// timer reader, app launch guards) and baseline-runtime.txt (layered editable renderer with
// configurable edge complications, Balance Timer countdown and Health Overview shortcut).
const fs = require('fs'), path = require('path');
const project = path.resolve(__dirname, '..');
const adapter = fs.readFileSync(path.join(project, 'modern-adapter.txt'), 'utf8');
const baseline = fs.readFileSync(path.join(project, 'baseline-runtime.txt'), 'utf8');
for (const marker of ['readSharedTimer', 'updateWorldOrTimer', 'timer-tap.png', 'countdownTemplate', 'FIELD_COUNT', 'TIMER_ZONE_BOXES']) {
  if (!baseline.includes(marker)) throw Error('baseline-runtime.txt is missing ' + marker);
}
const source = adapter + '\n' + baseline;
fs.writeFileSync(path.join(project, 'watchface/index.js'), source);
console.log('Timer runtime generated: layered editable artwork, configurable edge slots, shared timer deadline, Health Overview tap.');
