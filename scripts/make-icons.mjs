// Builds the PWA icons from the mascot's head: node scripts/make-icons.mjs [--svg-only] [--out <dir>]
// Writes icons/icon.svg, favicon-32.png, icon-192.png, icon-512.png and apple-touch-icon.png (180, opaque),
// plus docs/mascot.svg (El Titán full body, for the README).
// The PNGs are drawn by Google Chrome through playwright-core (`npm install` once): no other tools. --svg-only skips them;
// --out <dir> writes the PNGs to another folder, to compare them with the committed ones before replacing them.
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const Titan = require(join(root, 'mascot.js'));
const outDir = join(root, 'icons');
mkdirSync(outDir, { recursive: true });
const outArg = process.argv.indexOf('--out');
const pngDir = outArg > 0 ? process.argv[outArg + 1] : outDir;

const NAVY = '#1b2340', RED = '#e63946', GOLD = '#ffc72c', INK = '#1a1a2e';

// Burst rays around the centre, alternating red and navy.
function burst(cx, cy, r, n = 20) {
  let out = '';
  for (let i = 0; i < n; i += 2) {
    const a0 = (i * 2 * Math.PI) / n, a1 = ((i + 1) * 2 * Math.PI) / n;
    const p = (a) => `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
    out += `<polygon points="${cx},${cy} ${p(a0)} ${p(a1)}" fill="${RED}" opacity="0.55"/>`;
  }
  return out;
}

// The head's viewBox is 108 wide; drawn at 340 px its mask stays well inside the
// maskable safe circle (radius 205 around 256,256).
const HEAD = 340;
const head = Titan.head('idle').replace(
  '<svg ',
  `<svg x="${256 - HEAD / 2}" y="${256 - HEAD / 2 - 6}" width="${HEAD}" height="${HEAD}" `,
);

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
<rect width="512" height="512" fill="${NAVY}"/>
<clipPath id="safe"><circle cx="256" cy="256" r="205"/></clipPath>
<g clip-path="url(#safe)">${burst(256, 256, 260)}</g>
<circle cx="256" cy="256" r="196" fill="none" stroke="${GOLD}" stroke-width="12"/>
<circle cx="256" cy="256" r="182" fill="none" stroke="${RED}" stroke-width="6"/>
<circle cx="256" cy="256" r="202" fill="none" stroke="${INK}" stroke-width="3"/>
${head}
</svg>
`;

const svgPath = join(outDir, 'icon.svg');
writeFileSync(svgPath, svg);

// The README mascot: a standalone SVG that GitHub can show through <img> (no CSS, no scripts).
mkdirSync(join(root, 'docs'), { recursive: true });
writeFileSync(join(root, 'docs', 'mascot.svg'), Titan.svg('cheer') + '\n');
process.stdout.write('icon.svg\ndocs/mascot.svg\n');
if (process.argv.includes('--svg-only')) process.exit(0);

const { chromium } = await import('playwright-core');
const browser = await chromium.launch({ channel: 'chrome' });
mkdirSync(pngDir, { recursive: true });
for (const [name, size] of [['favicon-32.png', 32], ['icon-192.png', 192], ['icon-512.png', 512], ['apple-touch-icon.png', 180]]) {
  const page = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
  await page.setContent(`<style>html,body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`);
  await page.screenshot({ path: join(pngDir, name) });
  await page.close();
  process.stdout.write(`${name} ${size}\n`);
}
await browser.close();
