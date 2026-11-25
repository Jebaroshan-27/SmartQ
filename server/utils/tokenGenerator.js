import crypto from 'crypto';

export const generateId = (prefix = 'id') => {
  const timestamp = Date.now().toString(36);
  const randomStr = crypto.randomBytes(4).toString('hex');
  return `${prefix}_${timestamp}_${randomStr}`;
};

/**
 * Format token number from prefix and daily sequence number
 * e.g. HC + 42 -> HC-042
 */
export const formatTokenNumber = (prefix = 'TQ', sequenceNumber = 1) => {
  const cleanPrefix = (prefix || 'TQ').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const paddedSeq = String(sequenceNumber).padStart(3, '0');
  return `${cleanPrefix}-${paddedSeq}`;
};

export const generateVerificationCode = () => {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
};
