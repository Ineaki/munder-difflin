'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const store = read('src/renderer/src/store/store.ts');
const modal = read('src/renderer/src/components/SettingsModal.tsx');
const registry = read('src/renderer/src/scene/office/themeRegistry.ts');

test('GBA is the default unless Office was explicitly saved', () => {
  const initializer = store.match(/const initialOfficeTheme = (\(\(\) => \{[\s\S]*?\}\)\(\));/);
  assert.ok(initializer, 'theme initializer is missing');
  assert.match(store, /officeTheme: initialOfficeTheme/, 'store does not use the initializer');
  const getTheme = new Function('window', 'officeThemeKey', `return ${initializer[1].replaceAll(' as const', '')};`);
  for (const [saved, expected] of [[null, 'gba'], ['', 'gba'], ['unknown', 'gba'], ['gba', 'gba'], ['office', 'office']]) {
    const window = { localStorage: { getItem: () => saved } };
    assert.equal(getTheme(window, 'test.theme'), expected, `saved preference ${String(saved)}`);
  }
});

test('Settings still offers renderable Office and GBA choices', () => {
  assert.match(registry, /THEMES:\s*Record<ThemeId, ThemeConfig>\s*=\s*\{\s*office:\s*OFFICE_THEME,\s*gba:\s*GBA_THEME\s*\}/);
  assert.match(modal, /<select aria-label="Office theme" value=\{themeChoice\}/);
  assert.match(modal, /Object\.keys\(THEMES\).*?filter\(\(id\) => isThemeRenderable\(THEMES\[id\]\)\)/);
  assert.match(modal, /<option key=\{id\} value=\{id\}>\{id === 'office' \? 'Office' : 'GBA'\}<\/option>/);
  const map = JSON.parse(read('src/renderer/src/assets/gba/gba.tmj'));
  assert.ok(map.width >= 8 && map.height >= 8, 'GBA map is missing or too small');
});
