import QRCode from 'qrcode';
import {
  CornerDotStyle,
  CornerSquareStyle,
  DotStyle,
  ErrorCorrectionLevel,
  QrConfig,
} from '../shared/types';
import { formatQrPayload } from './contentFormatters';

export interface GeneratedQr {
  svg: string;
  /** SVG without embedded <image> logo, for native Figma layer insertion */
  figmaSvg: string;
  moduleCount: number;
  payload: string;
  effectiveEcc: ErrorCorrectionLevel;
  logoBox?: {
    x: number;
    y: number;
    size: number;
    borderRadius: number;
  };
}

function fmt(n: number): string {
  return Number(n.toFixed(3)).toString();
}

function isFinderCell(r: number, c: number, n: number): boolean {
  const topLeft = r < 7 && c < 7;
  const topRight = r < 7 && c >= n - 7;
  const bottomLeft = r >= n - 7 && c < 7;
  return topLeft || topRight || bottomLeft;
}

/**
 * Generates an SVG path for a rectangle with per-corner radii [tl, tr, br, bl].
 */
function roundedRectPath(
  x: number,
  y: number,
  w: number,
  h: number,
  radii: [number, number, number, number]
): string {
  const maxR = Math.min(w, h) / 2;
  const [tl, tr, br, bl] = radii.map((r) => Math.max(0, Math.min(r, maxR)));

  if (tl === 0 && tr === 0 && br === 0 && bl === 0) {
    return `M${fmt(x)},${fmt(y)}h${fmt(w)}v${fmt(h)}h${fmt(-w)}Z`;
  }

  return [
    `M${fmt(x + tl)},${fmt(y)}`,
    `H${fmt(x + w - tr)}`,
    tr > 0 ? `A${fmt(tr)},${fmt(tr)} 0 0 1 ${fmt(x + w)},${fmt(y + tr)}` : '',
    `V${fmt(y + h - br)}`,
    br > 0 ? `A${fmt(br)},${fmt(br)} 0 0 1 ${fmt(x + w - br)},${fmt(y + h)}` : '',
    `H${fmt(x + bl)}`,
    bl > 0 ? `A${fmt(bl)},${fmt(bl)} 0 0 1 ${fmt(x)},${fmt(y + h - bl)}` : '',
    `V${fmt(y + tl)}`,
    tl > 0 ? `A${fmt(tl)},${fmt(tl)} 0 0 1 ${fmt(x + tl)},${fmt(y)}` : '',
    'Z',
  ]
    .filter(Boolean)
    .join('');
}

function circlePath(cx: number, cy: number, r: number): string {
  return `M${fmt(cx - r)},${fmt(cy)}a${fmt(r)},${fmt(r)} 0 1,0 ${fmt(r * 2)},0a${fmt(r)},${fmt(r)} 0 1,0 ${fmt(-r * 2)},0Z`;
}

function diamondPath(x: number, y: number, s: number): string {
  const half = s / 2;
  const pad = s * 0.04;
  return `M${fmt(x + half)},${fmt(y + pad)}L${fmt(x + s - pad)},${fmt(y + half)}L${fmt(x + half)},${fmt(y + s - pad)}L${fmt(x + pad)},${fmt(y + half)}Z`;
}

function finderOuterRadii(
  style: CornerSquareStyle,
  cell: number,
  position: 'tl' | 'tr' | 'bl'
): [number, number, number, number] {
  switch (style) {
    case 'square':
      return [0, 0, 0, 0];
    case 'rounded': {
      const r = cell * 1.9;
      return [r, r, r, r];
    }
    case 'circle': {
      const r = cell * 3.5;
      return [r, r, r, r];
    }
    case 'leaf': {
      const r = cell * 2.4;
      const sharp = cell * 0.35;
      if (position === 'tl') return [r, r, sharp, r];
      if (position === 'tr') return [r, r, r, sharp];
      return [r, sharp, r, r];
    }
  }
}

function finderInnerCutoutRadii(
  style: CornerSquareStyle,
  cell: number,
  position: 'tl' | 'tr' | 'bl'
): [number, number, number, number] {
  const outer = finderOuterRadii(style, cell, position);
  return outer.map((r) => Math.max(0, r - cell)) as [
    number,
    number,
    number,
    number,
  ];
}

function buildFinderRingPath(
  originX: number,
  originY: number,
  cell: number,
  style: CornerSquareStyle,
  position: 'tl' | 'tr' | 'bl'
): string {
  const outerSize = cell * 7;
  const innerSize = cell * 5;
  const outerPath = roundedRectPath(
    originX,
    originY,
    outerSize,
    outerSize,
    finderOuterRadii(style, cell, position)
  );
  const innerPath = roundedRectPath(
    originX + cell,
    originY + cell,
    innerSize,
    innerSize,
    finderInnerCutoutRadii(style, cell, position)
  );
  return `${outerPath} ${innerPath}`;
}

function buildFinderDotPath(
  originX: number,
  originY: number,
  cell: number,
  style: CornerDotStyle
): string {
  const x = originX + cell * 2;
  const y = originY + cell * 2;
  const size = cell * 3;
  switch (style) {
    case 'square':
      return roundedRectPath(x, y, size, size, [0, 0, 0, 0]);
    case 'rounded': {
      const r = cell * 0.85;
      return roundedRectPath(x, y, size, size, [r, r, r, r]);
    }
    case 'circle':
      return circlePath(x + size / 2, y + size / 2, size / 2);
  }
}

function buildDataModulePath(
  r: number,
  c: number,
  x: number,
  y: number,
  cell: number,
  style: DotStyle,
  isDark: (row: number, col: number) => boolean
): string {
  switch (style) {
    case 'square': {
      // Slight 0.02 overlap avoids sub-pixel hairline seams in SVG renderers
      const overlap = cell * 0.015;
      return roundedRectPath(
        x - overlap,
        y - overlap,
        cell + overlap * 2,
        cell + overlap * 2,
        [0, 0, 0, 0]
      );
    }
    case 'dots':
      return circlePath(x + cell / 2, y + cell / 2, cell * 0.44);
    case 'rounded': {
      const inset = cell * 0.06;
      const s = cell - inset * 2;
      const rad = s * 0.34;
      return roundedRectPath(x + inset, y + inset, s, s, [rad, rad, rad, rad]);
    }
    case 'diamond':
      return diamondPath(x, y, cell);
    case 'fluid': {
      const top = isDark(r - 1, c);
      const right = isDark(r, c + 1);
      const bottom = isDark(r + 1, c);
      const left = isDark(r, c - 1);
      const rad = cell * 0.46;
      const overlap = cell * 0.015;
      return roundedRectPath(
        x - (left ? overlap : 0),
        y - (top ? overlap : 0),
        cell + (left ? overlap : 0) + (right ? overlap : 0),
        cell + (top ? overlap : 0) + (bottom ? overlap : 0),
        [
          !top && !left ? rad : 0,
          !top && !right ? rad : 0,
          !bottom && !right ? rad : 0,
          !bottom && !left ? rad : 0,
        ]
      );
    }
  }
}

function gradientCoords(
  angleDeg: number,
  size: number
): { x1: number; y1: number; x2: number; y2: number } {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  const cx = size / 2;
  const cy = size / 2;
  const half = size / 2;
  const dx = Math.cos(rad) * half;
  const dy = Math.sin(rad) * half;
  return {
    x1: cx - dx,
    y1: cy - dy,
    x2: cx + dx,
    y2: cy + dy,
  };
}

export function generateQrSvg(config: QrConfig): GeneratedQr {
  const payload = formatQrPayload(config);
  const effectiveEcc: ErrorCorrectionLevel =
    config.logo && (config.errorCorrection === 'L' || config.errorCorrection === 'M')
      ? 'H'
      : config.errorCorrection;

  const qr = QRCode.create(payload, { errorCorrectionLevel: effectiveEcc });
  const n = qr.modules.size;
  const size = Math.max(64, config.size);
  const margin = Math.max(0, config.margin);
  const totalModules = n + margin * 2;
  const cell = size / totalModules;
  const offset = margin * cell;

  // Compute logo exclusion zone in module coordinates
  let logoBox: GeneratedQr['logoBox'];
  let excludeMin = -1;
  let excludeMax = -1;

  if (config.logo) {
    const contentPixelSize = n * cell;
    const logoPixelSize = contentPixelSize * config.logo.sizeRatio;
    const logoX = (size - logoPixelSize) / 2;
    const logoY = (size - logoPixelSize) / 2;
    logoBox = {
      x: Number(logoX.toFixed(2)),
      y: Number(logoY.toFixed(2)),
      size: Number(logoPixelSize.toFixed(2)),
      borderRadius: Math.round((logoPixelSize * config.logo.borderRadius) / 100),
    };

    const logoModules = n * config.logo.sizeRatio + config.logo.padding * 2;
    excludeMin = (n - logoModules) / 2;
    excludeMax = (n + logoModules) / 2;
  }

  const isExcluded = (r: number, c: number): boolean => {
    if (!config.logo) return false;
    return (
      r + 0.5 >= excludeMin &&
      r + 0.5 <= excludeMax &&
      c + 0.5 >= excludeMin &&
      c + 0.5 <= excludeMax
    );
  };

  const isDataDark = (r: number, c: number): boolean => {
    if (r < 0 || c < 0 || r >= n || c >= n) return false;
    if (isFinderCell(r, c, n)) return false;
    if (isExcluded(r, c)) return false;
    return Boolean(qr.modules.get(r, c));
  };

  // Build data modules path
  const dataParts: string[] = [];
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (!isDataDark(r, c)) continue;
      const x = offset + c * cell;
      const y = offset + r * cell;
      dataParts.push(buildDataModulePath(r, c, x, y, cell, config.dotStyle, isDataDark));
    }
  }

  // Build 3 finder patterns
  const finders: Array<{ r: number; c: number; pos: 'tl' | 'tr' | 'bl' }> = [
    { r: 0, c: 0, pos: 'tl' },
    { r: 0, c: n - 7, pos: 'tr' },
    { r: n - 7, c: 0, pos: 'bl' },
  ];

  const finderRingParts: string[] = [];
  const finderDotParts: string[] = [];
  for (const f of finders) {
    const ox = offset + f.c * cell;
    const oy = offset + f.r * cell;
    finderRingParts.push(
      buildFinderRingPath(ox, oy, cell, config.cornerSquareStyle, f.pos)
    );
    finderDotParts.push(buildFinderDotPath(ox, oy, cell, config.cornerDotStyle));
  }

  const fgFill =
    config.colorMode === 'gradient' ? 'url(#qr-fg-grad)' : config.fgColor;
  const cornerFill = config.customCornerColor ? config.cornerColor : fgFill;

  const defsParts: string[] = [];
  if (config.colorMode === 'gradient') {
    const { x1, y1, x2, y2 } = gradientCoords(config.gradientAngle, size);
    defsParts.push(
      `<linearGradient id="qr-fg-grad" gradientUnits="userSpaceOnUse" x1="${fmt(x1)}" y1="${fmt(y1)}" x2="${fmt(x2)}" y2="${fmt(y2)}">` +
        `<stop offset="0%" stop-color="${config.gradientStart}"/>` +
        `<stop offset="100%" stop-color="${config.gradientEnd}"/>` +
        `</linearGradient>`
    );
  }

  if (config.logo && logoBox && logoBox.borderRadius > 0) {
    defsParts.push(
      `<clipPath id="qr-logo-clip"><rect x="${fmt(logoBox.x)}" y="${fmt(logoBox.y)}" width="${fmt(logoBox.size)}" height="${fmt(logoBox.size)}" rx="${fmt(logoBox.borderRadius)}"/></clipPath>`
    );
  }

  const defsMarkup = defsParts.length > 0 ? `<defs>${defsParts.join('')}</defs>` : '';

  const bgMarkup = config.transparentBg
    ? ''
    : `<rect width="${size}" height="${size}" rx="${Math.min(config.bgRadius, size / 2)}" fill="${config.bgColor}"/>`;

  const patternMarkup = [
    `<path d="${dataParts.join(' ')}" fill="${fgFill}"/>`,
    `<path d="${finderRingParts.join(' ')}" fill="${cornerFill}" fill-rule="evenodd"/>`,
    `<path d="${finderDotParts.join(' ')}" fill="${cornerFill}"/>`,
  ].join('');

  const logoMarkup =
    config.logo && logoBox
      ? `<image href="${config.logo.dataUrl}" x="${fmt(logoBox.x)}" y="${fmt(logoBox.y)}" width="${fmt(logoBox.size)}" height="${fmt(logoBox.size)}" preserveAspectRatio="xMidYMid meet"${
          logoBox.borderRadius > 0 ? ' clip-path="url(#qr-logo-clip)"' : ''
        }/>`
      : '';

  const figmaSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" fill="none">${defsMarkup}${bgMarkup}${patternMarkup}</svg>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" fill="none">${defsMarkup}${bgMarkup}${patternMarkup}${logoMarkup}</svg>`;

  return {
    svg,
    figmaSvg,
    moduleCount: n,
    payload,
    effectiveEcc,
    logoBox,
  };
}
