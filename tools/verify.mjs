// Counts measured over the data + bot arcs, run with: node tools/verify.mjs
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const ctx = { console, module: { exports: {} } };
vm.createContext(ctx);
for (const f of ['game/src/data.js', 'game/src/ai.js', 'game/src/engine.js'])
  vm.runInContext(readFileSync(f, 'utf8'), ctx);
const run = code => vm.runInContext(code, ctx);
console.log('cards', run('buildDeck().length'), 'rivals', run('RIVALS.length'),
  'contracts', run('CONTRACTS.length'), 'relics', run('RELICS.length'),
  'lots/rival', run('LOTS_PER_RIVAL'));
for (const style of ['greedy', 'reckless']) {
  let wins = 0; const sample = [];
  for (let seed = 1; seed <= 30; seed++) {
    const r = run(`playCampaign(${seed}, "${style}")`);
    if (r.screen === 'victory') wins++;
    if (seed <= 3) sample.push(r.screen + '/r' + r.rivalIndex + '/coins' + r.coins + '/banked' + r.bankedTotal);
  }
  console.log(style, 'campaign wins', wins + '/30', sample.join(' '));
}
