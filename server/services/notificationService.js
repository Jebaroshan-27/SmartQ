import Notification from '../models/Notification.js';
import User from '../models/User.js';
import Organization from '../models/Organization.js';
import Token from '../models/Token.js';
import { sendNotificationEmail } from '../utils/emailService.js';
import { renderEmailTemplate } from './emailTemplateService.js';
import { emitToUser, emitToBranch } from '../sockets/socketHandler.js';
import { ROLES } from '../config/constants.js';

import { normalizeOrigin } from '../config/env.js';

const getClientBaseUrl = () => {
  const firstClientUrl = (process.env.CLIENT_URL || '')
    .split(',')
    .map(normalizeOrigin)
    .find(Boolean);
  return firstClientUrl || 'http://localhost:3000';
};
const CLIENT_BASE_URL = getClientBaseUrl();

/**
 * Maps notification types to user notification preferences
 */
const PREFERENCE_KEY_MAP = {
  booking_confirmed: 'emailBookingConfirmation',
  token_assigned: 'emailBookingConfirmation',
  queue_started: 'emailQueueUpdates',
  queue_position_update: 'emailQueueUpdates',
  turn_approaching: 'emailTurnApproaching',
  queue_completed: 'emailQueueUpdates',
  booking_cancelled: 'emailBookingCancelled',
  admin_new_booking: 'emailNewBooking',
  admin_booking_cancelled: 'emailCancellationAlert',
  admin_daily_summary: 'emailDailySummary',
  usage_limit_reached: 'emailUsageLimitAlert',
  org_registered: 'emailOrgRegistration',
  org_approved: 'emailOrgApproval',
  system_alert: 'emailSystemAlert',
};

/**
 * Core notification dispatcher. Handles idempotency, preference checks,
 * in-app record persistence, real-time socket emission, and email delivery.
 */
export const dispatchNotification = async ({
  userId,
  organizationId = null,
  title,
  message,
  type = 'system',
  category = 'customer',
  channel = 'both',
  link = '',
  templateName = null,
  templateData = {},
  idempotencyKey = null,
  relatedQueueId = null,
  metadata = {},
  recipientEmail = null,
  subject = null,
}) => {
  try {
    // 1. Idempotency Check (Prevent duplicate notification records and duplicate emails)
    if (idempotencyKey) {
      const existing = await Notification.findOne({ idempotencyKey });
      if (existing) {
        return existing;
      }
    }

    // 2. Fetch User & Preferences
    let targetUser = null;
    let emailToSendTo = recipientEmail;

    if (userId) {
      targetUser = await User.findById(userId);
      if (targetUser && !emailToSendTo) {
        emailToSendTo = targetUser.email;
      }
    }

    // 3. Evaluate Notification Preference
    const prefKey = PREFERENCE_KEY_MAP[type];
    let isEmailEnabled = true;

    if (targetUser && prefKey && targetUser.notificationPreferences) {
      if (targetUser.notificationPreferences[prefKey] === false) {
        isEmailEnabled = false;
      }
    }

    // 4. Create In-App Notification Record in MongoDB
    const notification = new Notification({
      userId: userId || targetUser?._id,
      organizationId: organizationId || targetUser?.organizationId || null,
      title,
      message,
      type,
      category,
      channel,
      link,
      isRead: false,
      emailStatus: !isEmailEnabled || channel === 'in_app' ? 'skipped' : 'pending',
      emailAttempts: 0,
      relatedQueueId,
      idempotencyKey,
      metadata,
    });

    await notification.save();

    // 5. Real-Time In-App Notification (Socket.io)
    if (userId) {
      emitToUser(userId.toString(), 'notification:new', notification);
    }

    // 6. Send Email if channel allows and preference is enabled
    if (channel !== 'in_app' && isEmailEnabled && emailToSendTo) {
      const emailSubject = subject || title;
      let emailHtml = null;

      try {
        if (templateName) {
          const mergedData = {
            year: new Date().getFullYear(),
            ...templateData,
          };
          emailHtml = renderEmailTemplate(templateName, mergedData);
        } else {
          emailHtml = `<p>${message}</p>`;
        }

        await sendNotificationEmail({
          to: emailToSendTo,
          subject: emailSubject,
          html: emailHtml,
          text: message,
        });

        notification.emailStatus = 'sent';
        notification.sentAt = new Date();
        notification.emailAttempts = 1;
        await notification.save();
      } catch (emailError) {
        // Email failure must never break the main business operation
        console.error(`[NotificationService] Email delivery failed for ${emailToSendTo}:`, emailError.message);
        notification.emailStatus = 'failed';
        notification.emailError = emailError.message || 'Delivery failed';
        notification.emailAttempts = 1;
        await notification.save();
      }
    }

    return notification;
  } catch (err) {
    console.error('[NotificationService] Unexpected error dispatching notification:', err.message);
    return null;
  }
};

/**
 * Retry failed notifications (up to maxRetries attempts)
 */
export const retryFailedNotifications = async (maxRetries = 3) => {
  try {
    const failedNotifications = await Notification.find({
      emailStatus: 'failed',
      emailAttempts: { $lt: maxRetries },
    })
      .populate('userId', 'email name notificationPreferences')
      .limit(20);

    for (const notif of failedNotifications) {
      if (!notif.userId || !notif.userId.email) {
        notif.emailStatus = 'skipped';
        await notif.save();
        continue;
      }

      try {
        await sendNotificationEmail({
          to: notif.userId.email,
          subject: notif.title,
          html: `<p>${notif.message}</p>`,
          text: notif.message,
        });

        notif.emailStatus = 'sent';
        notif.sentAt = new Date();
        notif.emailAttempts += 1;
        notif.emailError = '';
        await notif.save();
      } catch (err) {
        notif.emailAttempts += 1;
        notif.emailError = err.message;
        await notif.save();
      }
    }
  } catch (error) {
    console.error('[NotificationService] Error running retry job:', error.message);
  }
};

/* ==========================================================================
   TRIGGER HELPERS: CUSTOMER NOTIFICATIONS
   ========================================================================== */

/**
 * Trigger: Customer successfully books a queue token.
 */
export const notifyBookingConfirmation = async (token, customer, org, service, branch) => {
  if (!token || !customer) return;

  const trackingUrl = `${CLIENT_BASE_URL}/customer/tracking?tokenId=${token._id}`;
  const orgName = org?.name || 'SmartQ Partner';
  const serviceName = service?.name || 'General Service';
  const branchName = branch?.name || 'Main Branch';

  // 1. Customer Email & In-App Notification
  await dispatchNotification({
    userId: customer._id,
    organizationId: token.organizationId,
    title: `Booking Confirmed: Token ${token.tokenNumber}`,
    message: `Your booking at ${orgName} for ${serviceName} is confirmed. Your token is ${token.tokenNumber} (Queue #${token.queuePosition}).`,
    type: 'booking_confirmed',
    category: 'customer',
    channel: 'both',
    link: `/customer/tracking?tokenId=${token._id}`,
    templateName: 'bookingConfirmation',
    templateData: {
      customerName: customer.name || token.customerName,
      organizationName: orgName,
      serviceName,
      tokenNumber: token.tokenNumber,
      queuePosition: token.queuePosition || 1,
      bookingDate: token.bookingDate || new Date().toISOString().split('T')[0],
      estimatedWaitMinutes: token.estimatedWaitMinutes || 15,
      trackingUrl,
    },
    idempotencyKey: `booking_confirm_${token._id}`,
    relatedQueueId: token._id,
    recipientEmail: customer.email || token.customerEmail,
    subject: `Booking Confirmed – Token ${token.tokenNumber} | ${orgName}`,
  });

  // 2. Organization Admin Alert
  if (org && org.adminId) {
    await notifyAdminNewBooking(token, org, customer, service);
  }
};

/**
 * Trigger: Token assigned or confirmed
 */
export const notifyTokenAssigned = async (token, customer, org, service, branch) => {
  if (!token || !customer) return;

  const trackingUrl = `${CLIENT_BASE_URL}/customer/tracking?tokenId=${token._id}`;
  const orgName = org?.name || 'SmartQ Partner';

  await dispatchNotification({
    userId: customer._id,
    organizationId: token.organizationId,
    title: `Token Assigned: ${token.tokenNumber}`,
    message: `Your token ${token.tokenNumber} has been assigned for ${service?.name || 'Service'}.`,
    type: 'token_assigned',
    category: 'customer',
    channel: 'both',
    link: `/customer/tracking?tokenId=${token._id}`,
    templateName: 'tokenAssigned',
    templateData: {
      customerName: customer.name || token.customerName,
      organizationName: orgName,
      serviceName: service?.name || 'Service',
      branchName: branch?.name || 'Main Branch',
      tokenNumber: token.tokenNumber,
      queuePosition: token.queuePosition || 1,
      estimatedDuration: token.estimatedDurationMinutes || 15,
      trackingUrl,
    },
    idempotencyKey: `token_assigned_${token._id}`,
    relatedQueueId: token._id,
    recipientEmail: customer.email || token.customerEmail,
    subject: `Token ${token.tokenNumber} Assigned – ${service?.name || 'SmartQ'}`,
  });
};

/**
 * Trigger: Customer turn is approaching (1-2 people ahead)
 */
export const notifyTurnApproaching = async (token, customer, org, peopleAhead = 2, estWait = 10) => {
  if (!token || !customer) return;

  const trackingUrl = `${CLIENT_BASE_URL}/customer/tracking?tokenId=${token._id}`;
  const orgName = org?.name || 'SmartQ Partner';

  await dispatchNotification({
    userId: customer._id,
    organizationId: token.organizationId,
    title: `Your Turn is Approaching! Token ${token.tokenNumber}`,
    message: `There are only ${peopleAhead} customer(s) ahead of you for token ${token.tokenNumber}. Please be near the counter.`,
    type: 'turn_approaching',
    category: 'customer',
    channel: 'both',
    link: `/customer/tracking?tokenId=${token._id}`,
    templateName: 'turnApproaching',
    templateData: {
      customerName: customer.name || token.customerName,
      organizationName: orgName,
      tokenNumber: token.tokenNumber,
      peopleAhead,
      estimatedWaitMinutes: estWait,
      trackingUrl,
    },
    idempotencyKey: `turn_approaching_${token._id}`,
    relatedQueueId: token._id,
    recipientEmail: customer.email || token.customerEmail,
    subject: `Your Turn is Approaching! Token ${token.tokenNumber} | ${orgName}`,
  });
};

/**
 * Trigger: Customer token is being called (Your Turn)
 */
export const notifyYourTurn = async (token, customer, org, counter, staff) => {
  if (!token || !customer) return;

  const trackingUrl = `${CLIENT_BASE_URL}/customer/tracking?tokenId=${token._id}`;
  const orgName = org?.name || 'SmartQ Partner';
  const counterNumber = counter?.counterNumber || '1';
  const counterName = counter?.name || 'Main Counter';
  const staffName = staff?.name || 'Duty Representative';
  const branchName = counter?.branchId?.name || 'Branch';

  await dispatchNotification({
    userId: customer._id,
    organizationId: token.organizationId,
    title: `📢 It's Your Turn! Token ${token.tokenNumber}`,
    message: `Token ${token.tokenNumber} is now being called to Counter ${counterNumber} (${counterName}).`,
    type: 'your_turn',
    category: 'customer',
    channel: 'both',
    link: `/customer/tracking?tokenId=${token._id}`,
    templateName: 'yourTurn',
    templateData: {
      customerName: customer.name || token.customerName,
      organizationName: orgName,
      tokenNumber: token.tokenNumber,
      counterNumber,
      counterName,
      staffName,
      branchName,
      trackingUrl,
    },
    idempotencyKey: `your_turn_${token._id}_call_${token.callCount || 1}`,
    relatedQueueId: token._id,
    recipientEmail: customer.email || token.customerEmail,
    subject: `📢 YOUR TURN NOW! Token ${token.tokenNumber} – Counter ${counterNumber}`,
  });
};

/**
 * Trigger: Queue service session completed
 */
export const notifyQueueCompleted = async (token, customer, org) => {
  if (!token || !customer) return;

  const orgName = org?.name || 'SmartQ Partner';

  await dispatchNotification({
    userId: customer._id,
    organizationId: token.organizationId,
    title: `Service Completed: Token ${token.tokenNumber}`,
    message: `Your service session for token ${token.tokenNumber} at ${orgName} has been completed. Thank you!`,
    type: 'queue_completed',
    category: 'customer',
    channel: 'both',
    link: `/customer/history`,
    templateName: 'queueCompleted',
    templateData: {
      customerName: customer.name || token.customerName,
      organizationName: orgName,
      tokenNumber: token.tokenNumber,
      serviceName: token.serviceId?.name || 'General Service',
      completedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      actualDurationMinutes: token.actualDurationMinutes || 10,
    },
    idempotencyKey: `queue_completed_${token._id}`,
    relatedQueueId: token._id,
    recipientEmail: customer.email || token.customerEmail,
    subject: `Service Completed – Thank You! | Token ${token.tokenNumber}`,
  });
};

/**
 * Trigger: Booking cancelled
 */
export const notifyBookingCancelled = async (token, customer, org, cancelledBy = 'User', reason = '') => {
  if (!token) return;

  const orgName = org?.name || 'SmartQ Partner';
  const exploreUrl = `${CLIENT_BASE_URL}/explore`;

  // Notify customer if exists
  if (customer && customer._id) {
    await dispatchNotification({
      userId: customer._id,
      organizationId: token.organizationId,
      title: `Booking Cancelled: Token ${token.tokenNumber}`,
      message: `Your booking for token ${token.tokenNumber} has been cancelled (${reason || 'Cancelled'}).`,
      type: 'booking_cancelled',
      category: 'customer',
      channel: 'both',
      link: `/customer/history`,
      templateName: 'bookingCancelled',
      templateData: {
        customerName: customer.name || token.customerName,
        organizationName: orgName,
        tokenNumber: token.tokenNumber,
        serviceName: token.serviceId?.name || 'General Service',
        cancellationReason: reason || 'Cancelled by user or facility',
        cancelledBy,
        exploreUrl,
      },
      idempotencyKey: `booking_cancelled_cust_${token._id}`,
      relatedQueueId: token._id,
      recipientEmail: customer.email || token.customerEmail,
      subject: `Booking Cancelled – Token ${token.tokenNumber} | ${orgName}`,
    });
  }

  // Notify Organization Admin
  if (org && org.adminId) {
    await notifyAdminBookingCancelled(token, org, customer, reason);
  }
};

/* ==========================================================================
   TRIGGER HELPERS: ORGANIZATION ADMIN NOTIFICATIONS
   ========================================================================== */

/**
 * Trigger: New customer booking alert for Organization Admin
 */
export const notifyAdminNewBooking = async (token, org, customer, service) => {
  if (!org || !org.adminId) return;

  const admin = await User.findById(org.adminId);
  if (!admin) return;

  const dashboardUrl = `${CLIENT_BASE_URL}/org-admin/dashboard`;

  await dispatchNotification({
    userId: admin._id,
    organizationId: org._id,
    title: `New Booking: Token ${token.tokenNumber}`,
    message: `Customer ${token.customerName} booked token ${token.tokenNumber} for ${service?.name || 'Service'}.`,
    type: 'admin_new_booking',
    category: 'organization',
    channel: 'both',
    link: `/org-admin/dashboard`,
    templateName: 'newBookingAdmin',
    templateData: {
      organizationName: org.name,
      tokenNumber: token.tokenNumber,
      customerName: token.customerName,
      serviceName: service?.name || 'Service',
      bookingDate: token.bookingDate || new Date().toISOString().split('T')[0],
      queuePosition: token.queuePosition || 1,
      dashboardUrl,
    },
    idempotencyKey: `admin_new_booking_${token._id}`,
    relatedQueueId: token._id,
    recipientEmail: admin.email,
    subject: `[Admin Alert] New Customer Booking – Token ${token.tokenNumber}`,
  });
};

/**
 * Trigger: Booking cancelled alert for Organization Admin
 */
export const notifyAdminBookingCancelled = async (token, org, customer, reason) => {
  if (!org || !org.adminId) return;

  const admin = await User.findById(org.adminId);
  if (!admin) return;

  await dispatchNotification({
    userId: admin._id,
    organizationId: org._id,
    title: `Booking Cancelled: Token ${token.tokenNumber}`,
    message: `Token ${token.tokenNumber} for ${token.customerName} was cancelled. Reason: ${reason || 'User cancelled'}.`,
    type: 'admin_booking_cancelled',
    category: 'organization',
    channel: 'both',
    link: `/org-admin/dashboard`,
    idempotencyKey: `admin_booking_cancelled_${token._id}`,
    relatedQueueId: token._id,
    recipientEmail: admin.email,
    subject: `[Admin Alert] Booking Cancelled – Token ${token.tokenNumber}`,
  });
};

/**
 * Trigger: Usage Limit Reached (100%) or warning (90%) for Organization Admin
 */
export const notifyUsageLimitReached = async (org, adminUser, sub, percentage = 100) => {
  if (!org || !adminUser) return;

  const subscriptionUrl = `${CLIENT_BASE_URL}/org-admin/subscription`;
  const is100 = percentage >= 100;

  await dispatchNotification({
    userId: adminUser._id,
    organizationId: org._id,
    title: is100
      ? '⚠️ Token Quota Exhausted (100% Consumed)'
      : `⚠️ Token Usage Warning (${percentage}% Consumed)`,
    message: is100
      ? `Your organization "${org.name}" has used all available registration tokens. New registrations are now paused.`
      : `Your organization "${org.name}" has consumed ${percentage}% of monthly token quota.`,
    type: 'usage_limit_reached',
    category: 'organization',
    channel: 'both',
    link: '/org-admin/subscription',
    templateName: 'usageLimitReached',
    templateData: {
      adminName: adminUser.name,
      organizationName: org.name,
      usagePercentage: percentage,
      planName: sub.planName || 'SmartQ Subscription',
      tokensUsed: sub.subscriptionTokensUsed || 0,
      monthlyAllowance: sub.monthlyTokenAllowance || 500,
      tokensRemaining: sub.totalAvailableTokens || 0,
      registrationStatus: is100 ? 'PAUSED' : 'ACTIVE',
      subscriptionUrl,
    },
    idempotencyKey: `usage_limit_${org._id}_p${percentage}_${sub.lastBillingCycleStart?.toISOString().split('T')[0] || 'cycle'}`,
    recipientEmail: adminUser.email,
    subject: `⚠️ Usage Limit Alert – ${org.name} (${percentage}% Consumed)`,
  });

  // Also notify Super Admins if 100% limit reached
  if (is100) {
    const superAdmins = await User.find({ role: ROLES.SUPER_ADMIN });
    for (const sa of superAdmins) {
      await dispatchNotification({
        userId: sa._id,
        organizationId: org._id,
        title: `Org Quota Reached: ${org.name}`,
        message: `Organization "${org.name}" has consumed 100% of its token quota. Registrations are paused.`,
        type: 'system_alert',
        category: 'super_admin',
        channel: 'both',
        link: `/super-admin/organizations`,
        idempotencyKey: `sa_org_limit_${org._id}_${Date.now()}`,
        recipientEmail: sa.email,
        subject: `[Super Admin] Organization Reached Token Limit – ${org.name}`,
      });
    }
  }
};

/**
 * Trigger: Organization status update (Approved, Suspended, Rejected)
 */
export const notifyOrgApproval = async (org, adminUser, status, reason = '') => {
  if (!org || !adminUser) return;

  const dashboardUrl = `${CLIENT_BASE_URL}/org-admin/dashboard`;
  const isApproved = status === 'approved';
  const statusText = isApproved ? 'Approved' : status === 'suspended' ? 'Suspended' : 'Rejected';

  await dispatchNotification({
    userId: adminUser._id,
    organizationId: org._id,
    title: `Organization Account ${statusText}`,
    message: isApproved
      ? `Congratulations! Your organization "${org.name}" has been approved.`
      : `Your organization "${org.name}" has been ${statusText.toLowerCase()}. Reason: ${reason || 'Administrative review'}.`,
    type: 'org_approved',
    category: 'organization',
    channel: 'both',
    link: '/org-admin/dashboard',
    templateName: 'organizationApproval',
    templateData: {
      adminName: adminUser.name,
      organizationName: org.name,
      statusText,
      reasonNote: reason || (isApproved ? 'All documentation verified. Full platform access granted.' : 'Please contact platform support.'),
      dashboardUrl,
    },
    idempotencyKey: `org_approval_${org._id}_${status}`,
    recipientEmail: adminUser.email,
    subject: `Organization Account ${statusText} – ${org.name}`,
  });
};

/* ==========================================================================
   TRIGGER HELPERS: SUPER ADMIN NOTIFICATIONS
   ========================================================================== */

/**
 * Trigger: New organization registered
 */
export const notifySuperAdminOrgRegistration = async (org, adminUser) => {
  if (!org) return;

  const approvalUrl = `${CLIENT_BASE_URL}/super-admin/approvals`;
  const superAdmins = await User.find({ role: ROLES.SUPER_ADMIN });

  for (const sa of superAdmins) {
    await dispatchNotification({
      userId: sa._id,
      organizationId: org._id,
      title: `New Organization Registered: ${org.name}`,
      message: `Organization "${org.name}" (${org.category || 'General'}) was registered by ${adminUser?.name || 'Administrator'}.`,
      type: 'org_registered',
      category: 'super_admin',
      channel: 'both',
      link: '/super-admin/approvals',
      templateName: 'organizationRegistration',
      templateData: {
        organizationName: org.name,
        category: org.category || 'General Services',
        adminName: adminUser?.name || 'Administrator',
        adminEmail: adminUser?.email || org.email,
        city: org.city || 'Not specified',
        approvalUrl,
      },
      idempotencyKey: `superadmin_org_reg_${org._id}_${sa._id}`,
      recipientEmail: sa.email,
      subject: `[Super Admin] New Organization Registered – ${org.name}`,
    });
  }
};

export default {
  dispatchNotification,
  retryFailedNotifications,
  notifyBookingConfirmation,
  notifyTokenAssigned,
  notifyTurnApproaching,
  notifyYourTurn,
  notifyQueueCompleted,
  notifyBookingCancelled,
  notifyAdminNewBooking,
  notifyAdminBookingCancelled,
  notifyUsageLimitReached,
  notifyOrgApproval,
  notifySuperAdminOrgRegistration,
};
