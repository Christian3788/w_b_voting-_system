const dotenv = require('dotenv');

dotenv.config();

module.exports = {
  jwtSecret: process.env.JWT_SECRET || 'change_this_secret',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
  appOrigin: process.env.APP_ORIGIN || 'http://localhost:3000',
  smtpHost: process.env.SMTP_HOST || '',
  smtpPort: Number(process.env.SMTP_PORT || 587),
  smtpUser: process.env.SMTP_USER || '',
  smtpPass: process.env.SMTP_PASS || '',
  emailFrom: process.env.EMAIL_FROM || 'noreply@localhost',
  verificationBaseUrl: process.env.VERIFICATION_BASE_URL || 'http://localhost:3000',
  emailVerificationRequired: process.env.EMAIL_VERIFICATION_REQUIRED === 'true',
  sendVerificationOnRegister: process.env.SEND_VERIFICATION_ON_REGISTER === 'true'
};
