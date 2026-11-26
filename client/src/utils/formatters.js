/**
 * Formatting helpers for SmartQ UI
 */

export function formatDate(dateString) {
  if (!dateString) return '—';
  try {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return dateString;
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return dateString;
  }
}

export function formatTime(dateString) {
  if (!dateString) return '—';
  try {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return dateString;
    return d.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return dateString;
  }
}

export function formatDateTime(dateString) {
  if (!dateString) return '—';
  try {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return dateString;
    return `${formatDate(dateString)}, ${formatTime(dateString)}`;
  } catch {
    return dateString;
  }
}

export function getStatusBadge(status) {
  const s = (status || '').toLowerCase();
  switch (s) {
    case 'waiting':
      return {
        bg: 'bg-surface-lavender',
        text: 'text-primary',
        dot: 'bg-primary',
        label: 'Waiting',
      };
    case 'serving':
    case 'called':
    case 'active':
    case 'approved':
    case 'open':
    case 'completed':
    case 'resolved':
      return {
        bg: 'bg-success-tint',
        text: 'text-success',
        dot: 'bg-success',
        label: s.charAt(0).toUpperCase() + s.slice(1),
      };
    case 'pending':
    case 'in_progress':
    case 'paused':
      return {
        bg: 'bg-warning-tint',
        text: 'text-warning',
        dot: 'bg-warning',
        label: s === 'in_progress' ? 'In Progress' : s.charAt(0).toUpperCase() + s.slice(1),
      };
    case 'cancelled':
    case 'rejected':
    case 'suspended':
    case 'closed':
    case 'inactive':
      return {
        bg: 'bg-danger-tint',
        text: 'text-danger',
        dot: 'bg-danger',
        label: s.charAt(0).toUpperCase() + s.slice(1),
      };
    case 'skipped':
      return {
        bg: 'bg-surface-grey',
        text: 'text-on-surface-muted',
        dot: 'bg-on-surface-muted',
        label: 'Skipped',
      };
    default:
      return {
        bg: 'bg-surface-grey',
        text: 'text-on-surface-muted',
        dot: 'bg-on-surface-muted',
        label: status || 'Unknown',
      };
  }
}
