import React, { useEffect } from 'react';

const SIZE_MAP = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
  full: 'max-w-5xl',
};

export default function Modal({
  isOpen,
  onClose,
  title,
  children,
  size = 'md',
  maxWidth,
}) {
  const widthClass = maxWidth || SIZE_MAP[size] || 'max-w-lg';

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.body.style.overflow = 'unset';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-surface-dark/40 transition-opacity backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />
      {/* Container */}
      <div className="min-h-screen px-3 sm:px-4 text-center flex items-center justify-center py-6">
        <div
          className={`inline-block w-full ${widthClass} max-w-[calc(100vw-1.5rem)] p-4 sm:p-6 text-left align-middle transition-all transform bg-surface-white border border-outline rounded-xl shadow-xl relative z-10 max-h-[90vh] flex flex-col`}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-3 sm:pb-4 border-b border-outline mb-4 shrink-0">
            <h3 className="font-title text-base sm:text-title-md text-on-surface font-semibold truncate pr-2">
              {title}
            </h3>
            <button
              onClick={onClose}
              className="w-9 h-9 sm:w-8 sm:h-8 rounded border border-outline flex items-center justify-center text-on-surface-muted hover:text-on-surface hover:bg-surface-ivory transition-colors cursor-pointer shrink-0"
              aria-label="Close modal"
            >
              <span className="material-symbols-outlined text-[18px]">close</span>
            </button>
          </div>
          {/* Content (scrollable if exceeds 90vh) */}
          <div className="overflow-y-auto flex-1 pr-0.5 min-w-0">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
