import nodemailer from 'nodemailer';

let transporter = null;
let transporterKey = '';

const SMTP_ERROR_CODES = new Set([
  'EAUTH',
  'ECONNECTION',
  'ECONNREFUSED',
  'ECONNRESET',
  'EDNS',
  'EENVELOPE',
  'EMESSAGE',
  'ENETUNREACH',
  'ENOTFOUND',
  'ESOCKET',
  'ETIMEDOUT',
  'ETLS',
]);

const stripQuotes = (val) => String(val || '').trim().replace(/^["']|["']$/g, '');

const getSmtpConfig = () => {
  const host = (process.env.SMTP_HOST || 'smtp.gmail.com').trim();
  const port = Number(process.env.SMTP_PORT) || 587;
  const secure =
    process.env.SMTP_SECURE !== undefined && process.env.SMTP_SECURE !== ''
      ? String(process.env.SMTP_SECURE).trim().toLowerCase() === 'true'
      : port === 465;
  const user = (process.env.SMTP_USER || process.env.EMAIL_USER || '').trim();
  const pass = stripQuotes(process.env.SMTP_PASS || process.env.EMAIL_PASS || '');

  return { host, port, secure, user, pass };
};

const createSmtpTransporter = ({ host, port, secure, user, pass }) => {
  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: {
      user,
      pass,
    },
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 12000,
    dnsTimeout: 5000,
  });
};

export const isEmailDeliveryError = (error) => {
  if (!error) return false;
  if (error.isEmailError) return true;
  if (error.code && SMTP_ERROR_CODES.has(String(error.code).toUpperCase())) return true;
  const msg = String(error.message || '').toLowerCase();
  return (
    msg.includes('smtp') ||
    msg.includes('email') ||
    msg.includes('connection timeout') ||
    msg.includes('greeting never received') ||
    msg.includes('invalid login') ||
    msg.includes('username and password not accepted') ||
    msg.includes('etimedout') ||
    msg.includes('econnrefused') ||
    msg.includes('eauth')
  );
};

const buildEmailDeliveryError = (rawErr, contextMsg = '') => {
  const code = rawErr?.code ? String(rawErr.code).toUpperCase() : '';
  const rawMessage = rawErr?.message || 'Email delivery failed';
  let friendlyMessage =
    contextMsg ||
    'Unable to send verification email right now. Please check the server email configuration.';

  if (
    code === 'ETIMEDOUT' ||
    code === 'ECONNREFUSED' ||
    code === 'ENETUNREACH' ||
    /connection timeout|greeting never received|etimedout|econnrefused/i.test(rawMessage)
  ) {
    friendlyMessage =
      'Verification email timed out connecting to the SMTP server. On Render free tier, outbound SMTP ports (25/465/587) may be blocked; configure an HTTPS email provider (BREVO_API_KEY or RESEND_API_KEY) or verify SMTP connectivity.';
  } else if (code === 'EAUTH' || /invalid login|username and password not accepted|535/i.test(rawMessage)) {
    friendlyMessage =
      'Email server authentication failed. Please verify SMTP_USER and SMTP_PASS (Gmail App Password) in server environment variables.';
  }

  const err = new Error(friendlyMessage);
  err.statusCode = 503;
  err.isEmailError = true;
  err.cause = rawErr;
  err.originalCode = code || undefined;
  return err;
};

export const getEmailTransportMode = () => {
  if ((process.env.BREVO_API_KEY || '').trim()) return 'Brevo HTTPS API';
  if ((process.env.RESEND_API_KEY || '').trim()) return 'Resend HTTPS API';
  const { host, port, user, pass } = getSmtpConfig();
  if (user && pass) return `SMTP (${host}:${port})`;
  return 'Not configured';
};

export const getTransporter = () => {
  const cfg = getSmtpConfig();

  if (!cfg.user || !cfg.pass) {
    const err = new Error(
      'Email SMTP is not configured. Please set SMTP_USER/SMTP_PASS (or BREVO_API_KEY / RESEND_API_KEY) in your server environment.'
    );
    err.statusCode = 503;
    err.isEmailError = true;
    throw err;
  }

  const key = `${cfg.host}:${cfg.port}:${cfg.secure}:${cfg.user}`;
  if (!transporter || transporterKey !== key) {
    transporter = createSmtpTransporter(cfg);
    transporterKey = key;
  }

  return transporter;
};

const parseSender = (rawFrom, fallbackEmail) => {
  const cleaned = String(rawFrom || '').trim();
  const match = cleaned.match(/^"?([^"<]+)"?\s*<([^>]+)>$/);
  if (match) {
    return { name: match[1].trim(), email: match[2].trim() };
  }
  if (cleaned.includes('@')) {
    return { name: 'SmartQ Platform', email: cleaned.replace(/[<>"]/g, '').trim() };
  }
  return { name: 'SmartQ Platform', email: fallbackEmail };
};

const sendViaBrevoApi = async ({ to, subject, html, text, fromAddress, fallbackEmail }) => {
  const apiKey = (process.env.BREVO_API_KEY || '').trim();
  const sender = parseSender(process.env.EMAIL_FROM || fromAddress, fallbackEmail);

  const response = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      'api-key': apiKey,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      sender: { name: sender.name, email: sender.email },
      to: [{ email: to }],
      subject,
      htmlContent: html,
      textContent: text || subject,
    }),
    signal: AbortSignal.timeout(10000),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    const apiErr = new Error(`Brevo API error (${response.status}): ${errText || response.statusText}`);
    apiErr.statusCode = 503;
    apiErr.isEmailError = true;
    throw apiErr;
  }

  return await response.json().catch(() => ({ ok: true }));
};

const sendViaResendApi = async ({ to, subject, html, text, fromAddress, fallbackEmail }) => {
  const apiKey = (process.env.RESEND_API_KEY || '').trim();
  const from = (process.env.RESEND_FROM || process.env.EMAIL_FROM || fromAddress || fallbackEmail).trim();

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject,
      html,
      text: text || subject,
    }),
    signal: AbortSignal.timeout(10000),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    const apiErr = new Error(`Resend API error (${response.status}): ${errText || response.statusText}`);
    apiErr.statusCode = 503;
    apiErr.isEmailError = true;
    throw apiErr;
  }

  return await response.json().catch(() => ({ ok: true }));
};

const sendMailResilient = async (mailOptions) => {
  const brevoKey = (process.env.BREVO_API_KEY || '').trim();
  const resendKey = (process.env.RESEND_API_KEY || '').trim();
  const { host, port, user, pass } = getSmtpConfig();

  if (brevoKey) {
    return await sendViaBrevoApi({
      ...mailOptions,
      fromAddress: mailOptions.from,
      fallbackEmail: user || 'no-reply@smartq.com',
    });
  }

  if (resendKey) {
    return await sendViaResendApi({
      ...mailOptions,
      fromAddress: mailOptions.from,
      fallbackEmail: user || 'onboarding@resend.dev',
    });
  }

  const mailClient = getTransporter();
  try {
    return await mailClient.sendMail(mailOptions);
  } catch (primaryErr) {
    transporter = null;
    transporterKey = '';

    const isConnErr =
      SMTP_ERROR_CODES.has(String(primaryErr?.code || '').toUpperCase()) ||
      /timeout|greeting|econnrefused|esocket/i.test(primaryErr?.message || '');

    // Fallback from STARTTLS (587) to SMTPS (465) once if initial port timed out/refused
    if (isConnErr && port !== 465 && user && pass) {
      try {
        const sslTransporter = createSmtpTransporter({
          host,
          port: 465,
          secure: true,
          user,
          pass,
        });
        return await sslTransporter.sendMail(mailOptions);
      } catch (fallbackErr) {
        console.error(
          `[EmailService] SMTP delivery failed on ${host}:${port} and fallback 465:`,
          fallbackErr.code || '',
          fallbackErr.message
        );
        throw buildEmailDeliveryError(fallbackErr);
      }
    }

    console.error(
      `[EmailService] SMTP delivery failed on ${host}:${port}:`,
      primaryErr.code || '',
      primaryErr.message
    );
    throw buildEmailDeliveryError(primaryErr);
  }
};

/**
 * Verify SMTP connection safely without throwing unhandled exceptions
 */
export const verifySmtpConnection = async () => {
  try {
    if ((process.env.BREVO_API_KEY || '').trim() || (process.env.RESEND_API_KEY || '').trim()) {
      return { success: true, mode: getEmailTransportMode() };
    }
    const client = getTransporter();
    await client.verify();
    return { success: true, mode: getEmailTransportMode() };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

/**
 * Generates branded HTML template for SmartQ Email OTPs (Preserved exactly)
 */
const buildOtpEmailHtml = (otp, purposeTitle, purposeDescription) => {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>SmartQ Security Verification</title>
  <style>
    body {
      margin: 0;
      padding: 0;
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      background-color: #0f172a;
      color: #f8fafc;
    }
    .wrapper {
      max-width: 540px;
      margin: 30px auto;
      background: #1e293b;
      border-radius: 16px;
      overflow: hidden;
      border: 1px solid #334155;
      box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.5);
    }
    .header {
      background: linear-gradient(135deg, #4f46e5 0%, #3730a3 100%);
      padding: 32px 24px;
      text-align: center;
    }
    .brand {
      font-size: 28px;
      font-weight: 800;
      color: #ffffff;
      letter-spacing: -0.5px;
      margin: 0;
    }
    .brand span {
      color: #a5b4fc;
    }
    .content {
      padding: 32px 24px;
      text-align: center;
    }
    .title {
      font-size: 20px;
      font-weight: 700;
      color: #ffffff;
      margin: 0 0 8px 0;
    }
    .desc {
      font-size: 14px;
      color: #94a3b8;
      line-height: 1.5;
      margin: 0 0 24px 0;
    }
    .otp-box {
      background: #0f172a;
      border: 2px dashed #6366f1;
      border-radius: 12px;
      padding: 18px 24px;
      margin: 20px auto;
      display: inline-block;
    }
    .otp-code {
      font-family: 'Courier New', Courier, monospace;
      font-size: 34px;
      font-weight: 800;
      letter-spacing: 10px;
      color: #818cf8;
      margin: 0;
    }
    .expiry {
      font-size: 13px;
      color: #f59e0b;
      margin-top: 16px;
      font-weight: 600;
    }
    .warning {
      background: rgba(239, 68, 68, 0.1);
      border-left: 4px solid #ef4444;
      padding: 12px 16px;
      margin: 24px 0 0 0;
      text-align: left;
      border-radius: 0 8px 8px 0;
    }
    .warning p {
      font-size: 12px;
      color: #fca5a5;
      margin: 0;
      line-height: 1.4;
    }
    .footer {
      background: #0f172a;
      padding: 20px;
      text-align: center;
      border-top: 1px solid #334155;
    }
    .footer p {
      font-size: 12px;
      color: #64748b;
      margin: 0;
    }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="header">
      <h1 class="brand">Smart<span>Q</span></h1>
      <p style="margin: 6px 0 0 0; color: #e0e7ff; font-size: 13px; font-weight: 500;">Digital Queue Management Platform</p>
    </div>
    <div class="content">
      <h2 class="title">${purposeTitle}</h2>
      <p class="desc">${purposeDescription}</p>
      
      <div class="otp-box">
        <div class="otp-code">${otp}</div>
      </div>
      
      <div class="expiry">⏱ Valid for 5 minutes only</div>
      
      <div class="warning">
        <p><strong>Security Notice:</strong> Never share this OTP with anyone. SmartQ administrators and staff will never ask for your verification code.</p>
      </div>
    </div>
    <div class="footer">
      <p>&copy; ${new Date().getFullYear()} SmartQ Platform. Automated message — please do not reply.</p>
    </div>
  </div>
</body>
</html>
  `;
};

/**
 * Sends a real OTP email via Gmail SMTP (Preserved exactly as before)
 * @param {string} email Target recipient
 * @param {string} otp 6-digit OTP code (NOT logged)
 * @param {string} purpose 'registration' | 'login' | 'password_reset'
 */
export const sendOtpEmail = async (email, otp, purpose = 'registration') => {
  let subject = 'SmartQ Verification Code';
  let title = 'Verify Your Email Address';
  let desc = 'Use the verification code below to complete your registration on SmartQ.';

  if (purpose === 'login') {
    subject = 'SmartQ Two-Factor Login Code';
    title = 'Confirm Your Sign In';
    desc = 'A sign-in attempt was detected for your SmartQ account. Enter the verification code to continue.';
  } else if (purpose === 'password_reset') {
    subject = 'SmartQ Password Reset Code';
    title = 'Password Reset Request';
    desc = 'We received a request to reset your password. Use the verification code below to set a new password.';
  }

  const emailUser = (process.env.SMTP_USER || process.env.EMAIL_USER || '').trim();
  const fromAddress = process.env.MAIL_FROM || `"SmartQ Platform" <${emailUser || 'no-reply@smartq.com'}>`;

  const mailOptions = {
    from: fromAddress,
    to: email,
    subject,
    text: `Your SmartQ verification code is: ${otp}. It expires in 5 minutes. Do not share this code with anyone.`,
    html: buildOtpEmailHtml(otp, title, desc),
  };

  await sendMailResilient(mailOptions);
};

/**
 * Universal email notification sender for all system, customer, and admin notifications
 * @param {Object} options
 * @param {string} options.to Recipient email address
 * @param {string} options.subject Email subject line
 * @param {string} options.html Formatted HTML body
 * @param {string} [options.text] Plaintext fallback
 */
export const sendNotificationEmail = async ({ to, subject, html, text }) => {
  if (!to || !to.includes('@')) {
    const err = new Error(`Invalid recipient email address: "${to}"`);
    err.statusCode = 400;
    err.isEmailError = true;
    throw err;
  }

  const emailUser = (process.env.SMTP_USER || process.env.EMAIL_USER || '').trim();
  const fromAddress = process.env.MAIL_FROM || `"SmartQ Platform" <${emailUser || 'no-reply@smartq.com'}>`;

  const mailOptions = {
    from: fromAddress,
    to,
    subject,
    text: text || subject,
    html,
  };

  return await sendMailResilient(mailOptions);
};

export default {
  getTransporter,
  getEmailTransportMode,
  isEmailDeliveryError,
  verifySmtpConnection,
  sendOtpEmail,
  sendNotificationEmail,
};
