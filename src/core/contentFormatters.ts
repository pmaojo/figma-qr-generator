import { QrConfig } from '../shared/types';

function escapeWifi(value: string): string {
  return value.replace(/([\\;,:"])/g, '\\$1');
}

export function formatQrPayload(config: QrConfig): string {
  switch (config.contentType) {
    case 'url':
      return config.text.trim() || 'https://figma.com';

    case 'wifi': {
      const { ssid, password, encryption, hidden } = config.wifi;
      const safeSsid = escapeWifi(ssid.trim() || 'MyNetwork');
      const safePass = encryption === 'nopass' ? '' : escapeWifi(password);
      return `WIFI:T:${encryption};S:${safeSsid};P:${safePass};H:${hidden ? 'true' : 'false'};;`;
    }

    case 'email': {
      const to = config.email.to.trim() || 'hello@example.com';
      const params: string[] = [];
      if (config.email.subject.trim()) {
        params.push(`subject=${encodeURIComponent(config.email.subject.trim())}`);
      }
      if (config.email.body.trim()) {
        params.push(`body=${encodeURIComponent(config.email.body.trim())}`);
      }
      return params.length > 0 ? `mailto:${to}?${params.join('&')}` : `mailto:${to}`;
    }

    case 'phone': {
      const cleaned = config.phone.trim() || '+15551234567';
      return `tel:${cleaned}`;
    }

    case 'vcard': {
      const v = config.vcard;
      const fullName = `${v.firstName} ${v.lastName}`.trim() || 'Ada Lovelace';
      const lines = [
        'BEGIN:VCARD',
        'VERSION:3.0',
        `N:${v.lastName.trim()};${v.firstName.trim()};;;`,
        `FN:${fullName}`,
      ];
      if (v.organization.trim()) lines.push(`ORG:${v.organization.trim()}`);
      if (v.title.trim()) lines.push(`TITLE:${v.title.trim()}`);
      if (v.phone.trim()) lines.push(`TEL;TYPE=CELL:${v.phone.trim()}`);
      if (v.email.trim()) lines.push(`EMAIL:${v.email.trim()}`);
      if (v.website.trim()) lines.push(`URL:${v.website.trim()}`);
      lines.push('END:VCARD');
      return lines.join('\n');
    }
  }
}

export function buildLayerName(config: QrConfig): string {
  switch (config.contentType) {
    case 'url': {
      const raw = config.text.trim();
      if (!raw) return 'QR · figma.com';
      const clean = raw.replace(/^https?:\/\//i, '').replace(/\/$/, '');
      return `QR · ${clean.slice(0, 32)}`;
    }
    case 'wifi':
      return `QR · Wi-Fi (${config.wifi.ssid.trim() || 'Network'})`;
    case 'email':
      return `QR · ${config.email.to.trim() || 'Email'}`;
    case 'phone':
      return `QR · ${config.phone.trim() || 'Phone'}`;
    case 'vcard': {
      const name = `${config.vcard.firstName} ${config.vcard.lastName}`.trim();
      return `QR · ${name || 'Contact'}`;
    }
  }
}
