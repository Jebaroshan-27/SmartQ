import React from 'react';
import { getStatusBadge } from '../../utils/formatters';

export default function StatusBadge({ status, className = '' }) {
  const badge = getStatusBadge(status);
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-label text-xs font-medium ${badge.bg} ${badge.text} ${className}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`}></span>
      <span>{badge.label}</span>
    </span>
  );
}
