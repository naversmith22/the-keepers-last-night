// Playthrough tests for The Keeper's Last Night (pure state, no browser needed).
// Run: node tests/playthrough-test.mjs
import { newGame, act, SOLUTION } from '../game/src/state.js';

let pass = 0, fail = 0;
function check(name, cond) {
  if (cond) { pass += 1; console.log(`ok   ${name}`); }
  else { fail += 1; console.log(`FAIL ${name}`); }
}

// 1. The intended solution wins with storm to spare.
{
  const s = newGame();
  for (const a of SOLUTION) act(s, a);
  check('solution wins', s.status === 'won');
  check('solution wins before storm 100', s.storm < 100);
  check('solution is efficient (<=12 moves)', s.moves <= 12);
  console.log(`     solution: storm ${s.storm}%, moves ${s.moves}`);
}

// 2. Wandering/idle clicking loses: 25 pointless actions burn the whole storm budget.
{
  const s = newGame();
  for (let i = 0; i < 25; i += 1) act(s, 'window');
  check('idle clicking loses', s.status === 'lost');
  check('idle loses at storm 100', s.storm === 100);
}

// 3. The cellar stays locked without the key, and the attempt still costs storm.
{
  const s = newGame();
  act(s, 'go:cellar');
  check('cellar locked without key', s.scene === 'cottage' && !s.flags.cellarUnlocked);
  check('failed travel costs storm', s.storm > 0);
}

// 4. The lamp refuses to light until oil, wick, and matches are all handled.
{
  const s = newGame();
  act(s, 'go:lamp');
  act(s, 'lamp');
  check('dry lamp refuses', s.status === 'playing' && !s.flags.lampLit);
  act(s, 'matches');
  act(s, 'lamp');
  check('matches alone are not enough', !s.flags.lampLit);
}

// 5. Determinism: the same sequence twice reaches identical state.
{
  const run = () => {
    const s = newGame();
    for (const a of ['logbook', 'coat', 'window', 'go:rocks', 'shell', 'go:cottage', 'drawer']) act(s, a);
    return JSON.stringify(s);
  };
  check('deterministic replay', run() === run());
}

// 6. Terminal states are sticky: no action after won/lost changes anything.
{
  const s = newGame();
  for (const a of SOLUTION) act(s, a);
  const snapshot = JSON.stringify(s);
  act(s, 'coat'); act(s, 'go:rocks'); act(s, 'lamp');
  check('won state is terminal', JSON.stringify(s) === snapshot);
}

// 7. A near-miss: doing everything except lighting, then dawdling, still loses.
{
  const s = newGame();
  for (const a of ['coat', 'drawer', 'go:cellar', 'oilcan', 'go:lamp', 'matches', 'lamp', 'lamp']) act(s, a);
  check('ready to light', s.flags.lampFilled && s.flags.wickTrimmed && s.status === 'playing');
  for (let i = 0; i < 15; i += 1) act(s, 'lens');
  check('dawdling at the lamp loses', s.status === 'lost');
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail === 0 ? 0 : 1);
