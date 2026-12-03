const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('GBA cast uses the bundled CC0 sheet and retains recipe fallback', () => {
  const root = path.join(__dirname, '..');
  const cast = fs.readFileSync(path.join(root, 'src/renderer/src/scene/office/cast.ts'), 'utf8');
  const sheet = fs.readFileSync(path.join(root, 'src/renderer/src/assets/gba/SpriteSheet.png'));
  assert.match(cast, /import gbaSpriteSheetUrl from ['"]\.\.\/\.\.\/assets\/gba\/SpriteSheet\.png['"]/);
  assert.match(cast, /if \(style === 'gba'\)/);
  assert.match(cast, /if \(sheet\)/);
  assert.match(cast, /sceneFrameBufs\(name\)/);
  assert.match(cast, /style === 'gba'\)\)/);
  assert.equal(sheet.readUInt32BE(16), 152);
  assert.equal(sheet.readUInt32BE(20), 101);
});
