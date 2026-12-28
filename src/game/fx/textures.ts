import * as THREE from 'three';

type Draw = (c: CanvasRenderingContext2D, w: number, h: number) => void;

export function paint(w: number, h: number, draw: Draw) {
  const el = document.createElement('canvas');
  el.width = w;
  el.height = h;
  draw(el.getContext('2d')!, w, h);
  const t = new THREE.CanvasTexture(el);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const DISPLAY = "Shrikhand, 'Baloo 2', serif";
const BODY = "'Baloo 2', sans-serif";
export const PAL = {
  haldi: '#ffb703', pink: '#e5186e', teal: '#00897b', cream: '#fff4dc', maroon: '#4a0f1f', chai: '#8a4b22', red: '#d62828', sky: '#58c4dd',
};

const lotus = (c: CanvasRenderingContext2D, x: number, y: number, r: number, a: string, b: string) => {
  for (const [n, len, col] of [[8, 1, a], [8, 0.66, b]] as const) {
    for (let i = 0; i < n; i++) {
      c.save();
      c.translate(x, y);
      c.rotate((i / n) * Math.PI * 2 + (len < 1 ? Math.PI / 8 : 0));
      c.fillStyle = col;
      c.beginPath();
      c.moveTo(0, 0);
      c.quadraticCurveTo(r * 0.34 * len, -r * 0.55 * len, 0, -r * len);
      c.quadraticCurveTo(-r * 0.34 * len, -r * 0.55 * len, 0, 0);
      c.fill();
      c.restore();
    }
  }
  c.fillStyle = PAL.haldi;
  c.beginPath();
  c.arc(x, y, r * 0.2, 0, 7);
  c.fill();
};

const fit = (c: CanvasRenderingContext2D, text: string, max: number, size: number, font: string) => {
  let s = size;
  do c.font = font.replace('$', String(s)); while (c.measureText(text).width > max && (s -= 2) > 8);
  return s;
};

const word = (c: CanvasRenderingContext2D, text: string, x: number, y: number, fill: string, drop: string, d: number) => {
  c.fillStyle = drop;
  for (let i = d; i > 0; i--) c.fillText(text, x + i, y + i);
  c.fillStyle = fill;
  c.fillText(text, x, y);
};

/** Hand-painted truck-art board. */
export const signTexture = () =>
  paint(1024, 256, (c, w, h) => {
    c.fillStyle = PAL.pink;
    c.fillRect(0, 0, w, h);
    c.fillStyle = PAL.haldi;
    c.fillRect(12, 12, w - 24, h - 24);
    c.fillStyle = PAL.maroon;
    c.fillRect(24, 24, w - 48, h - 48);
    for (let x = 40; x < w - 30; x += 28) {
      c.fillStyle = (x / 28) % 2 < 1 ? PAL.cream : PAL.teal;
      for (const y of [18, h - 18]) { c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); }
    }
    lotus(c, 104, h / 2, 68, PAL.pink, PAL.cream);
    lotus(c, w - 104, h / 2, 68, PAL.pink, PAL.cream);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    fit(c, 'Chai Wala Rush', w - 380, 112, `$px ${DISPLAY}`);
    word(c, 'Chai Wala Rush', w / 2, h / 2 - 14, PAL.haldi, PAL.pink, 6);
    c.font = `700 34px ${BODY}`;
    c.fillStyle = PAL.cream;
    c.fillText('साठ सेकंड  •  अनलिमिटेड चाय', w / 2, h - 58);
  });

export const counterTexture = () =>
  paint(1024, 256, (c, w, h) => {
    c.fillStyle = PAL.teal;
    c.fillRect(0, 0, w, h);
    const n = 4;
    for (let i = 0; i < n; i++) {
      const x0 = (i * w) / n;
      const cw = w / n;
      c.fillStyle = [PAL.pink, PAL.haldi, PAL.red, '#5b2a86'][i];
      c.beginPath();
      c.roundRect(x0 + 16, 34, cw - 32, h - 68, 26);
      c.fill();
      c.lineWidth = 6;
      c.strokeStyle = PAL.cream;
      c.stroke();
      lotus(c, x0 + cw / 2, h / 2, 74, i === 1 ? PAL.pink : PAL.cream, i === 1 ? PAL.cream : PAL.haldi);
    }
    for (let x = 0; x < w; x += 32) {
      for (const [y, dir] of [[0, 1], [h, -1]] as const) {
        c.fillStyle = PAL.haldi;
        c.beginPath();
        c.moveTo(x, y); c.lineTo(x + 32, y); c.lineTo(x + 16, y + 22 * dir);
        c.fill();
      }
    }
  });

export const menuBoardTexture = () =>
  paint(512, 640, (c, w, h) => {
    c.fillStyle = '#5b2f16'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#20352c'; c.fillRect(20, 20, w - 40, h - 40);
    c.textAlign = 'center';
    c.fillStyle = PAL.haldi; c.font = `64px ${DISPLAY}`; c.fillText('Aaj ka Menu', w / 2, 104);
    c.font = `700 42px ${BODY}`;
    [['Cutting', '10'], ['Full Glass', '20'], ['Adrak', '20'], ['Elaichi', '20'], ['Masala', '20'], ['SPECIAL', '50']].forEach(([a, b], i) => {
      const y = 184 + i * 62;
      c.fillStyle = PAL.cream; c.textAlign = 'left'; c.fillText(a, 56, y);
      c.textAlign = 'right'; c.fillText(`₹${b}`, w - 56, y);
    });
    c.textAlign = 'center'; c.fillStyle = '#ff9ec4'; c.font = `800 36px ${BODY}`;
    c.fillText('आज नकद, कल उधार', w / 2, h - 54);
  });

export const jarLabel = (hindi: string, latin: string, color: string) =>
  paint(256, 160, (c, w, h) => {
    c.fillStyle = color; c.fillRect(0, 0, w, h);
    c.fillStyle = PAL.cream; c.fillRect(8, 10, w - 16, h - 20);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = color; fit(c, hindi, w - 40, 74, `800 $px ${BODY}`); c.fillText(hindi, w / 2, 58);
    c.fillStyle = '#3a1a10'; fit(c, latin, w - 40, 44, `800 $px ${BODY}`); c.fillText(latin, w / 2, 116);
  });

export const shopSign = (name: string, sub: string, bg: string, fg: string) =>
  paint(512, 128, (c, w, h) => {
    c.fillStyle = bg; c.fillRect(0, 0, w, h);
    c.strokeStyle = fg; c.lineWidth = 6; c.strokeRect(8, 8, w - 16, h - 16);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = fg;
    fit(c, name, w - 50, 62, `$px ${DISPLAY}`); c.fillText(name, w / 2, 50);
    fit(c, sub, w - 60, 30, `700 $px ${BODY}`); c.fillText(sub, w / 2, 98);
  });

/** Decorative only: random modules that encode nothing. */
export const qrTexture = () =>
  paint(256, 320, (c, w, h) => {
    c.fillStyle = PAL.cream; c.fillRect(0, 0, w, h);
    c.fillStyle = PAL.pink; c.fillRect(0, 0, w, 62);
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = `800 40px ${BODY}`; c.fillText('ChaiPay', w / 2, 45);
    const n = 15, s = 12, x0 = (w - n * s) / 2, y0 = 78;
    let seed = 7;
    c.fillStyle = PAL.maroon;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      seed = (seed * 16807) % 2147483647;
      if (seed % 100 < 48) c.fillRect(x0 + x * s, y0 + y * s, s, s);
    }
    for (const [x, y] of [[0, 0], [11, 0], [0, 11]]) {
      c.fillStyle = PAL.maroon; c.fillRect(x0 + x * s, y0 + y * s, s * 4, s * 4);
      c.fillStyle = PAL.cream; c.fillRect(x0 + (x + 1) * s, y0 + (y + 1) * s, s * 2, s * 2);
    }
    c.fillStyle = PAL.maroon; c.font = `800 28px ${BODY}`; c.fillText('Scan karo, chai piyo', w / 2, h - 22);
  });

export const newspaperTexture = () =>
  paint(256, 256, (c, w, h) => {
    c.fillStyle = '#ece5d3'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#2b2622'; c.textAlign = 'center'; c.font = `34px ${DISPLAY}`; c.fillText('Tapri Times', w / 2, 40);
    c.fillRect(14, 52, w - 28, 3);
    c.font = `800 23px ${BODY}`; c.fillText('CHAI KE DAAM SAME!', w / 2, 82);
    c.fillStyle = '#b7ac97'; c.fillRect(18, 96, 104, 74);
    for (let i = 0; i < 13; i++) { c.fillStyle = '#8b8172'; c.fillRect(i < 6 ? 134 : 18, 100 + (i < 6 ? i * 12 : 84 + (i - 6) * 10), i < 6 ? 100 : 216, 3); }
  });

export const skyTexture = () =>
  paint(16, 512, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#2aa6c9'); g.addColorStop(0.3, '#6fd0d6'); g.addColorStop(0.44, '#ffe0a3'); g.addColorStop(0.5, '#ffb36b'); g.addColorStop(1, '#f08a5d');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
  });

export const softDot = () =>
  paint(64, 64, (c) => {
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(0, 0, 64, 64);
  });

export const stripes = (a: string, b: string) => {
  const t = paint(64, 8, (c) => { c.fillStyle = a; c.fillRect(0, 0, 32, 8); c.fillStyle = b; c.fillRect(32, 0, 32, 8); });
  t.wrapS = THREE.RepeatWrapping;
  return t;
};
