import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Contact,
  Copy,
  Download,
  Image as ImageIcon,
  Layers,
  Link2,
  Mail,
  Moon,
  Palette,
  Phone,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  Type,
  Upload,
  Wifi,
} from 'lucide-react';
import { buildLayerName } from '../core/contentFormatters';
import { DEFAULT_CONFIG, QR_PRESETS } from '../core/presets';
import { generateQrSvg } from '../core/qrEngine';
import {
  ContentType,
  CornerDotStyle,
  CornerSquareStyle,
  DotStyle,
  ErrorCorrectionLevel,
  PluginMessage,
  QrConfig,
  SelectionInfo,
  UIMessage,
} from '../shared/types';
import { ColorInput } from './components/ColorInput';
import { CornerDotIcon, CornerSquareIcon, DotStyleIcon } from './components/StyleIcons';
import {
  copyTextToClipboard,
  dataUrlToPngBytes,
  downloadPngFile,
  downloadSvgFile,
  isRunningInFigma,
} from './utils/exportHelpers';

type ActiveTab = 'content' | 'style' | 'color' | 'logo';

const QUICK_INKS = ['#111111', '#0F172A', '#2563EB', '#7C3AED', '#E11D48', '#059669'];
const QUICK_SIZES = [128, 256, 512, 1024];
const QUICK_ANGLES = [0, 45, 90, 135, 180];
const ECC_LEVELS: ErrorCorrectionLevel[] = ['L', 'M', 'Q', 'H'];

const DOT_STYLES: Array<{ id: DotStyle; label: string }> = [
  { id: 'fluid', label: 'Fluid' },
  { id: 'rounded', label: 'Rounded' },
  { id: 'dots', label: 'Dots' },
  { id: 'square', label: 'Square' },
  { id: 'diamond', label: 'Diamond' },
];

const CORNER_SQUARE_STYLES: Array<{ id: CornerSquareStyle; label: string }> = [
  { id: 'rounded', label: 'Rounded' },
  { id: 'leaf', label: 'Leaf' },
  { id: 'circle', label: 'Circle' },
  { id: 'square', label: 'Square' },
];

const CORNER_DOT_STYLES: Array<{ id: CornerDotStyle; label: string }> = [
  { id: 'rounded', label: 'Rounded' },
  { id: 'circle', label: 'Circle' },
  { id: 'square', label: 'Square' },
];

const CONTENT_TYPES: Array<{ id: ContentType; label: string; icon: React.ReactNode }> = [
  { id: 'url', label: 'URL', icon: <Link2 size={14} strokeWidth={1.75} /> },
  { id: 'wifi', label: 'Wi-Fi', icon: <Wifi size={14} strokeWidth={1.75} /> },
  { id: 'email', label: 'Email', icon: <Mail size={14} strokeWidth={1.75} /> },
  { id: 'phone', label: 'Phone', icon: <Phone size={14} strokeWidth={1.75} /> },
  { id: 'vcard', label: 'vCard', icon: <Contact size={14} strokeWidth={1.75} /> },
];

function postToPlugin(message: UIMessage): void {
  if (isRunningInFigma()) {
    parent.postMessage({ pluginMessage: message }, '*');
  }
}

export const App: React.FC = () => {
  const [config, setConfig] = useState<QrConfig>(DEFAULT_CONFIG);
  const [activeTab, setActiveTab] = useState<ActiveTab>('content');
  const [copied, setCopied] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [selection, setSelection] = useState<SelectionInfo>({
    canUpdateQr: false,
    selectedQr: null,
    canUseAsLogo: false,
    selectedLayerName: null,
  });
  const [standaloneTheme, setStandaloneTheme] = useState<'light' | 'dark'>('light');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const shellRef = useRef<HTMLDivElement | null>(null);
  const controlsRef = useRef<HTMLDivElement | null>(null);
  const controlsInnerRef = useRef<HTMLDivElement | null>(null);
  const lastHeightRef = useRef<number>(0);
  const inFigma = useMemo(() => isRunningInFigma(), []);

  useEffect(() => {
    if (!inFigma) {
      document.body.classList.add('standalone');
      document.documentElement.setAttribute('data-theme', standaloneTheme);
    }
  }, [inFigma, standaloneTheme]);

  // Auto-resize Figma plugin window to fit active tab with zero scroll
  useEffect(() => {
    if (!inFigma) return;
    const measureAndResize = () => {
      const shell = shellRef.current;
      const controls = controlsRef.current;
      const inner = controlsInnerRef.current;
      if (!shell || !controls || !inner) return;
      const chromeHeight = shell.clientHeight - controls.clientHeight;
      const styles = window.getComputedStyle(controls);
      const padY = parseFloat(styles.paddingTop) + parseFloat(styles.paddingBottom);
      const neededHeight = Math.ceil(chromeHeight + inner.offsetHeight + padY);
      if (Math.abs(neededHeight - lastHeightRef.current) > 1) {
        lastHeightRef.current = neededHeight;
        postToPlugin({ type: 'resize', height: neededHeight });
      }
    };

    const raf = requestAnimationFrame(measureAndResize);
    const ro = new ResizeObserver(measureAndResize);
    if (controlsInnerRef.current) ro.observe(controlsInnerRef.current);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [
    inFigma,
    activeTab,
    config.contentType,
    config.colorMode,
    config.customCornerColor,
    config.transparentBg,
    config.logo,
    selection.canUpdateQr,
  ]);

  useEffect(() => {
    if (!inFigma) return;
    postToPlugin({ type: 'request-selection' });

    const onMessage = (event: MessageEvent) => {
      const msg = event.data?.pluginMessage as PluginMessage | undefined;
      if (!msg) return;

      if (msg.type === 'selection-info') {
        setSelection(msg.info);
        if (msg.info.canUpdateQr && msg.info.selectedQr) {
          setConfig({ ...DEFAULT_CONFIG, ...msg.info.selectedQr.config });
        }
      } else if (msg.type === 'logo-imported') {
        setConfig((prev) => ({
          ...prev,
          logo: {
            dataUrl: msg.dataUrl,
            svgString: msg.svgString,
            name: msg.name,
            sizeRatio: prev.logo?.sizeRatio ?? 0.22,
            padding: prev.logo?.padding ?? 0.45,
            borderRadius: prev.logo?.borderRadius ?? 16,
          },
        }));
      }
    };

    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [inFigma]);

  const generated = useMemo(() => {
    try {
      return { ok: true as const, data: generateQrSvg(config) };
    } catch (err) {
      return {
        ok: false as const,
        error: err instanceof Error ? err.message : 'Unable to encode content',
      };
    }
  }, [config]);

  const updateConfig = useCallback(<K extends keyof QrConfig>(key: K, value: QrConfig[K]) => {
    setConfig((prev) => ({ ...prev, [key]: value }));
  }, []);

  const handleLogoFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) return;
    const isSvg = file.type === 'image/svg+xml' || file.name.toLowerCase().endsWith('.svg');

    if (isSvg) {
      const reader = new FileReader();
      reader.onload = () => {
        const svgText = String(reader.result || '');
        const encoded = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgText)}`;
        setConfig((prev) => ({
          ...prev,
          logo: {
            dataUrl: encoded,
            svgString: svgText,
            name: file.name,
            sizeRatio: prev.logo?.sizeRatio ?? 0.22,
            padding: prev.logo?.padding ?? 0.45,
            borderRadius: prev.logo?.borderRadius ?? 16,
          },
        }));
      };
      reader.readAsText(file);
    } else {
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = String(reader.result || '');
        setConfig((prev) => ({
          ...prev,
          logo: {
            dataUrl,
            name: file.name,
            sizeRatio: prev.logo?.sizeRatio ?? 0.22,
            padding: prev.logo?.padding ?? 0.45,
            borderRadius: prev.logo?.borderRadius ?? 16,
          },
        }));
      };
      reader.readAsDataURL(file);
    }
  }, []);

  const handleInsertOrUpdate = useCallback(
    async (mode: 'insert' | 'update') => {
      if (!generated.ok) return;
      const layerName = buildLayerName(config);
      let logoPngBytes: number[] | undefined;

      if (config.logo && !config.logo.svgString) {
        logoPngBytes = await dataUrlToPngBytes(config.logo.dataUrl);
      }

      if (!inFigma) {
        downloadSvgFile(generated.data.svg, layerName);
        return;
      }

      if (mode === 'update' && selection.selectedQr) {
        postToPlugin({
          type: 'update-qr',
          nodeId: selection.selectedQr.nodeId,
          svg: generated.data.figmaSvg,
          config,
          layerName,
          logoPngBytes,
          logoSvg: config.logo?.svgString,
          logoBox: generated.data.logoBox,
        });
      } else {
        postToPlugin({
          type: 'insert-qr',
          svg: generated.data.figmaSvg,
          config,
          layerName,
          logoPngBytes,
          logoSvg: config.logo?.svgString,
          logoBox: generated.data.logoBox,
        });
      }
    },
    [config, generated, inFigma, selection.selectedQr]
  );

  // Cmd/Ctrl + Enter shortcut to insert or update
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        e.preventDefault();
        void handleInsertOrUpdate(selection.canUpdateQr ? 'update' : 'insert');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleInsertOrUpdate, selection.canUpdateQr]);

  const handleCopySvg = async () => {
    if (!generated.ok) return;
    const ok = await copyTextToClipboard(generated.data.svg);
    if (ok) {
      setCopied(true);
      if (inFigma) postToPlugin({ type: 'notify', message: 'SVG copied to clipboard' });
      setTimeout(() => setCopied(false), 1600);
    }
  };

  const handleDownloadSvg = () => {
    if (!generated.ok) return;
    downloadSvgFile(generated.data.svg, buildLayerName(config));
  };

  const handleDownloadPng = () => {
    if (!generated.ok) return;
    void downloadPngFile(generated.data.svg, config.size, buildLayerName(config));
  };

  return (
    <div className="app-shell" ref={shellRef}>
      {/* Live Preview Stage */}
      <div className="preview-stage">
        <div className="preview-meta">
          <span className="preview-meta-dot" />
          {generated.ok ? (
            <span>
              {generated.data.moduleCount}×{generated.data.moduleCount} · ECC{' '}
              {generated.data.effectiveEcc}
            </span>
          ) : (
            <span>Error</span>
          )}
        </div>

        <div className="preview-top-actions">
          {!inFigma && (
            <button
              type="button"
              className="icon-btn"
              title="Toggle Light / Dark theme"
              onClick={() =>
                setStandaloneTheme((t) => (t === 'light' ? 'dark' : 'light'))
              }
            >
              {standaloneTheme === 'light' ? <Moon size={13} /> : <Sun size={13} />}
            </button>
          )}
          <button
            type="button"
            className="icon-btn"
            title="Copy SVG markup"
            onClick={handleCopySvg}
          >
            {copied ? <Check size={13} /> : <Copy size={13} />}
          </button>
          <button
            type="button"
            className="icon-btn"
            title="Download SVG"
            onClick={handleDownloadSvg}
          >
            <Download size={13} />
          </button>
        </div>

        {generated.ok ? (
          <div
            className="qr-preview-frame"
            dangerouslySetInnerHTML={{ __html: generated.data.svg }}
          />
        ) : (
          <div className="hint-box">{generated.error}</div>
        )}
      </div>

      {/* Selected QR live-edit banner */}
      {selection.canUpdateQr && selection.selectedQr && (
        <div className="editing-banner">
          <span className="editing-banner-label">
            <span className="editing-banner-dot" />
            Editing <strong>{selection.selectedQr.nodeName}</strong>
          </span>
          <button
            type="button"
            className="link-btn"
            onClick={() => setConfig(DEFAULT_CONFIG)}
          >
            Reset
          </button>
        </div>
      )}

      {/* Segmented Navigation */}
      <div className="tabs-wrap">
        <div className="segmented-control" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'content'}
            className={`segmented-item ${activeTab === 'content' ? 'active' : ''}`}
            onClick={() => setActiveTab('content')}
          >
            <Type size={13} strokeWidth={1.8} />
            Content
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'style'}
            className={`segmented-item ${activeTab === 'style' ? 'active' : ''}`}
            onClick={() => setActiveTab('style')}
          >
            <Sparkles size={13} strokeWidth={1.8} />
            Style
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'color'}
            className={`segmented-item ${activeTab === 'color' ? 'active' : ''}`}
            onClick={() => setActiveTab('color')}
          >
            <Palette size={13} strokeWidth={1.8} />
            Color
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'logo'}
            className={`segmented-item ${activeTab === 'logo' ? 'active' : ''}`}
            onClick={() => setActiveTab('logo')}
          >
            <ImageIcon size={13} strokeWidth={1.8} />
            Logo
          </button>
        </div>
      </div>

      {/* Controls Body */}
      <div className="controls-body" ref={controlsRef}>
        <div className="controls-inner" ref={controlsInnerRef}>
        {activeTab === 'content' && (
          <>
            <div className="section">
              <div className="type-pills">
                {CONTENT_TYPES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`type-pill ${config.contentType === item.id ? 'active' : ''}`}
                    onClick={() => updateConfig('contentType', item.id)}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {config.contentType === 'url' && (
              <div className="section">
                <div className="section-header">
                  <span className="section-label">URL or Text</span>
                  <span className="section-value">{config.text.length} chars</span>
                </div>
                <textarea
                  className="textarea-input"
                  placeholder="https://figma.com"
                  value={config.text}
                  onChange={(e) => updateConfig('text', e.target.value)}
                />
              </div>
            )}

            {config.contentType === 'wifi' && (
              <div className="section">
                <span className="section-label">Wi-Fi Network</span>
                <div className="field">
                  <span className="field-label">Network Name (SSID)</span>
                  <input
                    className="text-input"
                    value={config.wifi.ssid}
                    placeholder="Studio Wi-Fi"
                    onChange={(e) =>
                      updateConfig('wifi', { ...config.wifi, ssid: e.target.value })
                    }
                  />
                </div>
                <div className="input-grid-2">
                  <div className="field">
                    <span className="field-label">Security</span>
                    <select
                      className="select-input"
                      value={config.wifi.encryption}
                      onChange={(e) =>
                        updateConfig('wifi', {
                          ...config.wifi,
                          encryption: e.target.value as QrConfig['wifi']['encryption'],
                        })
                      }
                    >
                      <option value="WPA">WPA / WPA2</option>
                      <option value="WEP">WEP</option>
                      <option value="nopass">Open</option>
                    </select>
                  </div>
                  <div className="field">
                    <span className="field-label">Password</span>
                    <input
                      className="text-input"
                      type="text"
                      disabled={config.wifi.encryption === 'nopass'}
                      value={config.wifi.password}
                      placeholder="Optional"
                      onChange={(e) =>
                        updateConfig('wifi', { ...config.wifi, password: e.target.value })
                      }
                    />
                  </div>
                </div>
                <div className="toggle-row" style={{ marginTop: 2 }}>
                  <span className="field-label">Hidden network</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={config.wifi.hidden}
                    className={`switch ${config.wifi.hidden ? 'checked' : ''}`}
                    onClick={() =>
                      updateConfig('wifi', { ...config.wifi, hidden: !config.wifi.hidden })
                    }
                  >
                    <span className="switch-thumb" />
                  </button>
                </div>
              </div>
            )}

            {config.contentType === 'email' && (
              <div className="section">
                <span className="section-label">Email Message</span>
                <div className="field">
                  <span className="field-label">Recipient</span>
                  <input
                    className="text-input"
                    type="email"
                    placeholder="hello@studio.dev"
                    value={config.email.to}
                    onChange={(e) =>
                      updateConfig('email', { ...config.email, to: e.target.value })
                    }
                  />
                </div>
                <div className="field">
                  <span className="field-label">Subject</span>
                  <input
                    className="text-input"
                    placeholder="Hello!"
                    value={config.email.subject}
                    onChange={(e) =>
                      updateConfig('email', { ...config.email, subject: e.target.value })
                    }
                  />
                </div>
                <div className="field">
                  <span className="field-label">Body</span>
                  <textarea
                    className="textarea-input"
                    style={{ minHeight: 52 }}
                    placeholder="Optional prefilled message"
                    value={config.email.body}
                    onChange={(e) =>
                      updateConfig('email', { ...config.email, body: e.target.value })
                    }
                  />
                </div>
              </div>
            )}

            {config.contentType === 'phone' && (
              <div className="section">
                <span className="section-label">Phone Number</span>
                <input
                  className="text-input"
                  type="tel"
                  placeholder="+1 555 019 2834"
                  value={config.phone}
                  onChange={(e) => updateConfig('phone', e.target.value)}
                />
              </div>
            )}

            {config.contentType === 'vcard' && (
              <div className="section">
                <span className="section-label">Contact Card (vCard)</span>
                <div className="input-grid-2">
                  <input
                    className="text-input"
                    placeholder="First name"
                    value={config.vcard.firstName}
                    onChange={(e) =>
                      updateConfig('vcard', { ...config.vcard, firstName: e.target.value })
                    }
                  />
                  <input
                    className="text-input"
                    placeholder="Last name"
                    value={config.vcard.lastName}
                    onChange={(e) =>
                      updateConfig('vcard', { ...config.vcard, lastName: e.target.value })
                    }
                  />
                </div>
                <div className="input-grid-2">
                  <input
                    className="text-input"
                    placeholder="Company"
                    value={config.vcard.organization}
                    onChange={(e) =>
                      updateConfig('vcard', {
                        ...config.vcard,
                        organization: e.target.value,
                      })
                    }
                  />
                  <input
                    className="text-input"
                    placeholder="Role / Title"
                    value={config.vcard.title}
                    onChange={(e) =>
                      updateConfig('vcard', { ...config.vcard, title: e.target.value })
                    }
                  />
                </div>
                <div className="input-grid-2">
                  <input
                    className="text-input"
                    placeholder="Phone"
                    value={config.vcard.phone}
                    onChange={(e) =>
                      updateConfig('vcard', { ...config.vcard, phone: e.target.value })
                    }
                  />
                  <input
                    className="text-input"
                    placeholder="Email"
                    value={config.vcard.email}
                    onChange={(e) =>
                      updateConfig('vcard', { ...config.vcard, email: e.target.value })
                    }
                  />
                </div>
                <input
                  className="text-input"
                  placeholder="Website"
                  value={config.vcard.website}
                  onChange={(e) =>
                    updateConfig('vcard', { ...config.vcard, website: e.target.value })
                  }
                />
              </div>
            )}

            <div className="section">
              <div className="section-header">
                <span className="section-label">Canvas Size</span>
                <span className="section-value">{config.size} px</span>
              </div>
              <div className="chip-row">
                {QUICK_SIZES.map((s) => (
                  <button
                    key={s}
                    type="button"
                    className={`chip ${config.size === s ? 'active' : ''}`}
                    onClick={() => updateConfig('size', s)}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div className="section">
              <div className="section-header">
                <span className="section-label">Quiet Zone Margin</span>
                <span className="section-value">{config.margin} mod</span>
              </div>
              <input
                type="range"
                className="range-slider"
                min={0}
                max={6}
                step={0.5}
                value={config.margin}
                onChange={(e) => updateConfig('margin', Number(e.target.value))}
              />
            </div>

            <div className="section">
              <div className="section-header">
                <span className="section-label">Error Correction</span>
                <span className="section-value">
                  {config.logo ? 'Auto H (Logo)' : config.errorCorrection}
                </span>
              </div>
              <div className="segmented-control">
                {ECC_LEVELS.map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    className={`segmented-item ${config.errorCorrection === lvl ? 'active' : ''}`}
                    onClick={() => updateConfig('errorCorrection', lvl)}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {activeTab === 'style' && (
          <>
            <div className="section">
              <span className="section-label">Presets</span>
              <div className="presets-grid">
                {QR_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    className="preset-card"
                    onClick={() => setConfig((prev) => ({ ...prev, ...preset.patch }))}
                  >
                    <span
                      className="preset-swatch"
                      style={{
                        background: `linear-gradient(135deg, ${preset.swatch[0]}, ${preset.swatch[1]})`,
                      }}
                    />
                    <span>{preset.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="section">
              <span className="section-label">Modules</span>
              <div className="style-grid-5">
                {DOT_STYLES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`style-tile ${config.dotStyle === item.id ? 'active' : ''}`}
                    onClick={() => updateConfig('dotStyle', item.id)}
                  >
                    <DotStyleIcon styleType={item.id} />
                    <span>{item.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="section">
              <span className="section-label">Corner Frame</span>
              <div className="style-grid-4">
                {CORNER_SQUARE_STYLES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`style-tile ${
                      config.cornerSquareStyle === item.id ? 'active' : ''
                    }`}
                    onClick={() => updateConfig('cornerSquareStyle', item.id)}
                  >
                    <CornerSquareIcon styleType={item.id} />
                    <span>{item.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="section">
              <span className="section-label">Corner Eye</span>
              <div className="style-grid-3">
                {CORNER_DOT_STYLES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`style-tile ${
                      config.cornerDotStyle === item.id ? 'active' : ''
                    }`}
                    onClick={() => updateConfig('cornerDotStyle', item.id)}
                  >
                    <CornerDotIcon styleType={item.id} />
                    <span>{item.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {activeTab === 'color' && (
          <>
            <div className="section">
              <span className="section-label">Foreground</span>
              <div className="segmented-control">
                <button
                  type="button"
                  className={`segmented-item ${config.colorMode === 'solid' ? 'active' : ''}`}
                  onClick={() => updateConfig('colorMode', 'solid')}
                >
                  Solid
                </button>
                <button
                  type="button"
                  className={`segmented-item ${
                    config.colorMode === 'gradient' ? 'active' : ''
                  }`}
                  onClick={() => updateConfig('colorMode', 'gradient')}
                >
                  Gradient
                </button>
              </div>

              {config.colorMode === 'solid' ? (
                <>
                  <ColorInput
                    value={config.fgColor}
                    onChange={(hex) => updateConfig('fgColor', hex)}
                  />
                  <div className="swatches-row">
                    {QUICK_INKS.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        className={`quick-swatch ${
                          config.fgColor.toUpperCase() === hex ? 'active' : ''
                        }`}
                        style={{ backgroundColor: hex }}
                        onClick={() => updateConfig('fgColor', hex)}
                        aria-label={`Select ${hex}`}
                      />
                    ))}
                  </div>
                </>
              ) : (
                <>
                  <div className="input-grid-2">
                    <ColorInput
                      label="Start"
                      value={config.gradientStart}
                      onChange={(hex) => updateConfig('gradientStart', hex)}
                    />
                    <ColorInput
                      label="End"
                      value={config.gradientEnd}
                      onChange={(hex) => updateConfig('gradientEnd', hex)}
                    />
                  </div>
                  <div className="section-header" style={{ marginTop: 4 }}>
                    <span className="field-label">Gradient Angle</span>
                    <span className="section-value">{config.gradientAngle}°</span>
                  </div>
                  <input
                    type="range"
                    className="range-slider"
                    min={0}
                    max={360}
                    step={5}
                    value={config.gradientAngle}
                    onChange={(e) => updateConfig('gradientAngle', Number(e.target.value))}
                  />
                  <div className="chip-row">
                    {QUICK_ANGLES.map((deg) => (
                      <button
                        key={deg}
                        type="button"
                        className={`chip ${config.gradientAngle === deg ? 'active' : ''}`}
                        onClick={() => updateConfig('gradientAngle', deg)}
                      >
                        {deg}°
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            <div className="section">
              <div className="toggle-row">
                <span className="section-label">Custom Corner Color</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={config.customCornerColor}
                  className={`switch ${config.customCornerColor ? 'checked' : ''}`}
                  onClick={() =>
                    updateConfig('customCornerColor', !config.customCornerColor)
                  }
                >
                  <span className="switch-thumb" />
                </button>
              </div>
              {config.customCornerColor && (
                <ColorInput
                  value={config.cornerColor}
                  onChange={(hex) => updateConfig('cornerColor', hex)}
                />
              )}
            </div>

            <div className="section">
              <div className="toggle-row">
                <span className="section-label">Transparent Background</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={config.transparentBg}
                  className={`switch ${config.transparentBg ? 'checked' : ''}`}
                  onClick={() => updateConfig('transparentBg', !config.transparentBg)}
                >
                  <span className="switch-thumb" />
                </button>
              </div>

              {!config.transparentBg && (
                <>
                  <ColorInput
                    label="Background Fill"
                    value={config.bgColor}
                    onChange={(hex) => updateConfig('bgColor', hex)}
                  />
                  <div className="section-header" style={{ marginTop: 4 }}>
                    <span className="field-label">Corner Radius</span>
                    <span className="section-value">{config.bgRadius} px</span>
                  </div>
                  <input
                    type="range"
                    className="range-slider"
                    min={0}
                    max={48}
                    step={2}
                    value={config.bgRadius}
                    onChange={(e) => updateConfig('bgRadius', Number(e.target.value))}
                  />
                </>
              )}
            </div>
          </>
        )}

        {activeTab === 'logo' && (
          <>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/svg+xml,image/png,image/jpeg,image/webp"
              style={{ display: 'none' }}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleLogoFile(file);
                e.target.value = '';
              }}
            />

            {!config.logo ? (
              <div
                className={`dropzone ${isDragging ? 'dragging' : ''}`}
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  const file = e.dataTransfer.files?.[0];
                  if (file) handleLogoFile(file);
                }}
              >
                <Upload size={18} strokeWidth={1.7} />
                <span className="dropzone-title">Upload center logo</span>
                <span className="dropzone-sub">SVG, PNG, or WebP · Drag & drop or click</span>
              </div>
            ) : (
              <div className="logo-card">
                <img src={config.logo.dataUrl} alt={config.logo.name} className="logo-thumb" />
                <div className="logo-info">
                  <div className="logo-name">{config.logo.name}</div>
                  <div className="logo-meta">
                    {config.logo.svgString ? 'Vector SVG' : 'Raster Image'}
                  </div>
                </div>
                <button
                  type="button"
                  className="icon-btn"
                  title="Replace logo"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload size={13} />
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  title="Remove logo"
                  onClick={() => updateConfig('logo', null)}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            )}

            {inFigma && (
              <button
                type="button"
                className="secondary-btn"
                disabled={!selection.canUseAsLogo}
                onClick={() => postToPlugin({ type: 'import-selected-logo' })}
              >
                <Layers size={14} />
                {selection.canUseAsLogo && selection.selectedLayerName
                  ? `Use "${selection.selectedLayerName}"`
                  : 'Select a Figma layer to use as logo'}
              </button>
            )}

            {config.logo && (
              <>
                <div className="section">
                  <div className="section-header">
                    <span className="section-label">Logo Size</span>
                    <span className="section-value">
                      {Math.round(config.logo.sizeRatio * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    className="range-slider"
                    min={0.14}
                    max={0.3}
                    step={0.01}
                    value={config.logo.sizeRatio}
                    onChange={(e) =>
                      updateConfig('logo', {
                        ...config.logo!,
                        sizeRatio: Number(e.target.value),
                      })
                    }
                  />
                </div>

                <div className="section">
                  <div className="section-header">
                    <span className="section-label">Clearance Padding</span>
                    <span className="section-value">{config.logo.padding.toFixed(1)} mod</span>
                  </div>
                  <input
                    type="range"
                    className="range-slider"
                    min={0}
                    max={1.5}
                    step={0.1}
                    value={config.logo.padding}
                    onChange={(e) =>
                      updateConfig('logo', {
                        ...config.logo!,
                        padding: Number(e.target.value),
                      })
                    }
                  />
                </div>

                <div className="section">
                  <div className="section-header">
                    <span className="section-label">Logo Radius</span>
                    <span className="section-value">{config.logo.borderRadius}%</span>
                  </div>
                  <input
                    type="range"
                    className="range-slider"
                    min={0}
                    max={50}
                    step={2}
                    value={config.logo.borderRadius}
                    onChange={(e) =>
                      updateConfig('logo', {
                        ...config.logo!,
                        borderRadius: Number(e.target.value),
                      })
                    }
                  />
                </div>

                <div className="hint-box">
                  <ShieldCheck size={15} style={{ flexShrink: 0, marginTop: 1 }} />
                  <span>
                    Error correction is automatically boosted to <strong>High (H)</strong> so
                    your QR remains fast and reliable to scan.
                  </span>
                </div>
              </>
            )}
          </>
        )}
        </div>
      </div>

      {/* Sticky Action Footer */}
      <div className="footer">
        {selection.canUpdateQr ? (
          <>
            <button
              type="button"
              className="primary-btn"
              onClick={() => void handleInsertOrUpdate('update')}
            >
              <RefreshCw size={14} strokeWidth={2} />
              Update QR
            </button>
            <button
              type="button"
              className="footer-icon-btn"
              title="Insert as new QR frame"
              onClick={() => void handleInsertOrUpdate('insert')}
            >
              <Plus size={14} />
            </button>
          </>
        ) : (
          <button
            type="button"
            className="primary-btn"
            onClick={() => void handleInsertOrUpdate('insert')}
          >
            <Plus size={15} strokeWidth={2.2} />
            {inFigma ? 'Insert to Canvas' : 'Export SVG'}
          </button>
        )}

        <button
          type="button"
          className="footer-icon-btn"
          title="Export 3x Retina PNG"
          onClick={handleDownloadPng}
        >
          PNG
        </button>
      </div>
    </div>
  );
};
