import React, { useEffect, useState } from 'react';

interface ColorInputProps {
  value: string;
  onChange: (hex: string) => void;
  label?: string;
}

function normalizeHex(input: string): string | null {
  const cleaned = input.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `#${cleaned.toUpperCase()}`;
  }
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    const expanded = cleaned
      .split('')
      .map((ch) => ch + ch)
      .join('');
    return `#${expanded.toUpperCase()}`;
  }
  return null;
}

export const ColorInput: React.FC<ColorInputProps> = ({ value, onChange, label }) => {
  const [draft, setDraft] = useState(value.toUpperCase());

  useEffect(() => {
    setDraft(value.toUpperCase());
  }, [value]);

  const commit = (raw: string) => {
    const parsed = normalizeHex(raw);
    if (parsed) {
      onChange(parsed);
      setDraft(parsed);
    } else {
      setDraft(value.toUpperCase());
    }
  };

  return (
    <div className="field">
      {label && <span className="field-label">{label}</span>}
      <div className="color-input-row">
        <div className="color-swatch-wrap" style={{ backgroundColor: value }}>
          <input
            type="color"
            className="color-swatch-native"
            value={value}
            onChange={(e) => onChange(e.target.value.toUpperCase())}
            aria-label={label || 'Pick color'}
          />
        </div>
        <input
          type="text"
          className="color-hex-input"
          value={draft}
          maxLength={7}
          onChange={(e) => {
            const next = e.target.value;
            setDraft(next);
            const parsed = normalizeHex(next);
            if (parsed) onChange(parsed);
          }}
          onBlur={() => commit(draft)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') commit(draft);
          }}
        />
      </div>
    </div>
  );
};
