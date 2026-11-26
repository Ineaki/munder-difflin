// Office loader: resolves the office's ThemeConfig into a ready-to-render map.
// It parses the Tiled JSON and patches the appended tileset atlases with their
// inline metadata.

import type { TiledMap } from './TiledMapRenderer';
import { getTheme, OFFICE_THEME, type ThemeConfig } from './themeRegistry';

/** Parse a theme's raw Tiled JSON and patch its tileset array.
 *  `embedded` atlases keep the map's own inline metadata; the rest are replaced
 *  by the theme's inline metadata (firstgid + image dimensions). The result's
 *  tileset order matches the texture-load order (texture[i] ↔ tilesets[i]). */
export function resolveThemeMap(theme: ThemeConfig): TiledMap {
  const m = JSON.parse(theme.mapRaw) as TiledMap;
  return {
    ...m,
    tilesets: theme.tilesets.map((t, i) => {
      if (t.embedded) return m.tilesets[i];
      // Strip the renderer-only fields (url/embedded); the rest is Tiled metadata.
      const { url: _url, embedded: _embedded, ...meta } = t;
      return meta as TiledMap['tilesets'][number];
    }),
  };
}

/** The ordered tileset image URLs to load as textures, matching the map's
 *  tileset order (so texture[i] lines up with tilesets[i]). */
export function themeTilesetUrls(theme: ThemeConfig): string[] {
  return theme.tilesets.map((t) => t.url);
}

export function isThemeRenderable(theme: ThemeConfig): boolean {
  try {
    const map = resolveThemeMap(theme);
    if (map.width < 8 || map.height < 8 || map.tilewidth !== 16 || map.tileheight !== 16) return false;
    if (map.tilesets.length !== theme.tilesets.length || !map.tilesets.length) return false;
    for (let i = 0; i < map.tilesets.length; i++) {
      const ts = map.tilesets[i];
      const atlas = ts as typeof ts & { imagewidth?: number; imageheight?: number };
      if (!theme.tilesets[i].url || !ts || !Number.isInteger(ts.firstgid) || ts.firstgid < 1 ||
          !ts.columns || !ts.tilecount || ts.tilewidth !== 16 || ts.tileheight !== 16 ||
          !atlas.imagewidth || !atlas.imageheight || atlas.imagewidth !== ts.columns * 16 ||
          atlas.imageheight < Math.ceil(ts.tilecount / ts.columns) * 16 ||
          (i > 0 && ts.firstgid <= map.tilesets[i - 1].firstgid)) return false;
    }
    for (const name of ['floor', 'walls', 'furniture-below', 'furniture-above', 'collision']) {
      const layer = map.layers.find((l) => l.name === name && l.type === 'tilelayer');
      if (layer?.data?.length !== map.width * map.height) return false;
    }
    const spawns = map.layers.find((l) => l.name === 'spawn-points' && l.type === 'objectgroup')?.objects ?? [];
    const names = new Set(spawns.map((o) => o.name));
    if (!['entrance', ...theme.primarySeatNames, ...theme.cafeSeatNames, ...theme.cafeStands.map(([name]) => name)].every((n) => names.has(n))) return false;
    if (spawns.some((p) => p.x < 0 || p.y < 0 || p.x >= map.width * 16 || p.y >= map.height * 16)) return false;
    const zones = map.layers.find((l) => l.name === 'zones' && l.type === 'objectgroup')?.objects ?? [];
    return ['boardroom', 'cafeteria'].every((n) => zones.some((z) => z.name === n && z.width && z.height));
  } catch { return false; }
}

export function loadTheme(id: unknown): ThemeConfig {
  const theme = getTheme(id);
  return isThemeRenderable(theme) ? theme : OFFICE_THEME;
}
