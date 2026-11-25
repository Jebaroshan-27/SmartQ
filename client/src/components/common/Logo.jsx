import React from 'react';
import { Link } from 'react-router-dom';

export default function Logo({ className = '', showText = true, to = '/' }) {
  return (
    <Link
      to={to}
      className={`inline-flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm ${className}`}
    >
      <svg
        width="28"
        height="28"
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="28" height="28" rx="7" fill="var(--color-primary, #5145CD)"></rect>
        <circle cx="13" cy="13" r="5.5" stroke="var(--logo-mark-stroke, #FFFFFF)" strokeWidth="2.2"></circle>
        <path d="M16.5 16.5L21 21" stroke="var(--logo-mark-stroke, #FFFFFF)" strokeWidth="2.2" strokeLinecap="round"></path>
        <circle cx="21" cy="8.5" r="1.5" fill="var(--logo-mark-stroke, #FFFFFF)" fillOpacity="0.75"></circle>
        <circle cx="21" cy="13" r="1.5" fill="var(--logo-mark-stroke, #FFFFFF)" fillOpacity="0.45"></circle>
      </svg>
      {showText && (
        <span className="font-title text-title-md text-on-surface tracking-tight font-semibold">
          SmartQ
        </span>
      )}
    </Link>
  );
}
