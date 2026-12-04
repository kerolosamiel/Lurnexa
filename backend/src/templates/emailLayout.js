function escapeHtml(value = '') {
  return String(value)
    .replace(/&/g, '&')
    .replace(/</g, '<')
    .replace(/>/g, '>')
    .replace(/"/g, '"')
    .replace(/'/g, "'");
}

function renderBaseEmailLayout({
  title = 'Lurnexa Notification',
  heading = 'Lurnexa',
  bodyHtml = '',
  ctaLabel = null,
  ctaUrl = null,
  footerNote = 'Lurnexa Dental Supplies — Automated Notification',
}) {
  const safeTitle = escapeHtml(title);
  const safeHeading = escapeHtml(heading);
  const safeFooter = escapeHtml(footerNote);

  const ctaSection =
    ctaLabel && ctaUrl
      ? `
      <div style="margin: 24px 0; text-align: center;">
        <a href="${escapeHtml(ctaUrl)}" style="display: inline-block; padding: 12px 24px; background-color: #0f766e; color: #ffffff; text-decoration: none; border-radius: 6px; font-weight: 600;">
          ${escapeHtml(ctaLabel)}
        </a>
      </div>
    `
      : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeTitle}</title>
</head>
<body style="margin: 0; padding: 24px; background-color: #f4f6f8; font-family: Arial, Helvetica, sans-serif; color: #1e293b;">
  <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 8px; overflow: hidden; border: 1px solid #e2e8f0;">
    <tr>
      <td style="background-color: #0f172a; padding: 20px 24px; color: #ffffff;">
        <h1 style="margin: 0; font-size: 20px; font-weight: 700;">Lurnexa</h1>
        <p style="margin: 4px 0 0; font-size: 13px; color: #cbd5e1;">${safeHeading}</p>
      </td>
    </tr>
    <tr>
      <td style="padding: 24px; font-size: 15px; line-height: 1.6; color: #334155;">
        ${bodyHtml}
        ${ctaSection}
      </td>
    </tr>
    <tr>
      <td style="background-color: #f8fafc; padding: 16px 24px; font-size: 12px; color: #64748b; border-top: 1px solid #e2e8f0;">
        ${safeFooter}
      </td>
    </tr>
  </table>
</body>
</html>`;
}

module.exports = {
  escapeHtml,
  renderBaseEmailLayout,
};
