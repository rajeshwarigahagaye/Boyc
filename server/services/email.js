import nodemailer from 'nodemailer';

const requiredEmailSettings = ['SMTP_HOST', 'SMTP_USER', 'SMTP_PASSWORD', 'MAIL_FROM'];

export const isEmailConfigured = () => {
  const port = Number(process.env.SMTP_PORT);
  return requiredEmailSettings.every((key) => Boolean(process.env[key])) &&
    Number.isInteger(port) && port > 0 && port <= 65535;
};

const escapeHtml = (value) => value.replace(/[&<>"']/g, (character) => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
}[character]));

export const sendPasswordResetEmail = async (user, token) => {
  if (!isEmailConfigured()) {
    throw new Error('SMTP email settings are incomplete');
  }
  const frontendBase = (process.env.FRONTEND_URL || 'http://localhost:5173/Boyc/')
    .replace(/\/?$/, '/');
  const resetUrl = new URL(`reset-password?token=${encodeURIComponent(token)}`, frontendBase).toString();
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASSWORD
    }
  });

  await transporter.sendMail({
    from: process.env.MAIL_FROM,
    to: user.email,
    subject: 'Reset your BOYC password',
    text: `Hello ${user.username},\n\nUse this link to reset your BOYC password within 20 minutes:\n${resetUrl}\n\nIf you did not request this, you can ignore this email.`,
    html: `<p>Hello ${escapeHtml(user.username)},</p><p>Use this link to reset your BOYC password within 20 minutes:</p><p><a href="${resetUrl}">Reset password</a></p><p>If you did not request this, you can ignore this email.</p>`
  });
};
