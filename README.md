# QR Studio — Free Open Source QR Generator for Figma

![QR Studio — Free Vector QR Generator for Figma](assets/cover-1920x960.png)

A minimalist, Figma-native **100% vector QR code generator** built for Figma, FigJam, and Figma Slides. Completely offline, zero tracking, MIT licensed.

## Features

- **100% Crisp Editable Vectors** — Inserts clean merged SVG paths directly onto your Figma canvas (never blurry rasters).
- **5 Module Styles** — `Fluid` (organic connected clusters), `Rounded`, `Dots`, `Square`, and `Diamond`.
- **Custom Finder Patterns** — Mix & match `Rounded`, `Leaf`, `Circle`, and `Square` corner frames & eyes, with optional custom corner colors.
- **Solid & Linear Gradients** — Full hex color pickers, gradient angle slider, transparent background toggle, and rounded card corners.
- **Center Logo Support** — Upload any SVG/PNG logo or **import any selected Figma layer** directly as the center mark, with automatic High (`H`) error correction and smart module cutout.
- **Live Re-editing** — Select any QR Studio frame on your canvas to restore its exact settings and update it in place.
- **5 Content Templates** — URL/Text, Wi-Fi, Email, Phone, and vCard contact cards.
- **Figma-Native Light & Dark Mode** — Automatically adapts to your Figma theme via official `--figma-color-*` CSS variables.
- **Quick Exports** — One-click SVG copy, SVG download, and 3× Retina PNG download.

## Quick Start (Load in Figma Desktop)

1. Install dependencies and build the plugin:
   ```bash
   npm install
   npm run build
   ```
2. Open **Figma Desktop** → **Plugins** → **Development** → **Import plugin from manifest…**
3. Select the `manifest.json` file from this repository.
4. Run **QR Studio — Free Vector QR Generator** from your Plugins menu.

## Development

- **Preview UI in browser** (includes a Light/Dark theme toggle):
  ```bash
  npm run dev
  ```
- **Run typecheck & unit tests**:
  ```bash
  npm run typecheck
  npm test
  ```
- **Build production bundle** (`dist/code.js` + single-file `dist/index.html`):
  ```bash
  npm run build
  ```

## Architecture

```text
src/
├── core/
│   ├── qrEngine.ts          # Pure QR matrix & optimized vector SVG path engine
│   ├── contentFormatters.ts # URL, Wi-Fi, Email, Phone, and vCard formatters
│   ├── presets.ts           # Curated visual presets & defaults
│   └── qrEngine.test.ts     # Vitest unit tests
├── plugin/
│   └── code.ts              # Figma sandbox controller (insert, live-update, layer logo import)
├── shared/
│   └── types.ts             # Shared TypeScript types & UI↔Sandbox message protocol
└── ui/
    ├── App.tsx              # React plugin UI
    ├── components/          # Style icons & color inputs
    ├── styles/tokens.css    # Figma themeColors bridge & minimalist styling
    └── utils/exportHelpers.ts
```

## License

MIT — free for personal and commercial use. Contributions welcome!
