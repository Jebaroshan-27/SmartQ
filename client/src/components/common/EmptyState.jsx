import React from 'react';

export default function EmptyState({
  icon = 'inbox',
  title = 'No records found',
  description,
  message,
  actionLabel,
  onAction,
  className = '',
}) {
  const descText = description || message || 'There are no items created or stored yet.';

  const renderIcon = () => {
    if (!icon) return null;
    if (React.isValidElement(icon)) {
      return icon;
    }
    if (typeof icon === 'function' || (typeof icon === 'object' && icon !== null && (icon.$$typeof || icon.render))) {
      const IconComponent = icon;
      return <IconComponent className="w-7 h-7 text-primary" />;
    }
    if (typeof icon === 'string') {
      return <span className="material-symbols-outlined text-2xl">{icon}</span>;
    }
    return null;
  };

  return (
    <div
      className={`flex flex-col items-center justify-center p-8 sm:p-12 text-center bg-surface-white border border-outline border-dashed rounded-lg ${className}`}
    >
      <div className="w-14 h-14 rounded-full bg-surface-lavender text-primary flex items-center justify-center mb-4">
        {renderIcon()}
      </div>
      <h3 className="font-title text-title-md text-on-surface mb-1">{title}</h3>
      <p className="font-body text-body-sm text-on-surface-muted max-w-sm mb-5">
        {descText}
      </p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="inline-flex items-center gap-2 h-10 px-4 rounded bg-primary text-on-primary font-label text-label-md hover:bg-primary-hover transition-colors duration-state-change cursor-pointer"
        >
          <span className="material-symbols-outlined text-[18px]">add</span>
          <span>{actionLabel}</span>
        </button>
      )}
    </div>
  );
}
