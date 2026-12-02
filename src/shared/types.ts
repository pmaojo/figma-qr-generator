export type ContentType = 'url' | 'wifi' | 'email' | 'phone' | 'vcard';

export type DotStyle = 'square' | 'dots' | 'rounded' | 'fluid' | 'diamond';

export type CornerSquareStyle = 'square' | 'rounded' | 'circle' | 'leaf';

export type CornerDotStyle = 'square' | 'rounded' | 'circle';

export type ErrorCorrectionLevel = 'L' | 'M' | 'Q' | 'H';

export type ColorMode = 'solid' | 'gradient';

export interface WifiData {
  ssid: string;
  password: string;
  encryption: 'WPA' | 'WEP' | 'nopass';
  hidden: boolean;
}

export interface EmailData {
  to: string;
  subject: string;
  body: string;
}

export interface VCardData {
  firstName: string;
  lastName: string;
  organization: string;
  title: string;
  phone: string;
  email: string;
  website: string;
}

export interface LogoConfig {
  /** Data URL for preview (SVG or PNG/JPG) */
  dataUrl: string;
  /** Raw SVG markup if the logo is vector SVG */
  svgString?: string;
  /** Original filename or Figma layer name */
  name: string;
  /** Fraction of QR content size (0.14 - 0.30) */
  sizeRatio: number;
  /** Extra quiet padding around the logo in modules (0 - 1.5) */
  padding: number;
  /** Corner radius percentage of logo container (0 - 50) */
  borderRadius: number;
}

export interface QrConfig {
  contentType: ContentType;
  text: string;
  wifi: WifiData;
  email: EmailData;
  phone: string;
  vcard: VCardData;

  size: number;
  margin: number;
  errorCorrection: ErrorCorrectionLevel;

  dotStyle: DotStyle;
  cornerSquareStyle: CornerSquareStyle;
  cornerDotStyle: CornerDotStyle;

  colorMode: ColorMode;
  fgColor: string;
  gradientStart: string;
  gradientEnd: string;
  gradientAngle: number;
  customCornerColor: boolean;
  cornerColor: string;

  transparentBg: boolean;
  bgColor: string;
  bgRadius: number;

  logo: LogoConfig | null;
}

export interface SelectedQrState {
  nodeId: string;
  nodeName: string;
  config: QrConfig;
}

export interface SelectionInfo {
  canUpdateQr: boolean;
  selectedQr: SelectedQrState | null;
  canUseAsLogo: boolean;
  selectedLayerName: string | null;
}

export type UIMessage =
  | {
      type: 'insert-qr';
      svg: string;
      config: QrConfig;
      layerName: string;
      logoPngBytes?: number[];
      logoSvg?: string;
      logoBox?: { x: number; y: number; size: number; borderRadius: number };
    }
  | {
      type: 'update-qr';
      nodeId: string;
      svg: string;
      config: QrConfig;
      layerName: string;
      logoPngBytes?: number[];
      logoSvg?: string;
      logoBox?: { x: number; y: number; size: number; borderRadius: number };
    }
  | { type: 'import-selected-logo' }
  | { type: 'request-selection' }
  | { type: 'resize'; height: number }
  | { type: 'notify'; message: string };

export type PluginMessage =
  | { type: 'selection-info'; info: SelectionInfo }
  | {
      type: 'logo-imported';
      name: string;
      dataUrl: string;
      svgString?: string;
    }
  | { type: 'error'; message: string };
