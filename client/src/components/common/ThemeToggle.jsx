import React, { useState, useRef, useEffect } from 'react';
import { Sun, Moon, Monitor, Check } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

export default function ThemeToggle({ className = '', showLabel = false }) {
  const { theme, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const options = [
    { id: 'light', label: 'Light', icon: Sun },
    { id: 'dark', label: 'Dark', icon: Moon },
    { id: 'system', label: 'System Default', icon: Monitor },
  ];

  const currentOption = options.find((o) => o.id === theme) || options[0];
  const CurrentIcon = currentOption.icon;

  return (
    <div className={`relative ${className}`} ref={containerRef}>
      <button
        type="button"
        id="theme-toggle-btn"
        data-active-theme={theme}
        onClick={() => setOpen(!open)}
        className="inline-flex items-center justify-center gap-1.5 h-10 px-2.5 sm:px-3 rounded-lg border border-outline bg-surface-white text-on-surface hover:bg-surface-ivory hover:text-primary transition-colors cursor-pointer text-xs font-label font-medium shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary shrink-0"
        aria-label={`Theme selector (current: ${currentOption.label})`}
        aria-expanded={open}
        title={`Current Theme: ${currentOption.label} (Click to change)`}
      >
        <CurrentIcon className="w-4 h-4 text-primary shrink-0" />
        <span className="hidden sm:inline font-medium">{currentOption.label}</span>
        <span className="material-symbols-outlined text-[16px] text-on-surface-muted transition-transform duration-150 shrink-0">
          {open ? 'expand_less' : 'expand_more'}
        </span>
      </button>

      {open && (
        <div
          id="theme-dropdown-menu"
          className="absolute right-0 mt-2 w-48 bg-surface-white border border-outline rounded-xl shadow-xl py-1.5 z-[100] animate-in fade-in slide-in-from-top-1 duration-150"
          role="menu"
        >
          <div className="px-3 py-1.5 text-[10px] font-bold text-on-surface-muted uppercase tracking-wider border-b border-outline/50 mb-1">
            Appearance Theme
          </div>
          {options.map((opt) => {
            const Icon = opt.icon;
            const isSelected = theme === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                id={`theme-opt-${opt.id}`}
                data-theme-option={opt.id}
                onClick={() => {
                  setTheme(opt.id);
                  setOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3 py-2 text-xs font-medium font-label transition-colors text-left cursor-pointer ${
                  isSelected
                    ? 'text-primary bg-primary-tint font-semibold'
                    : 'text-on-surface hover:bg-surface-ivory hover:text-primary'
                }`}
                role="menuitem"
              >
                <span className="flex items-center gap-2.5">
                  <Icon className={`w-4 h-4 ${isSelected ? 'text-primary' : 'text-on-surface-muted'}`} />
                  <span>{opt.label}</span>
                </span>
                {isSelected && <Check className="w-3.5 h-3.5 text-primary shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
