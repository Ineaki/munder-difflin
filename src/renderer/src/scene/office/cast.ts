// The Office cast — roster metadata + sprite frames.
//
// Portraits and office-theme sprites use the recipes in portraitArt.ts.
// The GBA theme uses Corey Archer's CC0 sheet for mapped built-ins and falls
// back to the recipes for other characters or if the sheet cannot be loaded.
//
// A `custom:<id>` or `preset:<n>` character goes through the same path: the
// painter resolves the name to a recipe, so the floor never has to know which
// kind of character it is drawing.

import { Texture } from 'pixi.js';
import gbaSpriteSheetUrl from '../../assets/gba/SpriteSheet.png';
import { recipeKey } from '@shared/avatars';
import { paintPortrait, resolveRecipe, sceneFrameBufs, costumeOf, SCENE_W, SCENE_H } from './portraitArt';

import {
  OFFICE_CAST,
  CAST_BY_NAME,
  DEFAULT_CHARACTER,
  castMemberFor,
  hexToNumber,
  type OfficeCharacterName,
  type CastMember
} from './castRoster';

// Re-exported so scene code keeps a single import site for roster + frames.
export { OFFICE_CAST, CAST_BY_NAME, DEFAULT_CHARACTER, castMemberFor, hexToNumber };
export type { OfficeCharacterName, CastMember };

// ─── scene frames ────────────────────────────────────────────────────────────
// Keyed by name AND recipe content: editing a custom avatar changes its key,
// so the next getCastFrames for that name builds fresh textures instead of
// serving the ones drawn before the edit.
const frameCache = new Map<string, Texture[][]>();
const gbaRows: Partial<Record<OfficeCharacterName, number>> = {
  michael: 0, jim: 1, pam: 2, dwight: 3, kelly: 4
};
let gbaSheetPromise: Promise<HTMLImageElement | null> | undefined;

function gbaSheet(): Promise<HTMLImageElement | null> {
  if (!gbaSheetPromise) gbaSheetPromise = new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image.width >= 152 && image.height >= 100 ? image : null);
    image.onerror = () => resolve(null);
    image.src = gbaSpriteSheetUrl;
  });
  return gbaSheetPromise;
}

function gbaFrames(sheet: HTMLImageElement, row: number): Texture[][] | null {
  if (row * 20 + 20 > sheet.height) return null;
  const frame = (column: number): Texture => {
    const canvas = document.createElement('canvas');
    canvas.width = SCENE_W; canvas.height = SCENE_H;
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sheet, column * 19, row * 20, 19, 20, 0, 0, SCENE_W, SCENE_H);
    const texture = Texture.from(canvas);
    texture.source.scaleMode = 'nearest';
    return texture;
  };
  // The sheet has eight columns per variant: three front, three back, two side.
  const down = [frame(0), frame(1), frame(2)];
  const up = [frame(3), frame(4), frame(5)];
  const right = [frame(6), frame(7)];
  const fill = (walk: Texture[]): Texture[] => [walk[0], walk[1], walk[2] ?? walk[0], walk[0], walk[0], walk[0], walk[0]];
  return [fill(down), fill(up), fill([right[0], right[1], right[0]])];
}

function bufToTexture(buf: Uint8ClampedArray, gba = false): Texture {
  const canvas = document.createElement('canvas');
  canvas.width = SCENE_W; canvas.height = SCENE_H;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(SCENE_W, SCENE_H);
  img.data.set(buf);
  if (gba) {
    for (let i = 0; i < img.data.length; i += 4) {
      if (!img.data[i + 3]) continue;
      // Five channels per primary mimic a small handheld palette while keeping
      // each saved recipe's hair, skin and clothes recognizable.
      for (let c = 0; c < 3; c++) img.data[i + c] = Math.min(255, Math.round(img.data[i + c] / 32) * 32);
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = Texture.from(canvas);
  tex.source.scaleMode = 'nearest';
  return tex;
}

/**
 * Frame grid CharacterSprite expects: 3 rows (down, up, right) × 7 frames
 * [walk1, walk2, walk3, type1, type2, read1, read2]. We provide a front view
 * (down — and reused for the side row, so left/right walkers still show a face)
 * and a back view (up — agents seated facing their desk show their back). The
 * three walk frames are stand / step-left / step-right.
 */
export async function getCastFrames(name: OfficeCharacterName, style: 'office' | 'gba' = 'office'): Promise<Texture[][]> {
  // The costume is part of the key: turning the season off or on hands out
  // fresh textures instead of the ones drawn for the other look.
  const recipe = resolveRecipe(name);
  const key = `${style}|${name}|${recipeKey(recipe)}|${costumeOf(recipe) ?? ''}`;
  const cached = frameCache.get(key);
  if (cached) return cached;
  if (style === 'gba') {
    const row = gbaRows[name];
    if (row !== undefined) {
      const sheet = await gbaSheet();
      if (sheet) {
        const frames = gbaFrames(sheet, row);
        if (frames) {
          frameCache.set(key, frames);
          return frames;
        }
      }
    }
  }
  const { front, back } = sceneFrameBufs(name);
  const toRow = (bufs: Uint8ClampedArray[]): Texture[] => {
    const [stand, stepL, stepR] = bufs.map((buf) => bufToTexture(buf, style === 'gba'));
    return [stand, stepL, stepR, stand, stand, stand, stand];
  };
  const frontRow = toRow(front);
  const frames: Texture[][] = [frontRow, toRow(back), frontRow]; // down, up, right
  frameCache.set(key, frames);
  return frames;
}

/**
 * Paint a character's static portrait for cards / the picker (delegates to the
 * custom procedural composer in portraitArt.ts).
 */
export async function paintCastPortrait(
  ctx: CanvasRenderingContext2D,
  name: OfficeCharacterName,
  scale = 2,
): Promise<void> {
  paintPortrait(ctx, name, scale);
}
