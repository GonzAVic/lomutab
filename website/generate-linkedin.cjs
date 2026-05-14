// node generate-linkedin.js
const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const W = 1200;
const H = 628;
const PAD = 24;
const GAP = 12;
const R = 12; // card radius

// Column layout
const C1X = PAD,        C1W = 234;
const C2X = PAD + C1W + GAP,       C2W = 382;
const C3X = C2X + C2W + GAP,       C3W = 234;
const C4X = C3X + C3W + GAP,       C4W = 266;
// C4 bleeds to 1176; right 24px is faded

const ROW_H = H - PAD * 2; // 580

// Col 1 heights
const CLOCK_H   = 122;
const POMO_H    = 200;
const BOOK_H    = ROW_H - CLOCK_H - POMO_H - GAP * 2; // 234

// Col 2 heights
const NOTES_H   = 362;
const WCLOCK_H  = ROW_H - NOTES_H - GAP; // 206

// Col 3 heights
const CAL_H     = 196;
const COLOR_H   = 166;
const HOOK_H    = ROW_H - CAL_H - COLOR_H - GAP * 2; // 194

// Colors
const BG1    = '#0b0b13';
const BG2    = '#0f0f1c';
const CBGA   = '#14141e';
const CBGB   = '#1a1a2a';
const BORDER = '#1e1e2e';
const PRIM   = '#e8e8f0';
const SEC    = '#8888aa';
const MUTED  = '#50506a';
const ACC    = '#7c6bf0';
const GRN    = '#4ade80';
const ORG    = '#fb923c';
const BLU    = '#60a5fa';
const PNK    = '#f472b6';
const YLW    = '#fbbf24';

const FONT = "'Helvetica Neue', Arial, sans-serif";
const MONO = "'Courier New', monospace";

function card(x, y, w, h, inner = '') {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${R}" fill="${CBGA}" stroke="${BORDER}" stroke-width="1"/>${inner}`;
}

function label(x, y, text) {
  return `<text x="${x}" y="${y}" font-family="${FONT}" font-size="9" letter-spacing="1.5" fill="${MUTED}">${text}</text>`;
}

// ── Clock ─────────────────────────────────────────────────────────────────────
function clockCard() {
  const x = C1X, y = PAD, w = C1W, h = CLOCK_H;
  const lx = x + 16;
  return card(x, y, w, h, `
    ${label(lx, y + 20, 'CLOCK')}
    <text x="${lx}" y="${y + 65}" font-family="${FONT}" font-size="44" font-weight="700" fill="${PRIM}">14:32</text>
    <text x="${lx}" y="${y + 84}" font-family="${FONT}" font-size="11" fill="${SEC}">Wednesday, May 13</text>
    <text x="${lx}" y="${y + 100}" font-family="${FONT}" font-size="10" fill="${MUTED}">Local time</text>
  `);
}

// ── Pomodoro ──────────────────────────────────────────────────────────────────
function pomodoroCard() {
  const x = C1X, y = PAD + CLOCK_H + GAP, w = C1W, h = POMO_H;
  const cx = x + w / 2;
  const cy = y + h / 2 + 2;
  const r = 56;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - 0.62); // 62% done

  const dotY = y + h - 22;
  const dots = [0,1,2,3].map(i => {
    const filled = i < 2;
    return `<circle cx="${x + w/2 - 28 + i * 19}" cy="${dotY}" r="5" fill="${filled ? ACC : BORDER}"/>`;
  }).join('');

  return card(x, y, w, h, `
    ${label(cx - 28, y + 20, 'POMODORO')}
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${BORDER}" stroke-width="7"/>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${ACC}" stroke-width="7"
      stroke-dasharray="${circ.toFixed(2)}" stroke-dashoffset="${offset.toFixed(2)}"
      stroke-linecap="round" transform="rotate(-90 ${cx} ${cy})"/>
    <text x="${cx}" y="${cy - 6}" text-anchor="middle" font-family="${FONT}" font-size="9" letter-spacing="1" fill="${ACC}">FOCUS</text>
    <text x="${cx}" y="${cy + 20}" text-anchor="middle" font-family="${FONT}" font-size="26" font-weight="700" fill="${PRIM}">24:15</text>
    ${dots}
    <text x="${cx}" y="${y + h - 7}" text-anchor="middle" font-family="${FONT}" font-size="9" fill="${MUTED}">Session 2 of 4</text>
  `);
}

// ── Bookmarks ─────────────────────────────────────────────────────────────────
function bookmarksCard() {
  const x = C1X, y = PAD + CLOCK_H + POMO_H + GAP * 2, w = C1W, h = BOOK_H;

  const items = [
    { icon: 'GH', label: 'github.com/workspace',  c: PRIM },
    { icon: 'Fi', label: 'figma.com / designs',    c: PNK  },
    { icon: 'Li', label: 'linear.app / sprints',   c: BLU  },
    { icon: 'VE', label: 'vercel.com / projects',  c: PRIM },
    { icon: 'No', label: 'notion.so / roadmap',    c: PRIM },
  ];

  const rows = items.map((item, i) => {
    const iy = y + 44 + i * 37;
    return `
      <rect x="${x + 12}" y="${iy - 11}" width="${w - 24}" height="30" rx="7" fill="${CBGB}"/>
      <rect x="${x + 16}" y="${iy - 7}" width="18" height="18" rx="4" fill="${item.c}22"/>
      <text x="${x + 25}" y="${iy + 5}" text-anchor="middle" font-family="${FONT}" font-size="8" font-weight="700" fill="${item.c}">${item.icon}</text>
      <text x="${x + 40}" y="${iy + 5}" font-family="${FONT}" font-size="11" fill="${SEC}">${item.label}</text>
    `;
  }).join('');

  return `
    ${card(x, y, w, h, `
      ${label(x + 16, y + 20, 'BOOKMARKS')}
      ${rows}
    `)}
    <defs>
      <linearGradient id="bkFade" x1="0" y1="0" x2="0" y2="1">
        <stop offset="55%" stop-color="${CBGA}" stop-opacity="0"/>
        <stop offset="100%" stop-color="${CBGA}" stop-opacity="1"/>
      </linearGradient>
    </defs>
    <rect x="${x+1}" y="${y + h/2}" width="${w-2}" height="${h/2 - 1}" fill="url(#bkFade)" rx="0"/>
  `;
}

// ── Notes ─────────────────────────────────────────────────────────────────────
function notesCard() {
  const x = C2X, y = PAD, w = C2W, h = NOTES_H;

  // toolbar
  const tbH = 34;
  const tb = `
    <rect x="${x}" y="${y}" width="${w}" height="${tbH}" rx="${R} ${R} 0 0" fill="${CBGB}"/>
    <rect x="${x}" y="${y + tbH - 1}" width="${w}" height="1" fill="${BORDER}"/>
    ${['B','I','U'].map((t, i) => `
      <rect x="${x + 12 + i * 26}" y="${y + 7}" width="20" height="20" rx="5" fill="${i === 0 ? ACC + '30' : 'transparent'}"/>
      <text x="${x + 22 + i * 26}" y="${y + 21}" text-anchor="middle" font-family="${FONT}" font-size="12" font-weight="${t==='B'?'700':'400'}" font-style="${t==='I'?'italic':'normal'}" fill="${i===0?ACC:SEC}">${t}</text>
    `).join('')}
    <text x="${x + 92}" y="${y + 21}" font-family="${FONT}" font-size="12" fill="${MUTED}">|</text>
    <text x="${x + 104}" y="${y + 21}" font-family="${FONT}" font-size="11" fill="${SEC}">H1</text>
    <text x="${x + 126}" y="${y + 21}" font-family="${FONT}" font-size="11" fill="${SEC}">H2</text>
    <text x="${x + 150}" y="${y + 21}" font-family="${FONT}" font-size="12" fill="${MUTED}">|</text>
    <text x="${x + 162}" y="${y + 21}" font-family="${FONT}" font-size="13" fill="${SEC}">&#8801;</text>
    <text x="${x + 182}" y="${y + 21}" font-family="${FONT}" font-size="13" fill="${SEC}">&#8226;</text>
  `;

  // Heading
  const lx = x + 18;
  const ty = y + tbH + 20;
  const content = `
    <text x="${lx}" y="${ty + 18}" font-family="${FONT}" font-size="15" font-weight="700" fill="${PRIM}">Browser workspace notes</text>
    <text x="${lx}" y="${ty + 46}" font-family="${FONT}" font-size="12" fill="${SEC}">When tools live in separate tabs, context gets lost</text>
    <text x="${lx}" y="${ty + 62}" font-family="${FONT}" font-size="12" fill="${SEC}">between them. The browser is where work happens —</text>
    <text x="${lx}" y="${ty + 78}" font-family="${FONT}" font-size="12" fill="${SEC}">everything should feel connected.</text>
    <text x="${lx}" y="${ty + 108}" font-family="${FONT}" font-size="12" font-weight="600" fill="${PRIM}">Key patterns noticed:</text>
    <text x="${lx}" y="${ty + 126}" font-family="${FONT}" font-size="12" fill="${SEC}">&#8212; Switching tabs to check a note breaks flow</text>
    <text x="${lx}" y="${ty + 142}" font-family="${FONT}" font-size="12" fill="${SEC}">&#8212; Clipboard history as ambient context layer</text>
    <text x="${lx}" y="${ty + 158}" font-family="${FONT}" font-size="12" fill="${SEC}">&#8212; Timer awareness changes work rhythm</text>
  `;

  // Checkboxes
  const checks = [
    { done: true,  t: 'Reduce context switching between tools' },
    { done: true,  t: 'Keep workflows connected in one space' },
    { done: false, t: 'Make it feel like one thing, not many' },
  ];
  const chy = ty + 188;
  const checkItems = checks.map((c, i) => {
    const cy2 = chy + i * 26;
    return `
      <rect x="${lx}" y="${cy2 - 10}" width="14" height="14" rx="3" fill="${c.done ? ACC : 'transparent'}" stroke="${c.done ? ACC : MUTED}" stroke-width="1.5"/>
      ${c.done ? `<text x="${lx + 7}" y="${cy2 + 1}" text-anchor="middle" font-family="${FONT}" font-size="9" fill="white">✓</text>` : ''}
      <text x="${lx + 22}" y="${cy2 + 1}" font-family="${FONT}" font-size="12" fill="${c.done ? MUTED : SEC}">${c.t}</text>
    `;
  }).join('');

  // Cursor
  const cursorY = chy + 3 * 26 + 14;

  return card(x, y, w, h, `
    ${tb}
    ${content}
    ${checkItems}
    <rect x="${lx}" y="${cursorY}" width="2" height="15" rx="1" fill="${ACC}" opacity="0.9"/>
    <text x="${lx + 6}" y="${cursorY + 12}" font-family="${FONT}" font-size="12" fill="${MUTED}">One workspace for the whole day&#x2026;</text>
  `);
}

// ── World Clock ───────────────────────────────────────────────────────────────
function worldClockCard() {
  const x = C2X, y = PAD + NOTES_H + GAP, w = C2W, h = WCLOCK_H;

  const zones = [
    { city: 'San Francisco', time: '06:32', offset: 'UTC−7', c: BLU  },
    { city: 'New York',      time: '09:32', offset: 'UTC−4', c: GRN  },
    { city: 'London',        time: '14:32', offset: 'UTC+1', c: ORG  },
    { city: 'Tokyo',         time: '22:32', offset: 'UTC+9', c: PNK  },
  ];

  const rowH = (h - 44) / zones.length;
  const rows = zones.map((z, i) => {
    const ry = y + 38 + i * rowH + rowH / 2;
    return `
      <circle cx="${x + 20}" cy="${ry}" r="4" fill="${z.c}"/>
      <text x="${x + 34}" y="${ry + 4}" font-family="${FONT}" font-size="12" fill="${SEC}">${z.city}</text>
      <text x="${x + w - 74}" y="${ry + 4}" font-family="${FONT}" font-size="13" font-weight="600" fill="${PRIM}">${z.time}</text>
      <text x="${x + w - 14}" y="${ry + 4}" text-anchor="end" font-family="${FONT}" font-size="9" fill="${MUTED}">${z.offset}</text>
    `;
  }).join('');

  return card(x, y, w, h, `
    ${label(x + 16, y + 20, 'WORLD CLOCK')}
    <line x1="${x + 1}" y1="${y + 28}" x2="${x + w - 1}" y2="${y + 28}" stroke="${BORDER}" stroke-width="1"/>
    ${rows}
  `);
}

// ── Calendar ──────────────────────────────────────────────────────────────────
function calendarCard() {
  const x = C3X, y = PAD, w = C3W, h = CAL_H;
  const days = ['M','T','W','T','F','S','S'];
  const cellW = (w - 28) / 7;

  const headers = days.map((d, i) =>
    `<text x="${x + 14 + i * cellW + cellW/2}" y="${y + 48}" text-anchor="middle" font-family="${FONT}" font-size="10" fill="${MUTED}">${d}</text>`
  ).join('');

  // May 2026 starts on Friday (index 4 in Mon-based)
  let day = 1;
  const cells = [];
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 7; col++) {
      if (row === 0 && col < 4) continue;
      if (day > 31) break;
      const dx = x + 14 + col * cellW + cellW / 2;
      const dy = y + 66 + row * 24;
      const isToday = day === 13;
      const isPast  = day < 13;
      if (isToday) {
        cells.push(`<circle cx="${dx}" cy="${dy - 8}" r="11" fill="${ACC}"/>`);
      }
      cells.push(`<text x="${dx}" y="${dy}" text-anchor="middle" font-family="${FONT}" font-size="11" font-weight="${isToday?'700':'400'}" fill="${isToday?'white':isPast?MUTED:SEC}">${day}</text>`);
      day++;
    }
  }

  return card(x, y, w, h, `
    ${label(x + 16, y + 20, 'CALENDAR')}
    <text x="${x + w/2}" y="${y + 36}" text-anchor="middle" font-family="${FONT}" font-size="12" font-weight="600" fill="${PRIM}">May 2026</text>
    ${headers}
    ${cells.join('')}
  `);
}

// ── Color Tools ───────────────────────────────────────────────────────────────
function colorCard() {
  const x = C3X, y = PAD + CAL_H + GAP, w = C3W, h = COLOR_H;

  const sw = [ACC, GRN, ORG, '#f87171', BLU, PNK, '#a3e635', YLW];
  const swatches = sw.map((c, i) =>
    `<rect x="${x + 14 + i * 25}" y="${y + 90}" width="20" height="20" rx="5" fill="${c}"/>`
  ).join('');

  return card(x, y, w, h, `
    ${label(x + 16, y + 20, 'COLOR TOOLS')}
    <rect x="${x + 14}" y="${y + 30}" width="44" height="44" rx="9" fill="${ACC}"/>
    <rect x="${x + 64}" y="${y + 30}" width="${w - 78}" height="20" rx="4" fill="${CBGB}"/>
    <text x="${x + 72}" y="${y + 44}" font-family="${MONO}" font-size="11" fill="${PRIM}">#7C6BF0</text>
    <rect x="${x + 64}" y="${y + 54}" width="${w - 78}" height="20" rx="4" fill="${CBGB}"/>
    <text x="${x + 72}" y="${y + 68}" font-family="${MONO}" font-size="11" fill="${SEC}">124  107  240</text>
    ${swatches}
    <text x="${x + 14}" y="${y + h - 10}" font-family="${FONT}" font-size="10" fill="${MUTED}">HEX  ·  RGB  ·  HSL</text>
  `);
}

// ── Webhook Triggers ──────────────────────────────────────────────────────────
function webhookCard() {
  const x = C3X, y = PAD + CAL_H + COLOR_H + GAP * 2, w = C3W, h = HOOK_H;

  const btns = [
    { method: 'POST', label: 'n8n workflow',  c: GRN, status: '✓ done'   },
    { method: 'POST', label: 'Deploy build',  c: ORG, status: '2m ago'   },
    { method: 'GET',  label: 'Check status',  c: BLU, status: ''         },
    { method: 'PUT',  label: 'Update config', c: PNK, status: ''         },
  ];

  const bh = (h - 44) / btns.length;
  const rows = btns.map((b, i) => {
    const by = y + 36 + i * bh + bh / 2;
    return `
      <rect x="${x + 12}" y="${by - 11}" width="${w - 24}" height="28" rx="6" fill="${CBGB}"/>
      <rect x="${x + 16}" y="${by - 7}" width="32" height="16" rx="3" fill="${b.c}22"/>
      <text x="${x + 32}" y="${by + 4}" text-anchor="middle" font-family="${MONO}" font-size="9" font-weight="700" fill="${b.c}">${b.method}</text>
      <text x="${x + 54}" y="${by + 4}" font-family="${FONT}" font-size="11" fill="${SEC}">${b.label}</text>
      ${b.status ? `<text x="${x + w - 14}" y="${by + 4}" text-anchor="end" font-family="${FONT}" font-size="9" fill="${b.status.startsWith('✓') ? GRN : MUTED}">${b.status}</text>` : ''}
    `;
  }).join('');

  return card(x, y, w, h, `
    ${label(x + 16, y + 20, 'TRIGGERS')}
    ${rows}
  `);
}

// ── Side Panel (Clipboard strip) ──────────────────────────────────────────────
function panelStrip() {
  const x = C4X, y = PAD, w = C4W, h = ROW_H;

  const clips = [
    { text: 'git push origin main',       age: 'just now' },
    { text: 'workspace.getModules()',      age: '2 min ago' },
    { text: '#7c6bf0',                     age: '5 min ago' },
    { text: 'https://lomutab.com/share/x8', age: '8 min ago' },
    { text: 'border-radius: 12px',        age: '12 min ago' },
    { text: 'const ctx = useContext()',    age: '18 min ago' },
    { text: 'display: grid; gap: 12px',   age: '22 min ago' },
  ];

  const itemH = 60;
  const items = clips.map((c, i) => {
    const iy = y + 44 + i * itemH;
    const shortText = c.text.length > 22 ? c.text.slice(0, 22) + '…' : c.text;
    return `
      <rect x="${x + 10}" y="${iy - 12}" width="${w - 20}" height="48" rx="8" fill="${CBGB}"/>
      <rect x="${x + 14}" y="${iy - 6}" width="3" height="22" rx="2" fill="${ACC}55"/>
      <text x="${x + 22}" y="${iy + 6}" font-family="${MONO}" font-size="10" fill="${SEC}">${shortText}</text>
      <text x="${x + 22}" y="${iy + 22}" font-family="${FONT}" font-size="9" fill="${MUTED}">${c.age}</text>
    `;
  }).join('');

  return `
    ${card(x, y, w, h, `
      ${label(x + 14, y + 20, 'CLIPBOARD')}
      <line x1="${x + 1}" y1="${y + 28}" x2="${x + w - 1}" y2="${y + 28}" stroke="${BORDER}" stroke-width="1"/>
      ${items}
    `)}
    <defs>
      <linearGradient id="panFade" x1="0" y1="0" x2="1" y2="0">
        <stop offset="40%" stop-color="${CBGA}" stop-opacity="0"/>
        <stop offset="100%" stop-color="${BG1}"  stop-opacity="1"/>
      </linearGradient>
    </defs>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${R}" fill="url(#panFade)"/>
  `;
}

// ── Compose ───────────────────────────────────────────────────────────────────
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="${W}" y2="${H}" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${BG1}"/>
      <stop offset="100%" stop-color="${BG2}"/>
    </linearGradient>
    <radialGradient id="glow" cx="45%" cy="50%" r="55%">
      <stop offset="0%" stop-color="#7c6bf0" stop-opacity="0.06"/>
      <stop offset="100%" stop-color="#7c6bf0" stop-opacity="0"/>
    </radialGradient>
    <!-- Vignette -->
    <radialGradient id="vig" cx="50%" cy="50%" r="75%">
      <stop offset="0%"   stop-color="black" stop-opacity="0"/>
      <stop offset="100%" stop-color="black" stop-opacity="0.45"/>
    </radialGradient>
  </defs>

  <rect width="${W}" height="${H}" fill="url(#bg)"/>
  <rect width="${W}" height="${H}" fill="url(#glow)"/>

  ${clockCard()}
  ${pomodoroCard()}
  ${bookmarksCard()}
  ${notesCard()}
  ${worldClockCard()}
  ${calendarCard()}
  ${colorCard()}
  ${webhookCard()}
  ${panelStrip()}

  <!-- Vignette overlay -->
  <rect width="${W}" height="${H}" fill="url(#vig)"/>
</svg>`;

// Output
const outDir = path.join(__dirname, 'public/assets');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'linkedin-sneak-peek.svg'), svg);

sharp(Buffer.from(svg))
  .png()
  .toFile(path.join(outDir, 'linkedin-sneak-peek.png'))
  .then(info => {
    console.log('✓ linkedin-sneak-peek.png saved to website/public/assets/');
    console.log(`  ${info.width}×${info.height}px`);
  })
  .catch(err => {
    console.error('Error:', err.message);
    console.log('SVG saved at website/public/assets/linkedin-sneak-peek.svg — open in browser to preview');
  });
