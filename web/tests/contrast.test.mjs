import test from 'node:test';
import assert from 'node:assert/strict';

const lum = (hex) => {
  const c = hex.replace('#', '').match(/../g).map((h) => parseInt(h, 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

const pairs = [
  ['ink on white', '#172B40', '#FFFFFF', 4.5],
  ['ink on background', '#172B40', '#EAF3F9', 4.5],
  ['navy on white', '#123B67', '#FFFFFF', 4.5],
  ['navy on background', '#123B67', '#EAF3F9', 4.5],
  ['teal on white (text)', '#167D8D', '#FFFFFF', 4.5],
  ['white on teal (buttons)', '#FFFFFF', '#167D8D', 4.5],
  ['white on navy', '#FFFFFF', '#123B67', 4.5],
  ['muted on white', '#4A627A', '#FFFFFF', 4.5],
  ['muted on background', '#4A627A', '#EAF3F9', 4.5],
  ['tealDark on tealSoft', '#0F5F6C', '#DDF2F5', 4.5],
  ['ok on okBg', '#047857', '#ECFDF5', 4.5],
  ['caution on cautionBg', '#B45309', '#FFFBEB', 4.5],
  ['blocked on blockedBg', '#B91C1C', '#FEF2F2', 4.5],
  ['HC yellow on black', '#FFD600', '#000000', 7],
  ['HC white on black', '#FFFFFF', '#000000', 7],
  ['HC cyan on surface', '#00E5FF', '#121212', 7],
  ['HC black on yellow (buttons)', '#000000', '#FFD600', 7],
];
for (const [name, fg, bg, min] of pairs) {
  test(`contrast: ${name} >= ${min}:1`, () => {
    const r = ratio(fg, bg);
    assert.ok(r >= min, `${name}: ${r.toFixed(2)}:1`);
  });
}
