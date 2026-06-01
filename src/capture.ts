/**
 * Capture-mode hooks exposed on window for headless PNG capture (Playwright).
 *
 *   window.__demo.jump(vignetteId, beatIndex)            // deterministic, bypasses cadence
 *   window.__demo.jumpVignette(vignetteId)               // goes through cadence (two-leg transition)
 *   window.__captureCurrentScene() → Promise<string>     // PNG data URL
 *
 * The PNG capture serialises the live document root via foreignObject and
 * renders it through a canvas. Works inside headless Chromium.
 */
declare global {
  interface Window {
    __demo: {
      jump: (v: string, b: number) => void;
      jumpVignette: (v: string) => void;
    };
    __captureCurrentScene: () => Promise<string>;
  }
}

export function installCaptureHook(
  jump: (v: string, b: number) => void,
  jumpVignette: (v: string) => void,
): void {
  window.__demo = { jump, jumpVignette };
  window.__captureCurrentScene = captureRoot;
}

async function captureRoot(): Promise<string> {
  const root = document.getElementById('root');
  if (!root) throw new Error('no #root');
  const { width, height } = root.getBoundingClientRect();
  const W = Math.round(width);
  const H = Math.round(height);

  // Serialise as data URL via SVG foreignObject + an HTML snapshot. Inline-fonts
  // and inline-images already in the bundle survive into the snapshot.
  const cloned = root.cloneNode(true) as HTMLElement;
  await inlineStyles(cloned);
  const xhtml = new XMLSerializer().serializeToString(cloned);

  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">` +
    `<foreignObject width="100%" height="100%">` +
    `<div xmlns="http://www.w3.org/1999/xhtml" style="width:${W}px;height:${H}px;background:${getComputedStyle(document.body).backgroundColor};">${xhtml}</div>` +
    `</foreignObject></svg>`;

  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  try {
    const img = await loadImage(url);
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('no 2d context');
    ctx.drawImage(img, 0, 0);
    return canvas.toDataURL('image/png');
  } finally {
    URL.revokeObjectURL(url);
  }
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = (e) => rej(e);
    img.src = url;
  });
}

async function inlineStyles(node: HTMLElement): Promise<void> {
  // Copy resolved styles inline so the foreignObject snapshot doesn't lose them.
  const all = node.querySelectorAll<HTMLElement>('*');
  const els = [node, ...Array.from(all)];
  for (const el of els) {
    const computed = getComputedStyle(el);
    let style = '';
    for (let i = 0; i < computed.length; i++) {
      const k = computed.item(i);
      style += `${k}:${computed.getPropertyValue(k)};`;
    }
    el.setAttribute('style', style);
  }
}
