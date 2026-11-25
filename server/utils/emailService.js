import nodemailer from 'nodemailer';

let transporter = null;

export const getTransporter = () => {
  const host = process.env.SMTP_HOST || 'smtp.gmail.com';
  const port = Number(process.env.SMTP_PORT) || 587;
  const secure = process.env.SMTP_SECURE === 'true';
  const user = process.env.SMTP_USER || process.env.EMAIL_USER;
  const pass = process.env.SMTP_PASS || process.env.EMAIL_PASS;

  if (!user || !pass) {
    throw new Error(
      'Email SMTP is not configured. Please set SMTP_USER/SMTP_PASS (or EMAIL_USER/EMAIL_PASS) in your server environment.'
    );
  }

  if (!transporter) {
    transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: {
        user,
        pass,
      },
      pool: true, // Use pooled connections for high performance
      maxConnections: 3,
      maxMessages: 100,
      rateDelta: 1000,
      rateLimit: 5, // At most 5 emails per second to respect Gmail rate limits
    });
  }

  return transporter;
};

/**
 * Verify SMTP connection safely without throwing unhandled exceptions
 */
export const verifySmtpConnection = async () => {
  try {
    const client = getTransporter();
    await client.verify();
    return { success: true };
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
  const mailClient = getTransporter();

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

  const emailUser = process.env.SMTP_USER || process.env.EMAIL_USER;
  const fromAddress = process.env.MAIL_FROM || `"SmartQ Platform" <${emailUser}>`;

  const mailOptions = {
    from: fromAddress,
    to: email,
    subject,
    text: `Your SmartQ verification code is: ${otp}. It expires in 5 minutes. Do not share this code with anyone.`,
    html: buildOtpEmailHtml(otp, title, desc),
  };

  await mailClient.sendMail(mailOptions);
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
    throw new Error(`Invalid recipient email address: "${to}"`);
  }

  const mailClient = getTransporter();
  const emailUser = process.env.SMTP_USER || process.env.EMAIL_USER;
  const fromAddress = process.env.MAIL_FROM || `"SmartQ Platform" <${emailUser}>`;

  const mailOptions = {
    from: fromAddress,
    to,
    subject,
    text: text || subject,
    html,
  };

  return await mailClient.sendMail(mailOptions);
};

export default {
  getTransporter,
  verifySmtpConnection,
  sendOtpEmail,
  sendNotificationEmail,
};
