import { PluginMessage, QrConfig, SelectionInfo, UIMessage } from '../shared/types';

const PLUGIN_DATA_KEY = 'qr-studio-config';

figma.showUI(__html__, {
  width: 368,
  height: 640,
  themeColors: true,
});

function postToUI(message: PluginMessage): void {
  figma.ui.postMessage(message);
}

function getSelectionInfo(): SelectionInfo {
  const selection = figma.currentPage.selection;
  if (selection.length !== 1) {
    return {
      canUpdateQr: false,
      selectedQr: null,
      canUseAsLogo: false,
      selectedLayerName: null,
    };
  }

  const node = selection[0];
  const rawConfig = node.getPluginData(PLUGIN_DATA_KEY);
  if (rawConfig) {
    try {
      const config = JSON.parse(rawConfig) as QrConfig;
      return {
        canUpdateQr: true,
        selectedQr: {
          nodeId: node.id,
          nodeName: node.name,
          config,
        },
        canUseAsLogo: false,
        selectedLayerName: null,
      };
    } catch {
      // Ignore malformed plugin data
    }
  }

  const canExport = 'exportAsync' in node;
  return {
    canUpdateQr: false,
    selectedQr: null,
    canUseAsLogo: canExport,
    selectedLayerName: canExport ? node.name : null,
  };
}

function sendSelectionUpdate(): void {
  postToUI({ type: 'selection-info', info: getSelectionInfo() });
}

function createQrFrame(
  svg: string,
  config: QrConfig,
  layerName: string,
  logoPngBytes?: number[],
  logoSvg?: string,
  logoBox?: { x: number; y: number; size: number; borderRadius: number }
): FrameNode {
  const frame = figma.createNodeFromSvg(svg);
  frame.name = layerName;
  frame.clipsContent = true;

  if (!config.transparentBg && config.bgRadius > 0) {
    frame.cornerRadius = Math.min(config.bgRadius, config.size / 2);
  }

  if (logoBox) {
    if (logoSvg) {
      try {
        const logoNode = figma.createNodeFromSvg(logoSvg);
        logoNode.name = 'Logo';
        const scale = Math.min(
          logoBox.size / Math.max(logoNode.width, 1),
          logoBox.size / Math.max(logoNode.height, 1)
        );
        const targetW = Math.max(1, logoNode.width * scale);
        const targetH = Math.max(1, logoNode.height * scale);
        logoNode.resize(targetW, targetH);
        logoNode.x = logoBox.x + (logoBox.size - targetW) / 2;
        logoNode.y = logoBox.y + (logoBox.size - targetH) / 2;
        if (logoBox.borderRadius > 0) {
          logoNode.cornerRadius = logoBox.borderRadius;
          logoNode.clipsContent = true;
        }
        frame.appendChild(logoNode);
      } catch {
        // Fallback to raster bytes if SVG import fails
        if (logoPngBytes) {
          appendRasterLogo(frame, logoPngBytes, logoBox);
        }
      }
    } else if (logoPngBytes) {
      appendRasterLogo(frame, logoPngBytes, logoBox);
    }
  }

  frame.setPluginData(PLUGIN_DATA_KEY, JSON.stringify(config));
  return frame;
}

function appendRasterLogo(
  frame: FrameNode,
  logoPngBytes: number[],
  logoBox: { x: number; y: number; size: number; borderRadius: number }
): void {
  const image = figma.createImage(new Uint8Array(logoPngBytes));
  const rect = figma.createRectangle();
  rect.name = 'Logo';
  rect.x = logoBox.x;
  rect.y = logoBox.y;
  rect.resize(logoBox.size, logoBox.size);
  rect.cornerRadius = logoBox.borderRadius;
  rect.fills = [
    {
      type: 'IMAGE',
      imageHash: image.hash,
      scaleMode: 'FIT',
    },
  ];
  frame.appendChild(rect);
}

figma.on('selectionchange', () => {
  sendSelectionUpdate();
});

figma.ui.onmessage = async (msg: UIMessage) => {
  switch (msg.type) {
    case 'request-selection': {
      sendSelectionUpdate();
      break;
    }

    case 'insert-qr': {
      try {
        const frame = createQrFrame(
          msg.svg,
          msg.config,
          msg.layerName,
          msg.logoPngBytes,
          msg.logoSvg,
          msg.logoBox
        );
        const center = figma.viewport.center;
        frame.x = Math.round(center.x - frame.width / 2);
        frame.y = Math.round(center.y - frame.height / 2);
        figma.currentPage.appendChild(frame);
        figma.currentPage.selection = [frame];
        figma.notify('QR code inserted as vector');
        sendSelectionUpdate();
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to insert QR code';
        postToUI({ type: 'error', message });
        figma.notify(message, { error: true });
      }
      break;
    }

    case 'update-qr': {
      try {
        const existing = await figma.getNodeByIdAsync(msg.nodeId);
        const frame = createQrFrame(
          msg.svg,
          msg.config,
          msg.layerName,
          msg.logoPngBytes,
          msg.logoSvg,
          msg.logoBox
        );

        if (existing && 'parent' in existing && existing.parent && 'x' in existing) {
          const parent = existing.parent;
          const idx = parent.children.indexOf(existing as SceneNode);
          frame.x = existing.x;
          frame.y = existing.y;
          if ('insertChild' in parent) {
            parent.insertChild(Math.max(0, idx), frame);
          } else {
            figma.currentPage.appendChild(frame);
          }
          existing.remove();
        } else {
          const center = figma.viewport.center;
          frame.x = Math.round(center.x - frame.width / 2);
          frame.y = Math.round(center.y - frame.height / 2);
          figma.currentPage.appendChild(frame);
        }

        figma.currentPage.selection = [frame];
        figma.notify('QR code updated');
        sendSelectionUpdate();
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to update QR code';
        postToUI({ type: 'error', message });
        figma.notify(message, { error: true });
      }
      break;
    }

    case 'import-selected-logo': {
      const selection = figma.currentPage.selection;
      if (selection.length !== 1) {
        figma.notify('Select a single layer to use as logo', { error: true });
        return;
      }
      const node = selection[0];
      try {
        const bytes = await node.exportAsync({
          format: 'PNG',
          constraint: { type: 'WIDTH', value: 256 },
        });
        const base64 = figma.base64Encode(bytes);
        let svgString: string | undefined;
        try {
          const svgCandidate = await node.exportAsync({ format: 'SVG_STRING' });
          if (svgCandidate && svgCandidate.length < 60000 && !svgCandidate.includes('<image')) {
            svgString = svgCandidate;
          }
        } catch {
          // Raster fallback is already ready
        }
        postToUI({
          type: 'logo-imported',
          name: node.name,
          dataUrl: `data:image/png;base64,${base64}`,
          svgString,
        });
        figma.notify(`Loaded "${node.name}" as logo`);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Could not export selected layer';
        postToUI({ type: 'error', message });
        figma.notify(message, { error: true });
      }
      break;
    }

    case 'resize': {
      const clamped = Math.min(Math.max(Math.ceil(msg.height), 440), 820);
      figma.ui.resize(368, clamped);
      break;
    }

    case 'notify': {
      figma.notify(msg.message);
      break;
    }
  }
};
