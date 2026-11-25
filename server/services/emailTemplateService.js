import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const TEMPLATES_DIR = path.resolve(__dirname, '../templates/emails');

/**
 * Base email layout wrapper providing SmartQ branding, mobile responsiveness,
 * typography, and consistent header/footer across all email notifications.
 */
export const wrapInBaseLayout = ({ title, preheader = '', contentHtml, actionButton = null }) => {
  const currentYear = new Date().getFullYear();
  const buttonHtml = actionButton
    ? `
      <div style="text-align: center; margin: 30px 0 20px 0;">
        <a href="${actionButton.url}" style="display: inline-block; background: #8B5CF6; color: #FFFFFF; font-family: 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 15px; font-weight: 600; text-decoration: none; padding: 12px 28px; border-radius: 8px; box-shadow: 0 4px 12px rgba(139, 92, 246, 0.4);">
          ${actionButton.text}
        </a>
      </div>
    `
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <title>${title}</title>
  <!--[if mso]>
  <noscript>
    <xml>
      <o:OfficeDocumentSettings>
        <o:PixelsPerInch>96</o:PixelsPerInch>
      </o:OfficeDocumentSettings>
    </xml>
  </noscript>
  <![endif]-->
  <style>
    body, table, td, a { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
    table, td { mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
    img { -ms-interpolation-mode: bicubic; border: 0; outline: none; text-decoration: none; }
    body {
      margin: 0;
      padding: 0;
      width: 100% !important;
      background-color: #0F172A;
      font-family: 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      color: #F8FAFC;
    }
    .wrapper {
      max-width: 580px;
      margin: 24px auto;
      background: #1E293B;
      border-radius: 16px;
      overflow: hidden;
      border: 1px solid #334155;
      box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.5);
    }
    .header {
      background: linear-gradient(135deg, #7C3AED 0%, #4C1D95 100%);
      padding: 28px 24px;
      text-align: center;
    }
    .brand {
      font-size: 28px;
      font-weight: 800;
      color: #FFFFFF;
      letter-spacing: -0.5px;
      margin: 0;
    }
    .brand span {
      color: #C4B5FD;
    }
    .subtitle {
      margin: 6px 0 0 0;
      color: #EDE9FE;
      font-size: 13px;
      font-weight: 500;
      letter-spacing: 0.3px;
    }
    .body-content {
      padding: 32px 28px;
    }
    .heading {
      font-size: 20px;
      font-weight: 700;
      color: #FFFFFF;
      margin: 0 0 12px 0;
      line-height: 1.3;
    }
    .text {
      font-size: 14px;
      color: #CBD5E1;
      line-height: 1.6;
      margin: 0 0 20px 0;
    }
    .details-table {
      width: 100%;
      border-collapse: collapse;
      margin: 20px 0;
      background: #0F172A;
      border-radius: 10px;
      overflow: hidden;
      border: 1px solid #334155;
    }
    .details-table td {
      padding: 12px 16px;
      font-size: 13px;
      border-bottom: 1px solid #1E293B;
    }
    .details-table tr:last-child td {
      border-bottom: none;
    }
    .details-label {
      color: #94A3B8;
      font-weight: 500;
      width: 40%;
    }
    .details-val {
      color: #FFFFFF;
      font-weight: 600;
      text-align: right;
    }
    .badge {
      display: inline-block;
      padding: 4px 10px;
      border-radius: 9999px;
      font-size: 12px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .badge-purple { background: rgba(139, 92, 246, 0.2); color: #A78BFA; border: 1px solid rgba(139, 92, 246, 0.4); }
    .badge-green { background: rgba(52, 211, 153, 0.2); color: #34D399; border: 1px solid rgba(52, 211, 153, 0.4); }
    .badge-amber { background: rgba(251, 191, 36, 0.2); color: #FBBF24; border: 1px solid rgba(251, 191, 36, 0.4); }
    .badge-red { background: rgba(248, 113, 113, 0.2); color: #F87171; border: 1px solid rgba(248, 113, 113, 0.4); }
    .highlight-card {
      background: #0F172A;
      border: 2px dashed #8B5CF6;
      border-radius: 12px;
      padding: 20px;
      text-align: center;
      margin: 24px 0;
    }
    .token-display {
      font-family: 'Courier New', Courier, monospace;
      font-size: 32px;
      font-weight: 800;
      color: #A78BFA;
      letter-spacing: 2px;
      margin: 4px 0;
    }
    .notice {
      background: rgba(139, 92, 246, 0.1);
      border-left: 4px solid #8B5CF6;
      padding: 12px 16px;
      margin: 20px 0;
      border-radius: 0 8px 8px 0;
      font-size: 12px;
      color: #C4B5FD;
      line-height: 1.5;
    }
    .footer {
      background: #0F172A;
      padding: 24px;
      text-align: center;
      border-top: 1px solid #334155;
    }
    .footer p {
      font-size: 12px;
      color: #64748B;
      margin: 4px 0;
      line-height: 1.5;
    }
    .footer a {
      color: #94A3B8;
      text-decoration: underline;
    }
  </style>
</head>
<body>
  ${preheader ? `<span style="display:none; font-size:0px; line-height:0px; max-height:0px; max-width:0px; opacity:0; overflow:hidden; mso-hide:all;">${preheader}</span>` : ''}
  <div class="wrapper">
    <div class="header">
      <h1 class="brand">Smart<span>Q</span></h1>
      <p class="subtitle">Smart Digital Queue & Token Management</p>
    </div>
    <div class="body-content">
      ${contentHtml}
      ${buttonHtml}
    </div>
    <div class="footer">
      <p>&copy; ${currentYear} SmartQ Platform. All rights reserved.</p>
      <p>Automated transactional notification. Please do not reply directly to this email.</p>
    </div>
  </div>
</body>
</html>`;
};

/**
 * Loads an HTML template file from server/templates/emails and substitutes variables.
 */
export const renderEmailTemplate = (templateName, data = {}) => {
  const filePath = path.join(TEMPLATES_DIR, `${templateName}.html`);

  if (!fs.existsSync(filePath)) {
    throw new Error(`Email template "${templateName}" not found at ${filePath}`);
  }

  let html = fs.readFileSync(filePath, 'utf-8');

  // Replace all {{key}} occurrences
  for (const [key, value] of Object.entries(data)) {
    const regex = new RegExp(`{{\\s*${key}\\s*}}`, 'g');
    html = html.replace(regex, value !== undefined && value !== null ? String(value) : '');
  }

  return html;
};

export default {
  wrapInBaseLayout,
  renderEmailTemplate,
};
