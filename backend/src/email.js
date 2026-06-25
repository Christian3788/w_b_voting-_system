const nodemailer = require('nodemailer');
const { smtpHost, smtpPort, smtpUser, smtpPass, emailFrom, verificationBaseUrl } = require('./config');

const transporter = smtpHost
  ? nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465,
      auth: smtpUser && smtpPass ? { user: smtpUser, pass: smtpPass } : undefined,
    })
  : null;

async function sendVerificationEmail(email, token) {
  const link = `${verificationBaseUrl}/verify-email?token=${token}`;
  const message = {
    from: emailFrom,
    to: email,
    subject: 'Verify your voting account email',
    text: `Verify your email by visiting: ${link}`,
    html: `<p>Please verify your voting account email by clicking the link below:</p><p><a href="${link}">${link}</a></p>`,
  };

  if (!transporter) {
    console.log('Email verification token:', token);
    console.log('Verification link:', link);
    console.warn('SMTP not configured. Email content logged to console.');
    return;
  }

  await transporter.sendMail(message);
}

module.exports = { sendVerificationEmail };
