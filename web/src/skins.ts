import { unzipSync } from 'fflate';
import type { GbaKey } from './player.ts';

/** Delta skin JSON from an imported archive; every field is validated before use. */
// oxlint-disable-next-line no-explicit-any
type UntrustedJson = any;
export type SkinAction = 'menu' | 'quickSave' | 'quickLoad' | 'fastForward';
export interface Frame {
  x: number;
  y: number;
  width: number;
  height: number;
}
type Edges = Partial<Record<'top' | 'right' | 'bottom' | 'left', number>>;
export interface SkinItem {
  frame: Frame;
  inputs: string[];
  dpad: boolean;
  edges: Edges;
}
export interface SkinLayout {
  device: string;
  style: string;
  orientation: 'portrait' | 'landscape';
  width: number;
  height: number;
  offset: number;
  artHeight: number;
  png: Uint8Array<ArrayBuffer>;
  screen: Frame;
  items: SkinItem[];
  url?: string;
}
export interface Skin {
  name: string;
  layouts: SkinLayout[];
}
interface StoredSkin {
  bytes: Uint8Array<ArrayBuffer>;
  name?: string;
}
export interface SkinCallbacks {
  input: (source: string, key: GbaKey, down: boolean) => void;
  action: (action: SkinAction, down: boolean) => void;
  changed: (choice: string, name: string) => void;
  error: (text: string) => void;
}
type Pointer = { inputs: string[]; button: HTMLButtonElement };
const KEYS = new Set<string>([
  'a',
  'b',
  'l',
  'r',
  'start',
  'select',
  'up',
  'down',
  'left',
  'right',
]);
const ACTIONS = new Set<string>(['menu', 'quickSave', 'quickLoad', 'fastForward']);
const LIMIT = 40 * 1024 * 1024;
function rect(value: UntrustedJson): Frame {
  if (
    !value ||
    !['x', 'y', 'width', 'height'].every((k) => Number.isFinite(value[k])) ||
    value.width <= 0 ||
    value.height <= 0
  )
    throw Error('Invalid skin frame.');
  return { ...value };
}
export function parseSkin(bytes: Uint8Array<ArrayBuffer>): Skin {
  if (bytes.length > 20 * 1024 * 1024) throw Error('Choose a skin smaller than 20 MB.');
  let files: Record<string, Uint8Array<ArrayBuffer>>;
  try {
    let total = 0,
      count = 0;
    files = unzipSync(bytes, {
      filter: (file) => {
        total += file.originalSize;
        if (++count > 128 || total > LIMIT || /(^\/|(^|\/)\.\.\/)/.test(file.name))
          throw Error('Archive too large or invalid.');
        return /(^|\/)info\.json$|\.png$/i.test(file.name);
      },
    });
  } catch {
    throw Error('This is not a supported .deltaskin archive, or its contents are too large.');
  }
  const infoFiles = Object.keys(files).filter((name) => /(^|\/)info\.json$/.test(name));
  if (infoFiles.length !== 1 || files[infoFiles[0]].length > 512000)
    throw Error('The skin needs one valid info.json.');
  let info: UntrustedJson;
  try {
    info = JSON.parse(new TextDecoder().decode(files[infoFiles[0]]));
  } catch {
    throw Error('The skin’s info.json is invalid.');
  }
  if (info.gameTypeIdentifier !== 'com.rileytestut.delta.game.gba')
    throw Error('Choose a Game Boy Advance skin.');
  const root = infoFiles[0].slice(0, -9),
    layouts: SkinLayout[] = [];
  for (const device of ['iphone', 'ipad'])
    for (const [style, variants] of Object.entries<UntrustedJson>(
      info.representations?.[device] || {},
    )) {
      for (const orientation of ['portrait', 'landscape'] as const) {
        const source = variants[orientation];
        if (!source) continue;
        const asset = ['large', 'medium', 'small', 'resizable']
          .map((k) => source.assets?.[k])
          .find(
            (name: unknown): name is string =>
              typeof name === 'string' && /\.png$/i.test(name) && !!files[root + name],
          );
        if (!asset) continue;
        const png = files[root + asset];
        if (
          png.length < 24 ||
          png[0] !== 137 ||
          new TextDecoder().decode(png.slice(1, 4)) !== 'PNG'
        )
          throw Error('The skin contains invalid PNG artwork.');
        const image = new DataView(png.buffer, png.byteOffset, png.byteLength),
          iw = image.getUint32(16),
          ih = image.getUint32(20);
        if (!iw || !ih || iw > 8192 || ih > 8192 || iw * ih > 24000000)
          throw Error('Skin artwork is too large.');
        const mapping = source.mappingSize;
        if (
          !mapping ||
          ![mapping.width, mapping.height].every(
            (n: unknown) => typeof n === 'number' && Number.isFinite(n) && n > 0 && n <= 8192,
          )
        )
          throw Error('Invalid skin mapping size.');
        let width: number = mapping.width,
          height: number = mapping.height,
          offset = 0,
          screen: Frame;
        if (source.screens?.length === 1 && source.screens[0].outputFrame) {
          const input = source.screens[0].inputFrame;
          if (
            input &&
            (input.x !== 0 || input.y !== 0 || input.width !== 240 || input.height !== 160)
          )
            continue;
          screen = rect(source.screens[0].outputFrame);
        } else if (!source.screens && orientation === 'portrait') {
          offset = width / 1.5;
          screen = { x: 0, y: 0, width, height: offset };
          height += offset;
        } else continue;
        if (
          screen.x < 0 ||
          screen.y < 0 ||
          screen.x + screen.width > width ||
          screen.y + screen.height > height
        )
          throw Error('The game screen lies outside the skin.');
        if (!Array.isArray(source.items) || source.items.length > 64)
          throw Error('Invalid skin controls.');
        const items: SkinItem[] = source.items.map((item: UntrustedJson) => {
          const frame = rect(item.frame);
          frame.y += offset;
          if (
            frame.x < 0 ||
            frame.y < 0 ||
            frame.x + frame.width > width ||
            frame.y + frame.height > height
          )
            throw Error('A skin control lies outside the artwork.');
          const dpad = !Array.isArray(item.inputs),
            inputs: string[] = dpad ? Object.values(item.inputs || {}) : item.inputs;
          if (inputs.length > 1 && inputs.some((key) => ACTIONS.has(key)))
            throw Error('Mixed shortcut controls are not supported.');
          if (!inputs.length || inputs.some((key) => !KEYS.has(key) && !ACTIONS.has(key)))
            throw Error('This skin uses unsupported controls.');
          if (dpad && !['up', 'down', 'left', 'right'].every((key) => item.inputs[key] === key))
            throw Error('Only directional-pad mappings are supported.');
          const edges: Edges = { ...source.extendedEdges, ...item.extendedEdges };
          for (const k of ['top', 'right', 'bottom', 'left'] as const)
            if (
              edges[k] !== undefined &&
              (!Number.isFinite(edges[k]) || edges[k]! < 0 || edges[k]! > 512)
            )
              throw Error('Invalid control touch area.');
          return { frame, inputs, dpad, edges };
        });
        if (!items.some((i) => i.dpad) || !items.some((i) => i.inputs.includes('a'))) continue;
        if (layouts.length >= 16) throw Error('This skin contains too many layouts.');
        layouts.push({
          device,
          style,
          orientation,
          width,
          height,
          offset,
          artHeight: mapping.height,
          png,
          screen,
          items,
        });
      }
    }
  if (!layouts.length)
    throw Error(
      'This GBA skin needs PNG artwork and a single screen. PDF-only skins are not supported yet.',
    );
  return { name: String(info.name || 'Imported skin').slice(0, 120), layouts };
}
async function database(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('emerald-controller-skins', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('skins');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
async function storage<T>(key: string, value?: T): Promise<T | undefined> {
  const db = await database();
  try {
    return await new Promise<T | undefined>((resolve, reject) => {
      const tx = db.transaction('skins', value === undefined ? 'readonly' : 'readwrite');
      const request =
        value === undefined
          ? tx.objectStore('skins').get(key)
          : tx.objectStore('skins').put(value, key);
      tx.oncomplete = () => resolve(request.result as T | undefined);
      tx.onerror = tx.onabort = () => reject(tx.error || Error('Could not store the skin.'));
    });
  } finally {
    db.close();
  }
}
export class DeltaSkins {
  canvas: HTMLCanvasElement;
  home: HTMLElement;
  input: SkinCallbacks['input'];
  action: SkinCallbacks['action'];
  changed: SkinCallbacks['changed'];
  error: SkinCallbacks['error'];
  pointers: Map<string | number, Pointer>;
  urls: string[];
  choice: string;
  host: HTMLDivElement;
  stage: HTMLDivElement;
  resizeFrame = 0;
  resizeObserver: ResizeObserver;
  skin: Skin | null = null;
  lastViewport: string | null = null;
  layout?: SkinLayout;
  constructor(canvas: HTMLCanvasElement, { input, action, changed, error }: SkinCallbacks) {
    this.canvas = canvas;
    this.home = canvas.parentElement!;
    this.input = input;
    this.action = action;
    this.changed = changed;
    this.error = error;
    this.pointers = new Map();
    this.urls = [];
    this.choice = 'default';
    this.host = document.createElement('div');
    this.host.id = 'skin-host';
    this.host.hidden = true;
    this.stage = document.createElement('div');
    this.stage.id = 'skin-stage';
    this.host.append(this.stage);
    document.body.append(this.host);
    const schedule = () => {
      if (this.resizeFrame) return;
      this.resizeFrame = requestAnimationFrame(() => {
        this.resizeFrame = 0;
        this.render();
      });
    };
    // Safari can update fixed-position dimensions after its window resize event.
    // Observe the settled host bounds rather than assuming that event is final.
    this.resizeObserver = new ResizeObserver((entries) => {
      if (entries.some((e) => e.contentRect.width > 0 && e.contentRect.height > 0)) schedule();
    });
    this.resizeObserver.observe(this.host);
    window.addEventListener('resize', schedule);
    window.addEventListener('orientationchange', schedule);
    window.visualViewport?.addEventListener('resize', schedule);
    screen.orientation?.addEventListener('change', schedule);
  }
  async restore() {
    try {
      const custom = await storage<StoredSkin>('custom');
      if (custom) this.changed('custom-name', custom.name ?? 'Imported skin');
      const choice = await storage<string>('selected');
      if (choice && choice !== 'default') await this.select(choice);
    } catch {
      this.error('Could not restore the skin. Choose it again in Skins.');
    }
  }
  async select(choice: string) {
    if (choice === 'default') {
      await storage('selected', choice);
      this.apply(null, choice);
      return;
    }
    let record = await storage<StoredSkin>(choice);
    if (!record && ['waveblue', 'firered'].includes(choice)) {
      const response = await fetch(`/skins/${choice}.deltaskin`);
      if (!response.ok)
        throw Error('Could not load this skin. Try again with an internet connection.');
      record = { bytes: new Uint8Array(await response.arrayBuffer()) };
    }
    if (!record) throw Error('Import a skin first.');
    const skin = parseSkin(record.bytes);
    await this.validateImages(skin);
    await storage(choice, { ...record, name: skin.name });
    await storage('selected', choice);
    this.apply(skin, choice);
  }
  async import(file: File) {
    if (file.size > 20 * 1024 * 1024) throw Error('Choose a skin smaller than 20 MB.');
    const bytes = new Uint8Array(await file.arrayBuffer()),
      skin = parseSkin(bytes);
    await this.validateImages(skin);
    await storage('custom', { bytes, name: skin.name });
    await storage('selected', 'custom');
    this.changed('custom-name', skin.name);
    this.apply(skin, 'custom');
  }
  async validateImages(skin: Skin) {
    for (const layout of skin.layouts) {
      const url = URL.createObjectURL(new Blob([layout.png], { type: 'image/png' }));
      try {
        const img = new Image();
        img.src = url;
        await img.decode();
      } finally {
        URL.revokeObjectURL(url);
      }
    }
  }
  apply(skin: Skin | null, choice: string) {
    this.release();
    for (const url of this.urls) URL.revokeObjectURL(url);
    this.urls = [];
    this.skin = skin;
    this.choice = choice;
    this.lastViewport = null;
    if (!skin) {
      this.home.prepend(this.canvas);
      this.stage.replaceChildren();
      this.host.hidden = true;
      document.body.classList.remove('skin-mode');
      document.documentElement.classList.remove('skin-mode');
    } else {
      this.host.hidden = false;
      document.body.classList.add('skin-mode');
      document.documentElement.classList.add('skin-mode');
      for (const layout of skin.layouts) {
        layout.url = URL.createObjectURL(new Blob([layout.png], { type: 'image/png' }));
        this.urls.push(layout.url);
      }
      this.render();
    }
    this.changed(choice, skin?.name || 'Original controls');
  }
  render() {
    if (!this.skin) return;
    this.host.hidden = false;
    document.body.classList.add('skin-mode');
    document.documentElement.classList.add('skin-mode');
    const width = this.host.clientWidth,
      height = this.host.clientHeight;
    if (!width || !height) return;
    const viewport = `${width}:${height}`;
    if (this.lastViewport === viewport && this.stage.contains(this.canvas)) return;
    this.lastViewport = viewport;
    this.release();
    const orientation = width > height ? 'landscape' : 'portrait';
    const layout = this.skin.layouts
      .filter((l) => l.orientation === orientation)
      .sort(
        (a, b) =>
          Number(b.style === 'edgeToEdge') - Number(a.style === 'edgeToEdge') ||
          Number(b.device === 'iphone') - Number(a.device === 'iphone'),
      )[0];
    if (!layout) {
      this.home.prepend(this.canvas);
      this.stage.replaceChildren();
      document.body.classList.remove('skin-mode');
      document.documentElement.classList.remove('skin-mode');
      this.host.hidden = true;
      this.error(`This skin has no supported ${orientation} layout. Original controls are shown.`);
      return;
    }
    // Keep the original canvas/context alive while moving it between layouts.
    this.layout = layout;
    const scale = Math.min(width / layout.width, height / layout.height);
    this.stage.style.width = `${layout.width * scale}px`;
    this.stage.style.height = `${layout.height * scale}px`;
    this.stage.replaceChildren();
    const art = new Image();
    art.src = layout.url!;
    art.alt = '';
    art.draggable = false;
    art.className = 'skin-art';
    art.style.top = `${(layout.offset / layout.height) * 100}%`;
    art.style.height = `${(layout.artHeight / layout.height) * 100}%`;
    this.stage.append(art);
    const screen = document.createElement('div');
    screen.className = 'skin-screen';
    this.place(screen, layout.screen, layout);
    screen.append(this.canvas);
    this.stage.append(screen);
    for (const [index, item] of layout.items.entries()) {
      const button = document.createElement('button');
      button.className = 'skin-control';
      button.dataset.skinInput = item.dpad ? 'dpad' : item.inputs.join('+');
      if (item.dpad) button.tabIndex = -1;
      button.setAttribute(
        'aria-label',
        item.dpad
          ? 'Directional pad'
          : item.inputs
              .map(
                (k) =>
                  ({
                    menu: 'Open menu',
                    quickSave: 'Open Saves',
                    quickLoad: 'Open Saves',
                    fastForward: 'Fast forward (hold)',
                  })[k] || k.toUpperCase(),
              )
              .join(' + '),
      );
      const f = item.frame,
        e = item.edges,
        hit: Frame = {
          x: Math.max(0, f.x - (e.left || 0)),
          y: Math.max(0, f.y - (e.top || 0)),
          width: 0,
          height: 0,
        };
      hit.width = Math.min(layout.width, f.x + f.width + (e.right || 0)) - hit.x;
      hit.height = Math.min(layout.height, f.y + f.height + (e.bottom || 0)) - hit.y;
      this.place(button, hit, layout);
      const update = (event: PointerEvent) => {
        let inputs = item.inputs;
        if (item.dpad) {
          const box = this.stage.getBoundingClientRect(),
            x = (((event.clientX - box.x) / box.width) * layout.width - f.x) / f.width - 0.5,
            y = (((event.clientY - box.y) / box.height) * layout.height - f.y) / f.height - 0.5;
          inputs = [];
          if (Math.abs(x) > 0.18) inputs.push(x < 0 ? 'left' : 'right');
          if (Math.abs(y) > 0.18) inputs.push(y < 0 ? 'up' : 'down');
        }
        this.setPointer(event.pointerId, inputs, button);
      };
      button.onpointerdown = (event) => {
        if (event.button !== 0) return;
        event.preventDefault();
        button.setPointerCapture(event.pointerId);
        update(event);
      };
      button.onpointermove = (event) => {
        if (!button.hasPointerCapture(event.pointerId)) return;
        const bounds = button.getBoundingClientRect();
        if (
          event.clientX < bounds.left ||
          event.clientX > bounds.right ||
          event.clientY < bounds.top ||
          event.clientY > bounds.bottom
        )
          this.setPointer(event.pointerId, [], button);
        else update(event);
      };
      button.onpointerup =
        button.onpointercancel =
        button.onlostpointercapture =
          (event) => this.setPointer(event.pointerId, [], button);
      button.onclick = (event) => {
        if (event.detail === 0) {
          this.setPointer('keyboard' + index, item.inputs, button);
          setTimeout(() => this.setPointer('keyboard' + index, [], button), 100);
        }
      };
      this.stage.append(button);
    }
    if (!layout.items.some((i) => i.inputs.includes('menu'))) {
      const menu = document.createElement('button');
      menu.className = 'skin-fallback-menu';
      menu.textContent = 'Menu';
      menu.onclick = () => this.action('menu', true);
      this.stage.append(menu);
    }
  }
  place(element: HTMLElement, f: Frame, l: SkinLayout) {
    Object.assign(element.style, {
      left: `${(f.x / l.width) * 100}%`,
      top: `${(f.y / l.height) * 100}%`,
      width: `${(f.width / l.width) * 100}%`,
      height: `${(f.height / l.height) * 100}%`,
    });
  }
  setPointer(id: string | number, inputs: string[], button: HTMLButtonElement) {
    const previous = this.pointers.get(id) || { inputs: [], button };
    if (inputs.length) this.pointers.set(id, { inputs, button });
    else this.pointers.delete(id);
    for (const key of previous.inputs)
      if (!inputs.includes(key)) {
        if (KEYS.has(key)) this.input(`${id}:${key}`, key as GbaKey, false);
        else if (
          key === 'fastForward' &&
          ![...this.pointers.values()].some((p) => p.inputs.includes(key))
        )
          this.action(key, false);
      }
    button.classList.toggle(
      'pressed',
      [...this.pointers.values()].some((p) => p.button === button),
    );
    for (const key of inputs)
      if (!previous.inputs.includes(key)) {
        if (KEYS.has(key)) this.input(`${id}:${key}`, key as GbaKey, true);
        else this.action(key as SkinAction, true);
      }
  }
  release() {
    // Copy first: setPointer removes entries from the map being released.
    // oxlint-disable-next-line unicorn/no-useless-spread
    for (const [id, pointer] of [...this.pointers]) this.setPointer(id, [], pointer.button);
  }
}
