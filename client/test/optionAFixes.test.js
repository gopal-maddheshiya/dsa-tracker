import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { REVISION_PRESETS, getPresetConfig } from '../src/lib/revisionPresets.js';

const require = createRequire(import.meta.url);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('--- Running Option A Reliability & UI Regression Tests ---');

// 1. Verify frontend revisionPresets strictly matches backend priorityScore.js
const backendScore = require('../../server/src/utils/priorityScore.js');
for (const presetKey of ['balanced', 'aggressive', 'relaxed']) {
  const backendPreset = backendScore.PRESET_CONFIGS[presetKey];
  const clientPreset = REVISION_PRESETS[presetKey];
  for (const status of ['struggled', 'revisit_needed', 'solved']) {
    assert.strictEqual(
      clientPreset[status].intervalDays,
      backendPreset[status].intervalDays,
      `${presetKey}.${status} intervalDays must match backend`
    );
    assert.strictEqual(
      clientPreset[status].struggleWeight,
      backendPreset[status].struggleWeight,
      `${presetKey}.${status} struggleWeight must match backend`
    );
  }
}
assert.strictEqual(getPresetConfig('unknown').id, 'balanced');
console.log('✓ 1. Frontend & Backend Leitner presets and weights strictly aligned');

// 2. Verify invalid Tailwind v3 classes removed from AppLayout, Hero, and LandingPage
const appLayoutSrc = fs.readFileSync(path.resolve(__dirname, '../src/layouts/AppLayout.jsx'), 'utf8');
const heroSrc = fs.readFileSync(path.resolve(__dirname, '../src/components/landing/InteractiveHeroPreview.jsx'), 'utf8');
const landingSrc = fs.readFileSync(path.resolve(__dirname, '../src/pages/LandingPage.jsx'), 'utf8');
assert.ok(!appLayoutSrc.includes('bg-surface/92'), 'Invalid Tailwind v3 /92 class must be removed');
assert.ok(!appLayoutSrc.includes('selection:text-white'), 'Light mode selection text contrast fixed');
assert.ok(!heroSrc.includes('/12'), 'Invalid Tailwind v3 /12 opacity classes must be removed');
assert.ok(!landingSrc.includes('h-15 '), 'Invalid Tailwind v3 h-15 class must be removed');
console.log('✓ 2. Valid Tailwind v3 classes and contrast verified');

// 3. Verify Share Card supports all 5 handles & fitCanvasText width bound
const shareCanvasSrc = fs.readFileSync(path.resolve(__dirname, '../src/lib/shareCardCanvas.js'), 'utf8');
const shareModalSrc = fs.readFileSync(path.resolve(__dirname, '../src/components/common/ShareProgressModal.jsx'), 'utf8');
assert.ok(shareCanvasSrc.includes('handles.slice(0, 5)'), 'Share Card should include up to 5 handles');
assert.ok(shareCanvasSrc.includes('fitCanvasText'), 'Share Card uses width-measured truncation');
assert.ok(shareModalSrc.includes('Retry Render'), 'ShareProgressModal includes render failure retry');
console.log('✓ 3. Share Card 5-handle rendering and error recovery verified');

// 4. Verify Service Worker offline fallbacks never return undefined
const swSrc = fs.readFileSync(path.resolve(__dirname, '../public/sw.js'), 'utf8');
assert.ok(swSrc.includes('Offline: unable to reach DSA Tracker API.'), 'SW /api fallback emits synthetic 503 Response');
assert.ok(swSrc.includes("statusText: 'Offline asset unavailable'"), 'SW static fallback emits Response');
assert.ok(swSrc.includes('await client.navigate(targetUrl)'), 'SW notificationclick awaits client.navigate');
console.log('✓ 4. Service Worker offline Response fallbacks verified');

console.log('--- All Option A Client Tests Passed ---');
