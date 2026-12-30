/**
 * Device signals for Spin & Win (browser only). Browsers do not expose a hardware device id, so
 * the server combines two signals:
 *  - uid: a random id created once and kept in this browser's storage;
 *  - fp:  a hash of stable browser characteristics (screen, hardware, graphics, canvas rendering,
 *         time zone...), which stays the same after cookies and storage are cleared.
 * The server stores only keyed hashes of these, and never trusts them for anything but "has this
 * device played already". Prizes and rewards are decided and recorded on the server.
 */

const UID_KEY = 'ffd_did';

function randomId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function deviceUid(): string {
  try {
    const saved = localStorage.getItem(UID_KEY);
    if (saved && /^[A-Za-z0-9-]{16,64}$/.test(saved)) return saved;
    const fresh = randomId();
    localStorage.setItem(UID_KEY, fresh);
    return fresh;
  } catch {
    return randomId(); // storage blocked: the fingerprint and network checks still apply
  }
}

function canvasSignal(): string {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 240;
    canvas.height = 60;
    const ctx = canvas.getContext('2d');
    if (!ctx) return 'no-canvas';
    ctx.textBaseline = 'top';
    ctx.font = "16px 'Arial'";
    ctx.fillStyle = '#f60';
    ctx.fillRect(100, 1, 62, 20);
    ctx.fillStyle = '#069';
    ctx.fillText('Farm Fresh Dairy, 🥛 ½L', 2, 15);
    ctx.fillStyle = 'rgba(102, 204, 0, 0.7)';
    ctx.fillText('Farm Fresh Dairy, 🥛 ½L', 4, 17);
    return canvas.toDataURL();
  } catch {
    return 'canvas-error';
  }
}

function webglSignal(): string {
  try {
    const canvas = document.createElement('canvas');
    const gl = (canvas.getContext('webgl') || canvas.getContext('experimental-webgl')) as WebGLRenderingContext | null;
    if (!gl) return 'no-webgl';
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const vendor = info ? gl.getParameter(info.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR);
    const renderer = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    return `${vendor}|${renderer}|${gl.getParameter(gl.MAX_TEXTURE_SIZE)}`;
  } catch {
    return 'webgl-error';
  }
}

function browserSignals(): string {
  const nav = navigator as Navigator & { deviceMemory?: number };
  const s = window.screen;
  // Sorted, so rotating a phone does not change it; window size and zoom are left out on purpose.
  const dims = [s.width, s.height].sort((a, b) => a - b).join('x');
  return [
    nav.userAgent,
    nav.platform,
    nav.language,
    (nav.languages || []).join(','),
    nav.hardwareConcurrency,
    nav.deviceMemory ?? '',
    nav.maxTouchPoints,
    dims,
    s.colorDepth,
    Intl.DateTimeFormat().resolvedOptions().timeZone,
    new Date().getTimezoneOffset(),
    webglSignal(),
    canvasSignal(),
  ].join('||');
}

async function sha256Hex(text: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
  }
  // Fallback for non-secure contexts: eight FNV-1a passes with different seeds (64 hex chars).
  let out = '';
  for (let seed = 0; seed < 8; seed++) {
    let h = 0x811c9dc5 ^ (seed * 0x9e3779b1);
    for (let i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    out += (h >>> 0).toString(16).padStart(8, '0');
  }
  return out;
}

export interface DeviceSignals {
  uid: string;
  fp: string;
}

let cached: Promise<DeviceSignals> | null = null;

export function getDeviceSignals(): Promise<DeviceSignals> {
  if (!cached) cached = sha256Hex(browserSignals()).then((fp) => ({ uid: deviceUid(), fp }));
  return cached;
}
