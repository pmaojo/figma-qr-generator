import { QrConfig } from '../shared/types';

export interface QrPreset {
  id: string;
  name: string;
  swatch: [string, string];
  bg: string;
  patch: Partial<QrConfig>;
}

export const DEFAULT_CONFIG: QrConfig = {
  contentType: 'url',
  text: 'https://figma.com',
  wifi: {
    ssid: 'Studio Wi-Fi',
    password: '',
    encryption: 'WPA',
    hidden: false,
  },
  email: {
    to: 'hello@studio.dev',
    subject: '',
    body: '',
  },
  phone: '+1 555 019 2834',
  vcard: {
    firstName: 'Ada',
    lastName: 'Lovelace',
    organization: 'Analytical Engine',
    title: 'Design Engineer',
    phone: '+1 555 019 2834',
    email: 'ada@studio.dev',
    website: 'https://figma.com',
  },

  size: 256,
  margin: 2,
  errorCorrection: 'M',

  dotStyle: 'fluid',
  cornerSquareStyle: 'rounded',
  cornerDotStyle: 'rounded',

  colorMode: 'solid',
  fgColor: '#111111',
  gradientStart: '#2563EB',
  gradientEnd: '#9333EA',
  gradientAngle: 135,
  customCornerColor: false,
  cornerColor: '#111111',

  transparentBg: false,
  bgColor: '#FFFFFF',
  bgRadius: 16,

  logo: null,
};

export const QR_PRESETS: QrPreset[] = [
  {
    id: 'swiss',
    name: 'Swiss',
    swatch: ['#111111', '#111111'],
    bg: '#FFFFFF',
    patch: {
      dotStyle: 'square',
      cornerSquareStyle: 'square',
      cornerDotStyle: 'square',
      colorMode: 'solid',
      fgColor: '#111111',
      customCornerColor: false,
      transparentBg: false,
      bgColor: '#FFFFFF',
      bgRadius: 0,
    },
  },
  {
    id: 'fluid-ink',
    name: 'Fluid',
    swatch: ['#18181B', '#18181B'],
    bg: '#FFFFFF',
    patch: {
      dotStyle: 'fluid',
      cornerSquareStyle: 'rounded',
      cornerDotStyle: 'rounded',
      colorMode: 'solid',
      fgColor: '#18181B',
      customCornerColor: false,
      transparentBg: false,
      bgColor: '#FFFFFF',
      bgRadius: 16,
    },
  },
  {
    id: 'soft-dots',
    name: 'Dots',
    swatch: ['#0F172A', '#3B82F6'],
    bg: '#F8FAFC',
    patch: {
      dotStyle: 'dots',
      cornerSquareStyle: 'circle',
      cornerDotStyle: 'circle',
      colorMode: 'solid',
      fgColor: '#0F172A',
      customCornerColor: true,
      cornerColor: '#2563EB',
      transparentBg: false,
      bgColor: '#FFFFFF',
      bgRadius: 20,
    },
  },
  {
    id: 'ocean',
    name: 'Ocean',
    swatch: ['#0EA5E9', '#6366F1'],
    bg: '#FFFFFF',
    patch: {
      dotStyle: 'rounded',
      cornerSquareStyle: 'leaf',
      cornerDotStyle: 'circle',
      colorMode: 'gradient',
      gradientStart: '#0EA5E9',
      gradientEnd: '#6366F1',
      gradientAngle: 135,
      customCornerColor: false,
      transparentBg: false,
      bgColor: '#FFFFFF',
      bgRadius: 20,
    },
  },
  {
    id: 'sunset',
    name: 'Sunset',
    swatch: ['#F97316', '#EC4899'],
    bg: '#FFFBF7',
    patch: {
      dotStyle: 'fluid',
      cornerSquareStyle: 'leaf',
      cornerDotStyle: 'rounded',
      colorMode: 'gradient',
      gradientStart: '#F97316',
      gradientEnd: '#EC4899',
      gradientAngle: 135,
      customCornerColor: false,
      transparentBg: false,
      bgColor: '#FFFFFF',
      bgRadius: 20,
    },
  },
  {
    id: 'midnight',
    name: 'Midnight',
    swatch: ['#E2E8F0', '#38BDF8'],
    bg: '#09090B',
    patch: {
      dotStyle: 'dots',
      cornerSquareStyle: 'rounded',
      cornerDotStyle: 'circle',
      colorMode: 'gradient',
      gradientStart: '#F8FAFC',
      gradientEnd: '#38BDF8',
      gradientAngle: 135,
      customCornerColor: false,
      transparentBg: false,
      bgColor: '#09090B',
      bgRadius: 20,
    },
  },
];
