'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

test('GBA idle agents start at distinct, walkable map seats', () => {
  const registry = read('src/renderer/src/scene/office/themeRegistry.ts');
  const floor = read('src/renderer/src/scene/office/OfficeFloor.tsx');
  const map = JSON.parse(read('src/renderer/src/assets/gba/gba.tmj'));
  const seats = [...registry.matchAll(/'desk-ceo'|'pc-[1-6]'|'desk-(?:chief-architect|product-manager|team-lead|backend-engineer|ui-ux-expert|data-engineer|project-manager|market-researcher|agent-organizer)'/g)]
    .map((match) => match[0].slice(1, -1));
  const gbaSeats = seats.slice(-16);
  assert.equal(gbaSeats.length, 16, 'GBA should define all primary seats');
  const points = map.layers.find((layer) => layer.name === 'spawn-points').objects;
  const collision = map.layers.find((layer) => layer.name === 'collision').data;
  const occupied = new Set();
  for (const name of gbaSeats) {
    const matches = points.filter((point) => point.name === name);
    assert.equal(matches.length, 1, `${name} spawn is absent or ambiguous`);
    const { x, y } = matches[0];
    const tx = x / map.tilewidth, ty = y / map.tileheight;
    assert.ok(Number.isInteger(tx) && Number.isInteger(ty), `${name} is off the tile grid`);
    assert.ok(tx >= 0 && tx < map.width && ty >= 0 && ty < map.height, `${name} is outside the map`);
    assert.equal(collision[ty * map.width + tx], 0, `${name} is blocked`);
    const key = `${tx},${ty}`;
    assert.ok(!occupied.has(key), `${name} duplicates idle position ${key}`);
    occupied.add(key);
  }
  assert.match(floor, /spawnTile:\s*agent\.isGod\s*\|\|\s*theme\s*===\s*GBA_THEME\s*\?\s*seatTile\s*:\s*entrance/,
    'GBA workers must spawn at their own seats, not the shared entrance');
});
