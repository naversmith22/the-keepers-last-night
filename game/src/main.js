// The Keeper's Last Night — DOM rendering. Scenes are inline SVG drawn in code;
// hotspots are real buttons over the art, so the game is fully clickable and
// keyboard-navigable. All rules live in state.js; this file only draws and forwards clicks.
import { newGame, act } from './state.js';

let state = newGame();

const HOTSPOTS = {
  cottage: [
    { id: 'coat', label: 'Coat on the hook', x: 8, y: 30, w: 14, h: 34 },
    { id: 'drawer', label: 'Stuck drawer', x: 34, y: 58, w: 20, h: 16 },
    { id: 'logbook', label: 'Logbook', x: 60, y: 52, w: 16, h: 12 },
    { id: 'window', label: 'Window', x: 76, y: 18, w: 18, h: 30 },
    { id: 'go:cellar', label: 'Cellar door ↓', x: 38, y: 78, w: 24, h: 18 },
    { id: 'go:lamp', label: 'Tower stairs ↑', x: 82, y: 56, w: 16, h: 20 },
    { id: 'go:rocks', label: 'Outside →', x: 4, y: 78, w: 20, h: 16 },
  ],
  cellar: [
    { id: 'oilcan', label: 'Oil can', x: 42, y: 56, w: 16, h: 22 },
    { id: 'barrel', label: 'Barrels', x: 8, y: 48, w: 20, h: 30 },
    { id: 'photograph', label: 'Photograph', x: 74, y: 30, w: 14, h: 16 },
    { id: 'go:cottage', label: 'Up to cottage ↑', x: 38, y: 4, w: 24, h: 14 },
  ],
  lamp: [
    { id: 'lamp', label: 'The lamp', x: 40, y: 30, w: 20, h: 34 },
    { id: 'matches', label: 'Match tin', x: 66, y: 62, w: 14, h: 12 },
    { id: 'lens', label: 'Great lens', x: 8, y: 24, w: 18, h: 30 },
    { id: 'telescope', label: 'Telescope', x: 80, y: 34, w: 16, h: 22 },
    { id: 'go:cottage', label: 'Down to cottage ↓', x: 38, y: 84, w: 24, h: 12 },
  ],
  rocks: [
    { id: 'shell', label: 'Tide pool', x: 16, y: 66, w: 18, h: 16 },
    { id: 'boat', label: 'Rowboat', x: 58, y: 52, w: 24, h: 18 },
    { id: 'gull', label: 'Gull', x: 78, y: 22, w: 10, h: 12 },
    { id: 'go:cottage', label: 'Back inside ←', x: 4, y: 6, w: 22, h: 12 },
  ],
};

const ITEM_NAMES = {
  'brass-key': '🗝️ Brass key',
  'scissors': '✂️ Wick scissors',
  'oil-can': '🛢️ Oil can',
  'sailcloth': '🧽 Sailcloth',
  'matches': '🔥 Storm matches',
  'shell': '🐚 Spiral shell',
};

// The keeper: you. A small figure in a yellow oilskin and sou'wester, lantern in
// hand, standing where the scene's work is. Drawn in every scene so the player
// is a character in the painting, not a cursor over it. (x, y) is the ground
// under the boots; flip mirrors the lantern arm; raised lifts the lantern arm,
// for tending the lamp.
function keeper(x, y, { flip = false, raised = false } = {}) {
  const dir = flip ? -1 : 1;
  const arm = raised
    ? '<path d="M11 -58 L26 -66" stroke="#d9a521" stroke-width="7" stroke-linecap="round"/><rect x="24" y="-78" width="10" height="14" fill="#2c3542"/><rect x="26" y="-75" width="6" height="8" fill="#ffd678"/><circle cx="29" cy="-71" r="17" fill="rgba(255,214,120,0.28)"/>'
    : '<path d="M11 -58 L24 -40" stroke="#d9a521" stroke-width="7" stroke-linecap="round"/><rect x="21" y="-42" width="10" height="14" fill="#2c3542"/><rect x="23" y="-39" width="6" height="8" fill="#ffd678"/><circle cx="26" cy="-34" r="17" fill="rgba(255,214,120,0.28)"/>';
  return `<g transform="translate(${x},${y}) scale(${dir},1)">`
    + '<rect x="-9" y="-26" width="7" height="24" fill="#2c3542"/><rect x="3" y="-26" width="7" height="24" fill="#2c3542"/>'
    + '<rect x="-11" y="-4" width="11" height="5" fill="#191310"/><rect x="2" y="-4" width="11" height="5" fill="#191310"/>'
    + '<path d="M-13 -64 L13 -64 L16 -24 L-16 -24 Z" fill="#d9a521"/>'
    + '<rect x="-13" y="-64" width="26" height="6" fill="#b98a1a"/>'
    + arm
    + '<path d="M-11 -58 L-19 -40" stroke="#d9a521" stroke-width="7" stroke-linecap="round"/>'
    + '<circle cx="0" cy="-74" r="9" fill="#e8c39a"/>'
    + '<path d="M-13 -78 Q0 -90 13 -78 L16 -74 L-16 -74 Z" fill="#b3392e"/>'
    + '</g>';
}

function skyTop() {
  const t = state.storm / 100;
  const r = Math.round(38 + (10 - 38) * t), g = Math.round(64 + (16 - 64) * t), b = Math.round(110 + (30 - 110) * t);
  return `rgb(${r},${g},${b})`;
}

// Stars fade as the storm thickens; the moon drowns behind it.
function nightSky() {
  const starAlpha = Math.max(0, 0.9 - state.storm / 70);
  const stars = Array.from({ length: 26 }, (_, i) => {
    const x = (i * 173 + 41) % 980 + 10, y = (i * 67 + 23) % 210 + 12;
    return `<circle cx="${x}" cy="${y}" r="${i % 3 === 0 ? 2 : 1.2}" fill="#e9e4d2" opacity="${starAlpha.toFixed(2)}"/>`;
  }).join('');
  const moon = `<circle cx="880" cy="80" r="30" fill="#e9e4d2" opacity="${(1 - state.storm / 130).toFixed(2)}"/>`;
  return stars + moon;
}

function sceneSVG() {
  const beam = state.flags.lampLit
    ? '<polygon points="500,150 980,90 980,230" fill="rgba(255,214,120,0.35)"/><circle cx="500" cy="150" r="26" fill="#ffd678"/>'
    : '<circle cx="500" cy="150" r="14" fill="#5a6a80"/>';
  const tower = `<rect x="478" y="150" width="44" height="210" fill="#e8e2d4"/><rect x="478" y="196" width="44" height="26" fill="#b3392e"/><rect x="478" y="262" width="44" height="26" fill="#b3392e"/><rect x="470" y="128" width="60" height="24" fill="#2c3542"/>${beam}`;
  const sea = `<rect x="0" y="360" width="1000" height="140" fill="#12283e"/><path d="M0 380 Q 125 360 250 380 T 500 380 T 750 380 T 1000 380 V500 H0 Z" fill="#1a3a56"/><path d="M0 420 Q 160 402 320 420 T 640 420 T 1000 420" stroke="rgba(190,220,240,0.25)" stroke-width="3" fill="none"/>`;
  const rocks = '<path d="M0 500 L120 400 L260 440 L380 390 L520 450 L660 400 L800 445 L920 405 L1000 440 L1000 500 Z" fill="#232a33"/>';
  const rain = state.storm > 55 ? '<g stroke="rgba(190,210,235,0.5)" stroke-width="2">' + Array.from({ length: 40 }, (_, i) => `<line x1="${(i * 67) % 1000}" y1="${(i * 41) % 300}" x2="${(i * 67) % 1000 - 8}" y2="${(i * 41) % 300 + 22}"/>`).join('') + '</g>' : '';
  // Late-storm lightning: a fork over the water once the meter passes 80, so
  // the painting itself warns the keeper the budget is nearly spent.
  const lightning = state.storm > 80
    ? '<polygon points="720,40 690,150 712,150 676,262 736,140 712,140 748,40" fill="rgba(255,244,190,0.85)"/><rect width="1000" height="500" fill="rgba(220,230,255,0.07)"/>'
    : '';

  const base = `<rect width="1000" height="500" fill="${skyTop()}"/>${nightSky()}${sea}${rocks}${tower}${rain}${lightning}`;
  switch (state.scene) {
    case 'cottage': {
      const cottage = '<rect x="60" y="300" width="240" height="120" fill="#3a2f26"/><polygon points="40,300 180,240 320,300" fill="#241c15"/><rect x="150" y="340" width="50" height="80" fill="#191310"/><rect x="240" y="330" width="34" height="30" fill="#f2c14e" opacity="0.9"/><rect x="240" y="330" width="34" height="30" fill="none" stroke="#191310" stroke-width="3"/><line x1="257" y1="330" x2="257" y2="360" stroke="#191310" stroke-width="3"/><rect x="96" y="258" width="18" height="34" fill="#4a3a2a"/><path d="M105 252 q6 -14 -2 -24 q-7 -9 1 -20" stroke="rgba(220,225,235,0.5)" stroke-width="4" fill="none"/>';
      const table = '<rect x="420" y="350" width="130" height="14" fill="#4a3a2a"/><rect x="440" y="330" width="90" height="20" fill="#d8cfb8"/><rect x="448" y="336" width="74" height="3" fill="#8a7a5c"/><rect x="448" y="342" width="60" height="3" fill="#8a7a5c"/>';
      const path = '<path d="M175 425 Q 300 445 420 432 T 640 448" stroke="#3d4654" stroke-width="10" fill="none" opacity="0.7"/>';
      return `<svg viewBox="0 0 1000 500">${base}${path}${cottage}${table}${keeper(348, 432)}</svg>`;
    }
    case 'cellar': {
      const shelf = '<rect x="60" y="150" width="260" height="12" fill="#4a3520"/><rect x="60" y="230" width="260" height="12" fill="#4a3520"/>'
        + [84, 124, 164, 204, 244].map((x) => `<rect x="${x}" y="116" width="22" height="34" fill="#5d6a4a"/><rect x="${x + 4}" y="108" width="14" height="9" fill="#3a2f26"/>`).join('')
        + [96, 148, 200, 252].map((x) => `<rect x="${x}" y="202" width="26" height="28" fill="#7a5a38"/>`).join('');
      const barrels = '<ellipse cx="180" cy="350" rx="70" ry="55" fill="#4a3520"/><ellipse cx="180" cy="312" rx="70" ry="14" fill="#5d452a"/><path d="M116 332 Q180 348 244 332" stroke="#2c1f12" stroke-width="4" fill="none"/><path d="M116 362 Q180 378 244 362" stroke="#2c1f12" stroke-width="4" fill="none"/>';
      const oilcan = '<rect x="450" y="300" width="60" height="90" fill="#7a2e22"/><rect x="468" y="282" width="24" height="20" fill="#9a4a38"/><rect x="458" y="322" width="44" height="26" fill="#d8cfb8"/><rect x="464" y="330" width="32" height="4" fill="#7a2e22"/>';
      const photo = '<rect x="730" y="150" width="90" height="110" fill="#d8cfb8"/><rect x="742" y="162" width="66" height="70" fill="#8a97a8"/><circle cx="765" cy="196" r="12" fill="#e8e2d4"/><circle cx="790" cy="196" r="12" fill="#e8e2d4"/><path d="M752 232 q23 -14 46 0" stroke="#e8e2d4" stroke-width="5" fill="none"/>';
      const lampGlow = '<circle cx="568" cy="330" r="90" fill="rgba(255,214,120,0.10)"/>';
      return `<svg viewBox="0 0 1000 500"><rect width="1000" height="500" fill="#171310"/><rect x="0" y="380" width="1000" height="120" fill="#241c15"/>${shelf}${barrels}${oilcan}${photo}${lampGlow}${keeper(568, 428, { flip: true })}</svg>`;
    }
    case 'lamp': {
      const glassFill = state.flags.lampLit ? '#ffd678' : state.flags.glassCleaned ? '#9fb6cc' : '#4a4238';
      const lamp = `<circle cx="500" cy="240" r="120" fill="rgba(255,230,160,0.10)"/><rect x="470" y="200" width="60" height="110" fill="#2c3542"/><rect x="484" y="222" width="32" height="44" fill="${glassFill}"/><rect x="478" y="190" width="44" height="12" fill="#1d242f"/><rect x="492" y="176" width="16" height="16" fill="#1d242f"/>`
        + (state.flags.lampLit ? '<circle cx="500" cy="244" r="9" fill="#fff3c4"/>' : '')
        + (state.flags.lampFilled ? '<rect x="488" y="296" width="24" height="8" fill="#d9a521"/>' : '');
      const railing = '<rect x="60" y="392" width="880" height="8" fill="#2c3542"/>' + [90, 190, 290, 690, 790, 890].map((x) => `<rect x="${x}" y="392" width="7" height="44" fill="#2c3542"/>`).join('');
      const lens = '<path d="M120 180 L260 240 L240 300 L100 240 Z" fill="rgba(200,220,240,0.35)"/><path d="M140 205 L235 240 L225 278 L132 242 Z" fill="rgba(220,235,250,0.30)"/>';
      const matches = '<rect x="660" y="320" width="70" height="26" fill="#8a2f24"/><rect x="668" y="328" width="54" height="10" fill="#d8cfb8"/>';
      const telescope = '<line x1="800" y1="260" x2="880" y2="200" stroke="#c8cfd8" stroke-width="10"/><line x1="812" y1="268" x2="792" y2="310" stroke="#8a97a8" stroke-width="5"/><line x1="812" y1="268" x2="834" y2="310" stroke="#8a97a8" stroke-width="5"/>';
      return `<svg viewBox="0 0 1000 500">${base}${lens}${lamp}${matches}${telescope}${railing}${keeper(402, 436, { raised: true })}</svg>`;
    }
    case 'rocks': {
      const pool = '<ellipse cx="240" cy="420" rx="90" ry="20" fill="#2c5a7c"/><ellipse cx="240" cy="417" rx="62" ry="12" fill="#3d7196"/>' + (state.flags.shellTaken ? '' : '<path d="M238 414 q10 -8 18 0 q-8 7 -18 0" fill="#e8d8c8"/>');
      const cloth = state.flags.clothTaken ? '' : '<rect x="676" y="368" width="46" height="12" fill="#e8e2d4"/><rect x="676" y="368" width="46" height="4" fill="#c9bfa8"/>';
      const boat = `<path d="M600 380 L820 380 L780 420 L640 420 Z" fill="#5d452a"/><rect x="640" y="372" width="140" height="10" fill="#4a3520"/>${cloth}<line x1="706" y1="380" x2="660" y2="340" stroke="#8a6a44" stroke-width="6"/>`;
      const gull = '<path d="M800 130 q10 -8 20 0 q10 -8 20 0" stroke="#e8e2d4" stroke-width="3" fill="none"/><ellipse cx="820" cy="140" rx="16" ry="8" fill="#e8e2d4"/><circle cx="834" cy="134" r="6" fill="#e8e2d4"/><path d="M840 134 l10 2 -10 3" fill="#d9a521"/>';
      const ship = '<path d="M120 330 L190 330 L178 346 L132 346 Z" fill="#0e1a28"/><rect x="150" y="312" width="8" height="20" fill="#0e1a28"/>' + (state.flags.lampLit ? '<circle cx="154" cy="308" r="4" fill="#ffd678"/>' : '');
      return `<svg viewBox="0 0 1000 500">${base}${ship}${pool}${boat}${gull}${keeper(368, 442, { flip: true })}</svg>`;
    }
    default:
      return `<svg viewBox="0 0 1000 500">${base}</svg>`;
  }
}

function render() {
  const stage = document.getElementById('stage');
  stage.innerHTML = sceneSVG();
  const layer = document.getElementById('hotspots');
  layer.innerHTML = '';
  if (state.status === 'playing') {
    for (const h of HOTSPOTS[state.scene]) {
      const b = document.createElement('button');
      b.className = 'hotspot';
      b.textContent = h.label;
      b.style.left = h.x + '%'; b.style.top = h.y + '%';
      b.style.width = h.w + '%'; b.style.height = h.h + '%';
      b.addEventListener('click', () => { act(state, h.id); render(); });
      layer.appendChild(b);
    }
  }
  document.getElementById('message').textContent = state.message;
  document.getElementById('stormfill').style.width = state.storm + '%';
  document.getElementById('stormlabel').textContent = state.status === 'won'
    ? 'The light is lit. The ship turns toward it.'
    : state.status === 'lost'
      ? 'The storm has landed.'
      : `Storm ${state.storm}% — light the lamp before it reaches 100%`;
  document.getElementById('inventory').innerHTML = state.inventory.length
    ? state.inventory.map((i) => `<span class="item">${ITEM_NAMES[i] || i}</span>`).join('')
    : '<span class="item empty">Pockets empty</span>';
  const end = document.getElementById('endscreen');
  if (state.status !== 'playing') {
    end.hidden = false;
    end.querySelector('h2').textContent = state.status === 'won' ? '🕯️ The Light Holds' : '🌊 The Light Went Out';
    end.querySelector('p').textContent = state.status === 'won'
      ? `Lit with the storm at ${state.storm}%, in ${state.moves} moves.${state.flags.shellTaken ? ' And the shell made it through the night too.' : ''}`
      : `The lamp never caught. ${state.moves} moves, and the sea took the rest.`;
  } else {
    end.hidden = true;
  }
}

document.getElementById('restart').addEventListener('click', () => { state = newGame(); render(); });
render();
