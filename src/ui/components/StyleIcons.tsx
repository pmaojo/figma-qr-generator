import React from 'react';
import { CornerDotStyle, CornerSquareStyle, DotStyle } from '../../shared/types';

export const DotStyleIcon: React.FC<{ styleType: DotStyle }> = ({ styleType }) => {
  switch (styleType) {
    case 'square':
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
          <rect x="3" y="3" width="5" height="5" />
          <rect x="9.5" y="3" width="5" height="5" />
          <rect x="16" y="9.5" width="5" height="5" />
          <rect x="3" y="9.5" width="5" height="5" />
          <rect x="9.5" y="16" width="5" height="5" />
          <rect x="16" y="16" width="5" height="5" />
        </svg>
      );
    case 'fluid':
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
          <path d="M5.5 3h9v5H8v6.5a2.5 2.5 0 0 1-5 0v-9A2.5 2.5 0 0 1 5.5 3Z" />
          <rect x="16" y="3" width="5" height="5" rx="2.5" />
          <path d="M16 9.5h2.5A2.5 2.5 0 0 1 21 12v6.5a2.5 2.5 0 0 1-2.5 2.5H12a2.5 2.5 0 0 1 0-5h4V9.5Z" />
        </svg>
      );
    case 'rounded':
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
          <rect x="3" y="3" width="5" height="5" rx="1.6" />
          <rect x="9.5" y="3" width="5" height="5" rx="1.6" />
          <rect x="16" y="9.5" width="5" height="5" rx="1.6" />
          <rect x="3" y="9.5" width="5" height="5" rx="1.6" />
          <rect x="9.5" y="16" width="5" height="5" rx="1.6" />
          <rect x="16" y="16" width="5" height="5" rx="1.6" />
        </svg>
      );
    case 'dots':
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
          <circle cx="5.5" cy="5.5" r="2.4" />
          <circle cx="12" cy="5.5" r="2.4" />
          <circle cx="18.5" cy="12" r="2.4" />
          <circle cx="5.5" cy="12" r="2.4" />
          <circle cx="12" cy="18.5" r="2.4" />
          <circle cx="18.5" cy="18.5" r="2.4" />
        </svg>
      );
    case 'diamond':
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
          <polygon points="5.5,2.8 8.2,5.5 5.5,8.2 2.8,5.5" />
          <polygon points="12,2.8 14.7,5.5 12,8.2 9.3,5.5" />
          <polygon points="18.5,9.3 21.2,12 18.5,14.7 15.8,12" />
          <polygon points="5.5,9.3 8.2,12 5.5,14.7 2.8,12" />
          <polygon points="12,15.8 14.7,18.5 12,21.2 9.3,18.5" />
          <polygon points="18.5,15.8 21.2,18.5 18.5,21.2 15.8,18.5" />
        </svg>
      );
  }
};

export const CornerSquareIcon: React.FC<{ styleType: CornerSquareStyle }> = ({
  styleType,
}) => {
  switch (styleType) {
    case 'square':
      return (
        <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="2.6">
          <rect x="3.3" y="3.3" width="15.4" height="15.4" />
        </svg>
      );
    case 'rounded':
      return (
        <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="2.6">
          <rect x="3.3" y="3.3" width="15.4" height="15.4" rx="4.2" />
        </svg>
      );
    case 'circle':
      return (
        <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="2.6">
          <circle cx="11" cy="11" r="7.7" />
        </svg>
      );
    case 'leaf':
      return (
        <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="2.6">
          <path d="M9.5 3.3h3A6.2 6.2 0 0 1 18.7 9.5v8a1.2 1.2 0 0 1-1.2 1.2h-8A6.2 6.2 0 0 1 3.3 12.5v-3A6.2 6.2 0 0 1 9.5 3.3Z" />
        </svg>
      );
  }
};

export const CornerDotIcon: React.FC<{ styleType: CornerDotStyle }> = ({ styleType }) => {
  switch (styleType) {
    case 'square':
      return (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
          <rect x="5" y="5" width="10" height="10" />
        </svg>
      );
    case 'rounded':
      return (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
          <rect x="5" y="5" width="10" height="10" rx="3" />
        </svg>
      );
    case 'circle':
      return (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
          <circle cx="10" cy="10" r="5" />
        </svg>
      );
  }
};
