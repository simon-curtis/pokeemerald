import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

export const BUNDLED_SKINS = ['waveblue', 'firered'];

export const skinFile = (name: string) =>
  resolve(import.meta.dirname, 'static/skins', `${name}.deltaskin`);

export const hasSkin = (name: string) => existsSync(skinFile(name));

export const offerSkins = (html: string, available: (name: string) => boolean = hasSkin) =>
  BUNDLED_SKINS.filter((name) => !available(name)).reduce(
    (page, name) => page.replace(new RegExp(`<option value="${name}">[^<]*</option>`), ''),
    html,
  );
