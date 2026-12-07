// The Keeper's Last Night — pure game state (no DOM). Deterministic point-and-click:
// every action is a string id; the same sequence always reaches the same state.
// Win: light the lighthouse lamp before the storm meter reaches 100.
// Lose: the storm reaches 100 first. Idle or wandering clicks waste storm budget,
// so a solver that clicks with intent wins and one that flails loses.
//
// The lamp needs four things, in any order the keeper can manage them:
// oil from the cellar, a wick trimmed with the drawer scissors, glass polished
// with the sailcloth from the rowboat, and the storm matches by the lamp.
// The old keeper's logbook names all four; the rocks scene holds the cloth,
// so the shore is part of the puzzle, not just scenery.

export const SCENES = ['cottage', 'cellar', 'lamp', 'rocks'];

export function newGame() {
  return {
    scene: 'cottage',
    inventory: [],
    flags: {
      coatSearched: false,
      drawerOpen: false,
      cellarUnlocked: false,
      logbookRead: false,
      lampFilled: false,
      wickTrimmed: false,
      glassCleaned: false,
      lampLit: false,
      shellTaken: false,
      clothTaken: false,
    },
    storm: 0,
    moves: 0,
    status: 'playing', // 'playing' | 'won' | 'lost'
    message: 'Night is coming, and so is the storm. The lamp must burn before it lands.',
  };
}

const STORM_PER_ACTION = 5;
const STORM_PER_TRAVEL = 4;

function has(state, item) {
  return state.inventory.includes(item);
}

function say(state, message) {
  state.message = message;
  return state;
}

function advanceStorm(state, amount) {
  state.storm = Math.min(100, state.storm + amount);
  if (state.storm >= 100 && !state.flags.lampLit) {
    state.status = 'lost';
    state.message = 'The storm broke over the rocks and the light never came. The sea keeps its secret tonight.';
  }
}

// The four lamp steps, in the order the logbook teaches them. Each step knows
// the item it needs, the flag it sets, the line it says when done, and the
// refusal the lamp gives while it is the first step still undone.
const LAMP_STEPS = [
  {
    flag: 'lampFilled',
    item: 'oil-can',
    done: 'Oil glugs into the reservoir. The gauge needle climbs to full.',
    refusal: 'The reservoir is dry. The lamp needs oil — the logbook said the cellar.',
  },
  {
    flag: 'wickTrimmed',
    item: 'scissors',
    done: 'Snip. The charred wick falls away; the new edge is clean and even.',
    refusal: 'The wick is a blackened stump. Untrimmed, it would only smoke — the drawer held scissors.',
  },
  {
    flag: 'glassCleaned',
    item: 'sailcloth',
    done: 'Sailcloth squeaks over the glass in slow circles. The soot film lifts, and the lens beyond it sharpens.',
    refusal: 'The lamp glass is filmed with soot; lit like this, the light would strangle. Something rough to polish with — sailcloth, maybe, down by the boat.',
  },
];

// One click on the lamp: do the first unfinished step whose item is in hand.
// Steps can be done out of logbook order (polish first, if you carried the
// cloth up early); when no step is actionable, the lamp names the first
// unfinished one, so every refusal is a hint.
function tendLamp(state) {
  if (state.flags.lampLit) {
    return say(state, 'The lamp burns steady, throwing its road across the water.');
  }
  for (const step of LAMP_STEPS) {
    if (!state.flags[step.flag] && has(state, step.item)) {
      state.flags[step.flag] = true;
      return say(state, step.done);
    }
  }
  const ready = LAMP_STEPS.every((step) => state.flags[step.flag]);
  if (ready && has(state, 'matches')) {
    state.flags.lampLit = true;
    state.status = 'won';
    return say(state, 'The match flares. The wick catches. Light rolls out over the black water — and somewhere out there, a ship turns toward it. You kept the light.');
  }
  const missing = LAMP_STEPS.find((step) => !state.flags[step.flag]);
  if (missing) return say(state, missing.refusal);
  return say(state, 'Everything is ready but the flame. You need the storm matches, here by the lamp.');
}

// Apply one player action. Returns the (mutated) state.
export function act(state, action) {
  if (state.status !== 'playing') return state;
  state.moves += 1;

  // Travel
  if (action.startsWith('go:')) {
    const dest = action.slice(3);
    if (dest === 'cellar' && !state.flags.cellarUnlocked) {
      if (has(state, 'brass-key')) {
        state.flags.cellarUnlocked = true;
        state.scene = 'cellar';
        advanceStorm(state, STORM_PER_TRAVEL);
        return say(state, 'The brass key turns with a rusty sigh. Cold air breathes up from the cellar.');
      }
      advanceStorm(state, STORM_PER_ACTION);
      return say(state, 'Locked. The cellar key must be somewhere in the cottage.');
    }
    if (SCENES.includes(dest) && dest !== state.scene) {
      state.scene = dest;
      advanceStorm(state, STORM_PER_TRAVEL);
      return say(state, sceneIntro(dest));
    }
    advanceStorm(state, STORM_PER_ACTION);
    return say(state, 'There is nowhere that way but wind.');
  }

  advanceStorm(state, STORM_PER_ACTION);
  if (state.status !== 'playing') return state;

  switch (action) {
    // Cottage
    case 'coat':
      if (!state.flags.coatSearched) {
        state.flags.coatSearched = true;
        state.inventory.push('brass-key');
        return say(state, 'In the coat pocket: a heavy brass key, still warm from yesterday\'s hand.');
      }
      return say(state, 'Only lint and a button now.');
    case 'drawer':
      if (!state.flags.drawerOpen) {
        state.flags.drawerOpen = true;
        state.inventory.push('scissors');
        return say(state, 'The drawer sticks, then gives. Inside: wick scissors, sharp and oiled.');
      }
      return say(state, 'Empty but for a smell of cedar.');
    case 'logbook':
      state.flags.logbookRead = true;
      return say(state, '"Oil in the cellar. Trim the wick or it smokes. Polish the glass — sailcloth in the boat. Matches by the lamp. — E." The last keeper\'s hand, steady to the end.');
    case 'window':
      return say(state, state.storm >= 80
        ? 'Through salt-streaked glass: the storm wall is nearly overhead, and the sea has gone the colour of slate. Whatever is left to do, do it now.'
        : `Through salt-streaked glass: the storm wall, ${100 - state.storm}% of the sky still clear.`);

    // Cellar
    case 'oilcan':
      if (!has(state, 'oil-can')) {
        state.inventory.push('oil-can');
        return say(state, 'The oil can is full and heavy. Good — the lamp drinks deep on storm nights.');
      }
      return say(state, 'You already carry the oil.');
    case 'barrel':
      return say(state, 'Salt pork and pickles. Provisions for a keeper who expected to stay.');
    case 'photograph':
      return say(state, 'A photograph: two keepers, one lamp, 1911. On the back, in pencil: "E. kept it burning through the winter of the great wreck."');

    // Lamp room
    case 'matches':
      if (!has(state, 'matches')) {
        state.inventory.push('matches');
        return say(state, 'A tin of storm matches. Dry. The old keeper thought of everything.');
      }
      return say(state, 'The tin is already in your pocket.');
    case 'lamp':
      return tendLamp(state);
    case 'lens':
      return say(state, state.flags.glassCleaned
        ? 'The great lens, clear now, polished to a mirror. It waits for fire the way a bell waits for a hand.'
        : 'The great lens behind soot-filmed glass. Even lit, this light would come out strangled.');
    case 'telescope':
      return say(state, 'Through the telescope: white water, and a small ship pitching far out. She is counting on this light.');

    // Rocks
    case 'shell':
      if (!state.flags.shellTaken) {
        state.flags.shellTaken = true;
        state.inventory.push('shell');
        return say(state, 'A perfect spiral shell, unbroken. A small thing to carry through a loud night.');
      }
      return say(state, 'The tide pools hold only reflections now.');
    case 'boat':
      if (!state.flags.clothTaken) {
        state.flags.clothTaken = true;
        state.inventory.push('sailcloth');
        return say(state, 'Under the rowboat\'s thwart: a folded square of sailcloth, stiff with salt. Rough enough to polish lamp glass.');
      }
      return say(state, 'The rowboat is hauled high and lashed down. Nobody leaves tonight; the light is the only way out — for them.');
    case 'gull':
      return say(state, state.flags.clothTaken
        ? 'A gull watches you with one bright eye, unbothered. It has seen keepers come and go.'
        : 'A gull watches you with one bright eye, then looks pointedly at the rowboat, where something pale is folded under the seat.');

    default:
      return say(state, 'Nothing answers that.');
  }
}

export function sceneIntro(scene) {
  switch (scene) {
    case 'cottage': return 'The keeper\'s cottage: coat, drawer, logbook, and a window full of weather.';
    case 'cellar': return 'The cellar smells of oil, salt, and stored winters.';
    case 'lamp': return 'The lamp room. Glass on every side, and the great lens at the center of the world.';
    case 'rocks': return 'The rocks below the tower. The sea is already arguing with them.';
    default: return '';
  }
}

// The intended solution, for tests and the dossier: intent wins with storm to spare.
// Cottage (key, scissors) → cellar (oil) → rocks (sailcloth) → lamp room
// (matches, then fill, trim, polish, light): 14 moves, storm 65%.
export const SOLUTION = [
  'coat', 'drawer', 'go:cellar', 'oilcan', 'go:cottage', 'go:rocks', 'boat',
  'go:cottage', 'go:lamp', 'matches', 'lamp', 'lamp', 'lamp', 'lamp',
];
