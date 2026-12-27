// check-margins.mjs — verifica márgenes laterales y overflow horizontal del landing.
//
// Uso:
//   node tools/check-margins.mjs                       # revisa index.html local en 390px
//   node tools/check-margins.mjs https://vetypet.vloomy.com/ --widths=390,500,768
//
// Requiere Playwright con Chromium cacheado (npm i playwright@1.64.0 usa el build 1248
// de ~/Library/Caches/ms-playwright; no se necesita descargar nada más).
//
// Historial: este chequeo nació de un bug real — reglas .nav/.hero/.section con
// padding abreviado anulaban el padding horizontal de .wrap (commit 0a0e948).

import { chromium } from 'playwright';

const argTarget = process.argv[2] && !process.argv[2].startsWith('--')
  ? process.argv[2]
  : 'index.html';
const widthsArg = process.argv.find((a) => a.startsWith('--widths='));
const widths = (widthsArg ? widthsArg.split('=')[1] : '390,500')
  .split(',')
  .map((n) => parseInt(n, 10))
  .filter(Boolean);

const target = /^(https?:)?\/\//.test(argTarget)
  ? argTarget
  : new URL(argTarget, `file://${process.cwd()}/`).href;

// Selectores que deben respetar el padding lateral de .wrap (24px).
const selectors = ['.hero h1', '.hero p.lead', '.feature', '.download', '.contact .sub'];
const EXPECTED_PAD = 24;
const TOLERANCE = 2;

const browser = await chromium.launch();
let failed = false;

for (const width of widths) {
  const page = await browser.newPage({ viewport: { width, height: 844 } });
  await page.goto(target, { waitUntil: 'networkidle' }).catch(() => page.goto(target));
  await page.waitForTimeout(400);

  const result = await page.evaluate((selectors) => {
    const edge = (sel) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { left: Math.round(r.left), right: Math.round(window.innerWidth - r.right) };
    };
    const edges = {};
    for (const sel of selectors) edges[sel] = edge(sel);
    return {
      edges,
      overflow: document.documentElement.scrollWidth > window.innerWidth,
    };
  }, selectors);

  console.log(`\nancho ${width}px — ${target}`);
  // En ≤620px el layout es de una columna: todos los bloques deben quedar a
  // EXPECTED_PAD de ambos bordes. En anchos mayores hay columnas múltiples y
  // elementos centrados, así que solo exigimos el mínimo de respiro a cada lado.
  const exact = width <= 620;
  for (const sel of selectors) {
    const e = result.edges[sel];
    if (!e) {
      console.log(`  ✗ ${sel}: no encontrado en la página`);
      failed = true;
      continue;
    }
    const ok = exact
      ? Math.abs(e.left - EXPECTED_PAD) <= TOLERANCE &&
        Math.abs(e.right - EXPECTED_PAD) <= TOLERANCE
      : e.left >= EXPECTED_PAD - TOLERANCE && e.right >= EXPECTED_PAD - TOLERANCE;
    console.log(
      `  ${ok ? '✓' : '✗'} ${sel}: left=${e.left}px right=${e.right}px (${exact ? `esperado ${EXPECTED_PAD}±${TOLERANCE}` : `mínimo ${EXPECTED_PAD - TOLERANCE}`})`
    );
    if (!ok) failed = true;
  }
  if (result.overflow) {
    console.log('  ✗ overflow horizontal detectado');
    failed = true;
  } else {
    console.log('  ✓ sin overflow horizontal');
  }
  await page.close();
}

await browser.close();
process.exit(failed ? 1 : 0);
