// node generate-problem-exploration.cjs
const sharp = require('sharp');
const fs    = require('fs');
const path  = require('path');

const W = 1200, H = 628;

// Brand colors
const BG1   = '#09090f';
const BG2   = '#0d0d1c';
const P1    = '#6366f1'; // brand purple
const P2    = '#818cf8'; // lighter
const P3    = '#4338ca'; // deeper
const P4    = '#7c6bf0'; // extension accent

// Shapes: [cx, cy, w, h, rx, rotDeg, opacity, filled, color]
// Scattered across canvas — varied sizes, rotations, fill/stroke mix
const shapes = [
  // Larger anchors
  [ 112,  88, 52, 52, 10,  14, 0.82, true,  P1 ],
  [ 978, 488, 46, 46,  9,  -9, 0.72, true,  P3 ],
  [ 218, 492, 56, 56, 11, -16, 0.65, true,  P2 ],
  [1058, 118, 48, 48, 10,  22, 0.70, true,  P1 ],
  [ 642, 156, 38, 38,  8,   6, 0.55, false, P2 ],

  // Medium — mix of filled and outlined
  [ 358, 204, 30, 30,  7,   9, 0.75, true,  P1 ],
  [ 752, 358, 32, 32,  7, -13, 0.62, false, P2 ],
  [ 452, 508, 28, 28,  6,   5, 0.68, true,  P4 ],
  [ 856, 188, 34, 34,  8,  -6, 0.74, true,  P1 ],
  [ 162, 334, 30, 30,  7,  19, 0.52, false, P3 ],
  [ 904, 322, 26, 26,  6,   4, 0.66, true,  P2 ],
  [ 554,  78, 24, 24,  6,  -8, 0.70, false, P1 ],
  [1106, 354, 32, 32,  7,  15, 0.62, true,  P4 ],
  [ 384, 426, 28, 28,  7, -11, 0.68, true,  P3 ],
  [ 680, 282, 20, 20,  5, -12, 0.58, true,  P1 ],
  [ 520, 380, 24, 24,  6,   7, 0.60, false, P2 ],

  // Small — texture layer
  [  82, 204, 14, 14,  4,  26, 0.55, true,  P1 ],
  [ 284, 144, 13, 13,  4, -16, 0.60, true,  P2 ],
  [ 702, 510, 16, 16,  4,   9, 0.52, false, P3 ],
  [1002, 258, 15, 15,  4, -21, 0.62, true,  P1 ],
  [ 488, 304, 12, 12,  3,  11, 0.48, false, P4 ],
  [ 152, 568, 18, 18,  5,   6, 0.55, true,  P2 ],
  [ 762, 122, 14, 14,  4,  -9, 0.58, true,  P1 ],
  [ 606, 428, 16, 16,  4,  16, 0.48, false, P3 ],
  [ 326, 568, 13, 13,  3,  -6, 0.52, true,  P2 ],
  [ 944, 538, 17, 17,  4,  13, 0.60, true,  P4 ],
  [1124, 488, 13, 13,  4, -19, 0.48, true,  P1 ],
  [  52, 428, 14, 14,  4,   9, 0.44, false, P2 ],
  [ 838, 462, 11, 11,  3,  -4, 0.52, true,  P3 ],
  [ 192, 248, 12, 12,  3,  14, 0.50, false, P1 ],
];

// Faint dashed connections — [x1,y1, x2,y2, opacity]
const lines = [
  [ 112,  88, 358, 204, 0.22 ],
  [ 358, 204, 642, 156, 0.18 ],
  [ 856, 188, 1058, 118, 0.22 ],
  [ 752, 358,  904, 322, 0.24 ],
  [ 218, 492,  384, 426, 0.20 ],
  [ 978, 488,  944, 538, 0.24 ],
  [ 452, 508,  326, 568, 0.18 ],
  [ 554,  78,  762, 122, 0.20 ],
  [ 680, 282,  752, 358, 0.18 ],
  [1106, 354, 1058, 118, 0.19 ],
];

function shapeToSvg([cx, cy, w, h, rx, rot, op, filled, color]) {
  const x = cx - w / 2;
  const y = cy - h / 2;
  const fill   = filled ? color : 'none';
  const stroke = filled ? 'none' : color;
  const sw     = filled ? 0 : 1.5;
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}"
    fill="${fill}" stroke="${stroke}" stroke-width="${sw}" opacity="${op}"
    transform="rotate(${rot} ${cx} ${cy})"/>`;
}

function lineToSvg([x1, y1, x2, y2, op]) {
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"
    stroke="${P2}" stroke-width="1" stroke-dasharray="4 6" opacity="${op}"/>`;
}

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="${W}" y2="${H}" gradientUnits="userSpaceOnUse">
      <stop offset="0%"   stop-color="${BG1}"/>
      <stop offset="100%" stop-color="${BG2}"/>
    </linearGradient>

    <!-- Multiple soft glows scattered like the shapes themselves -->
    <radialGradient id="glow1" cx="72%" cy="28%" r="50%">
      <stop offset="0%" stop-color="${P1}" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="${P1}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="glow2" cx="20%" cy="75%" r="44%">
      <stop offset="0%" stop-color="${P3}" stop-opacity="0.18"/>
      <stop offset="100%" stop-color="${P3}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="glow3" cx="52%" cy="48%" r="35%">
      <stop offset="0%" stop-color="${P2}" stop-opacity="0.12"/>
      <stop offset="100%" stop-color="${P2}" stop-opacity="0"/>
    </radialGradient>

    <!-- Vignette -->
    <radialGradient id="vig" cx="50%" cy="50%" r="72%">
      <stop offset="0%"   stop-color="black" stop-opacity="0"/>
      <stop offset="100%" stop-color="black" stop-opacity="0.45"/>
    </radialGradient>
  </defs>

  <!-- Background -->
  <rect width="${W}" height="${H}" fill="url(#bg)"/>
  <rect width="${W}" height="${H}" fill="url(#glow1)"/>
  <rect width="${W}" height="${H}" fill="url(#glow2)"/>
  <rect width="${W}" height="${H}" fill="url(#glow3)"/>

  <!-- Dashed connection lines (faint) -->
  ${lines.map(lineToSvg).join('\n  ')}

  <!-- Scattered shapes -->
  ${shapes.map(shapeToSvg).join('\n  ')}

  <!-- Vignette -->
  <rect width="${W}" height="${H}" fill="url(#vig)"/>
</svg>`;

const outDir = path.join(__dirname, 'public/assets');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'problem-exploration.svg'), svg);

sharp(Buffer.from(svg))
  .png()
  .toFile(path.join(outDir, 'problem-exploration.png'))
  .then(info => console.log(`✓ problem-exploration.png  ${info.width}×${info.height}px`))
  .catch(err  => console.error(err.message));
