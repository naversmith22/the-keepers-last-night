// Playthrough tests for The Keeper's Last Night (pure state, no browser needed).
// Run: node tests/playthrough-test.mjs
//
// The lamp needs four things — oil, a trimmed wick, polished glass, matches —
// and these checks hold the whole chain honest: the intended solution wins,
// wandering loses, every refusal names its missing step, steps work out of
// logbook order, and replays are deterministic.
import { newGame, act, SOLUTION } from '../game/src/state.js';

let pass = 0, fail = 0;
function check(name, cond) {
  if (cond) { pass += 1; console.log(`ok   ${name}`); }
  else { fail += 1; console.log(`FAIL ${name}`); }
}
function play(actions) {
  const s = newGame();
  for (const a of actions) act(s, a);
  return s;
}

// 1. The intended solution wins with storm to spare.
{
  const s = play(SOLUTION);
  check('solution wins', s.status === 'won');
  check('solution wins before storm 100', s.storm < 100);
  check('solution is efficient (<=16 moves)', s.moves <= 16);
  check('solution does every lamp step', s.flags.lampFilled && s.flags.wickTrimmed && s.flags.glassCleaned && s.flags.lampLit);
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
  const s = play(['go:cellar']);
  check('cellar locked without key', s.scene === 'cottage' && !s.flags.cellarUnlocked);
  check('failed travel costs storm', s.storm > 0);
}

// 4. The lamp refuses each missing step by name, in logbook order.
{
  const s = play(['go:lamp', 'lamp']);
  check('dry lamp refuses', s.status === 'playing' && !s.flags.lampLit);
  check('dry refusal names the oil', /oil/i.test(s.message));
  act(s, 'matches');
  act(s, 'lamp');
  check('matches alone are not enough', !s.flags.lampLit);
}

// 5. Sooty glass blocks the light: fill and trim without the sailcloth still refuses.
{
  const s = play(['coat', 'drawer', 'go:cellar', 'oilcan', 'go:lamp', 'matches', 'lamp', 'lamp', 'lamp']);
  check('filled and trimmed', s.flags.lampFilled && s.flags.wickTrimmed);
  check('sooty glass refuses to light', s.status === 'playing' && !s.flags.lampLit);
  check('glass refusal points at the boat', /sailcloth|boat/i.test(s.message));
}

// 6. Lamp steps work out of logbook order: polish first (cloth in hand, no
// oil yet), then go back for the rest and finish.
{
  const s = play(['go:rocks', 'boat', 'go:cottage', 'go:lamp', 'lamp']);
  check('polish-first order cleans glass', s.flags.glassCleaned && !s.flags.lampFilled);
  for (const a of ['go:cottage', 'coat', 'drawer', 'go:cellar', 'oilcan', 'go:lamp', 'matches', 'lamp', 'lamp', 'lamp']) act(s, a);
  check('out-of-order keeper still wins', s.status === 'won');
}

// 7. The rowboat gives the sailcloth once; the gull hints at it before that.
{
  const s = play(['go:rocks', 'gull']);
  check('gull hints at the boat', /boat/i.test(s.message));
  act(s, 'boat');
  check('boat gives sailcloth', s.inventory.includes('sailcloth'));
  act(s, 'boat');
  check('sailcloth taken once', s.inventory.filter((i) => i === 'sailcloth').length === 1);
}

// 8. Determinism: the same sequence twice reaches identical state.
{
  const run = () => JSON.stringify(play(['logbook', 'coat', 'window', 'go:rocks', 'shell', 'boat', 'go:cottage', 'drawer']));
  check('deterministic replay', run() === run());
}

// 9. Terminal states are sticky: no action after won/lost changes anything.
{
  const s = play(SOLUTION);
  const snapshot = JSON.stringify(s);
  act(s, 'coat'); act(s, 'go:rocks'); act(s, 'lamp');
  check('won state is terminal', JSON.stringify(s) === snapshot);
}

// 10. A near-miss: everything ready except the flame, then dawdling, still loses.
{
  const s = play(['coat', 'drawer', 'go:cellar', 'oilcan', 'go:cottage', 'go:rocks', 'boat', 'go:cottage', 'go:lamp', 'matches', 'lamp', 'lamp', 'lamp']);
  check('ready to light', s.flags.lampFilled && s.flags.wickTrimmed && s.flags.glassCleaned && s.status === 'playing');
  for (let i = 0; i < 15; i += 1) act(s, 'lens');
  check('dawdling at the lamp loses', s.status === 'lost');
}

// 11. The shell is a pure collectible: taking it never blocks the solution.
{
  const s = play(['go:rocks', 'shell', 'boat', 'go:cottage', 'coat', 'drawer', 'go:cellar', 'oilcan', 'go:lamp', 'matches', 'lamp', 'lamp', 'lamp', 'lamp']);
  check('shell keeper still wins', s.status === 'won' && s.flags.shellTaken);
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail === 0 ? 0 : 1);
