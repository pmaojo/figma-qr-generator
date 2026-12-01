import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG } from './presets';
import { generateQrSvg } from './qrEngine';
import { buildLayerName, formatQrPayload } from './contentFormatters';

describe('contentFormatters', () => {
  it('formats Wi-Fi payload with escaped special characters', () => {
    const payload = formatQrPayload({
      ...DEFAULT_CONFIG,
      contentType: 'wifi',
      wifi: {
        ssid: 'Studio;Guest',
        password: 'p:a\\s"s',
        encryption: 'WPA',
        hidden: true,
      },
    });
    expect(payload).toBe('WIFI:T:WPA;S:Studio\\;Guest;P:p\\:a\\\\s\\"s;H:true;;');
  });

  it('formats vCard payload', () => {
    const payload = formatQrPayload({
      ...DEFAULT_CONFIG,
      contentType: 'vcard',
    });
    expect(payload).toContain('BEGIN:VCARD');
    expect(payload).toContain('FN:Ada Lovelace');
    expect(payload).toContain('END:VCARD');
  });

  it('builds readable Figma layer names', () => {
    expect(buildLayerName({ ...DEFAULT_CONFIG, text: 'https://figma.com/community' })).toBe(
      'QR · figma.com/community'
    );
  });
});

describe('generateQrSvg', () => {
  it('generates valid SVG for all dot and corner styles', () => {
    const dotStyles = ['square', 'dots', 'rounded', 'fluid', 'diamond'] as const;
    const cornerStyles = ['square', 'rounded', 'circle', 'leaf'] as const;

    for (const dotStyle of dotStyles) {
      for (const cornerSquareStyle of cornerStyles) {
        const result = generateQrSvg({
          ...DEFAULT_CONFIG,
          dotStyle,
          cornerSquareStyle,
        });
        expect(result.svg).toContain('<svg ');
        expect(result.svg).toContain('</svg>');
        expect(result.moduleCount).toBeGreaterThanOrEqual(21);
      }
    }
  });

  it('includes linearGradient defs when gradient mode is enabled', () => {
    const result = generateQrSvg({
      ...DEFAULT_CONFIG,
      colorMode: 'gradient',
      gradientStart: '#0EA5E9',
      gradientEnd: '#6366F1',
      gradientAngle: 135,
    });
    expect(result.svg).toContain('<linearGradient id="qr-fg-grad"');
    expect(result.svg).toContain('fill="url(#qr-fg-grad)"');
  });

  it('omits background rect when transparentBg is true', () => {
    const result = generateQrSvg({
      ...DEFAULT_CONFIG,
      transparentBg: true,
    });
    expect(result.figmaSvg).not.toContain('<rect ');
  });

  it('auto-boosts error correction to H when logo is present', () => {
    const result = generateQrSvg({
      ...DEFAULT_CONFIG,
      errorCorrection: 'L',
      logo: {
        dataUrl: 'data:image/png;base64,iVBORw0KGgo=',
        name: 'mark.png',
        sizeRatio: 0.22,
        padding: 0.5,
        borderRadius: 16,
      },
    });
    expect(result.effectiveEcc).toBe('H');
    expect(result.logoBox).toBeDefined();
    expect(result.svg).toContain('<image ');
    expect(result.figmaSvg).not.toContain('<image ');
  });
});
