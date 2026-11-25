/** @type {import('tailwindcss').Config} */
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function withOpacity(variableName) {
  return ({ opacityValue }) => {
    if (opacityValue !== undefined) {
      return `rgb(var(${variableName}) / ${opacityValue})`;
    }
    return `rgb(var(${variableName}))`;
  };
}

export default {
  content: [
    path.resolve(__dirname, 'index.html').replace(/\\/g, '/'),
    path.resolve(__dirname, 'src/**/*.{js,ts,jsx,tsx}').replace(/\\/g, '/'),
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        'primary': withOpacity('--color-primary-rgb'),
        'on-primary': withOpacity('--color-on-primary-rgb'),
        'primary-hover': withOpacity('--color-primary-hover-rgb'),
        'deep-indigo': withOpacity('--color-primary-hover-rgb'),
        'accent-violet': withOpacity('--color-primary-rgb'),
        'primary-tint': withOpacity('--color-primary-tint-rgb'),
        'secondary': withOpacity('--color-primary-rgb'),
        'sidebar': withOpacity('--bg-sidebar-rgb'),
        'surface': withOpacity('--bg-card-rgb'),
        'surface-white': withOpacity('--bg-card-rgb'),
        'surface-ivory': withOpacity('--bg-app-rgb'),
        'surface-lavender': withOpacity('--surface-lavender-rgb'),
        'surface-warm': withOpacity('--surface-warm-rgb'),
        'surface-grey': withOpacity('--surface-grey-rgb'),
        'surface-card': withOpacity('--bg-card-rgb'),
        'surface-elevated': withOpacity('--bg-elevated-rgb'),
        'surface-dark': withOpacity('--surface-dark-rgb'),
        'on-surface': withOpacity('--text-primary-rgb'),
        'on-surface-muted': withOpacity('--text-secondary-rgb'),
        'on-dark': withOpacity('--text-on-dark-rgb'),
        'on-dark-muted': withOpacity('--text-on-dark-muted-rgb'),
        'on-primary-muted': withOpacity('--color-primary-tint-rgb'),
        'outline': withOpacity('--border-outline-rgb'),
        'outline-hover': withOpacity('--border-outline-hover-rgb'),
        'outline-dark': withOpacity('--border-outline-dark-rgb'),
        'success': withOpacity('--color-success-rgb'),
        'success-tint': withOpacity('--color-success-tint-rgb'),
        'warning': withOpacity('--color-warning-rgb'),
        'warning-tint': withOpacity('--color-warning-tint-rgb'),
        'danger': withOpacity('--color-danger-rgb'),
        'danger-tint': withOpacity('--color-danger-tint-rgb'),
      },
      borderRadius: {
        'sm': '6px',
        'DEFAULT': '8px',
        'md': '12px',
        'lg': '16px',
        'full': '9999px',
      },
      spacing: {
        'gutter-xs': '4px',
        'gutter-sm': '8px',
        'gutter-md': '16px',
        'gutter-lg': '24px',
        'gutter-xl': '32px',
        'section-sm': '64px',
        'section-lg': '88px',
      },
      fontFamily: {
        'sans': ['"Outfit"', 'sans-serif'],
        'display': ['"Outfit"', 'sans-serif'],
        'headline': ['"Outfit"', 'sans-serif'],
        'title': ['"Outfit"', 'sans-serif'],
        'body': ['"Outfit"', 'sans-serif'],
        'label': ['"Outfit"', 'sans-serif'],
      },
      fontSize: {
        'display-lg': ['60px', { lineHeight: '66px', letterSpacing: '-1.5px', fontWeight: '700' }],
        'display-lg-mobile': ['32px', { lineHeight: '38px', letterSpacing: '-0.8px', fontWeight: '700' }],
        'headline-lg': ['36px', { lineHeight: '44px', letterSpacing: '-0.8px', fontWeight: '600' }],
        'headline-lg-mobile': ['28px', { lineHeight: '34px', letterSpacing: '-0.5px', fontWeight: '600' }],
        'title-md': ['18px', { lineHeight: '26px', letterSpacing: '-0.2px', fontWeight: '600' }],
        'body-lg': ['16px', { lineHeight: '26px', letterSpacing: '0px', fontWeight: '400' }],
        'body-md': ['15px', { lineHeight: '24px', letterSpacing: '0px', fontWeight: '400' }],
        'body-sm': ['14px', { lineHeight: '20px', letterSpacing: '0px', fontWeight: '400' }],
        'label-lg': ['15px', { lineHeight: '20px', letterSpacing: '0px', fontWeight: '500' }],
        'label-md': ['14px', { lineHeight: '18px', letterSpacing: '0px', fontWeight: '500' }],
        'label-sm': ['12px', { lineHeight: '16px', letterSpacing: '1.2px', fontWeight: '600' }],
      },
      transitionDuration: {
        'state-change': '150ms',
        'surface-enter': '220ms',
      },
      transitionTimingFunction: {
        'state-change': 'ease-out',
        'surface-enter': 'cubic-bezier(0.2, 0, 0, 1)',
      },
    },
  },
  plugins: [],
};
