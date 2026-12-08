const crypto = require('crypto');
const nodemailer = require('nodemailer');
const User = require('../models/user');

const TOKEN_TTL_MS = 24 * 60 * 60 * 1000;

function createTransport() {
  const host = process.env.SMTP_HOST;
  const port = Number.parseInt(process.env.SMTP_PORT, 10) || 587;
  const secure = process.env.SMTP_SECURE === 'true' || port === 465;
  const username = process.env.SMTP_USER;
  const password = process.env.SMTP_PASS;
  const from = process.env.MAIL_FROM || username;

  if (!host || !from || Boolean(username) !== Boolean(password)) {
    throw new Error('SMTP_HOST and MAIL_FROM are required; configure both SMTP_USER and SMTP_PASS or neither');
  }

  return {
    transporter: nodemailer.createTransport({
      host,
      port,
      secure,
      ...(username ? { auth: { user: username, pass: password } } : {}),
    }),
    from,
  };
}

async function sendVerificationEmail(user, plainToken) {
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
  const verificationUrl = new URL('/verify-email', frontendUrl);
  verificationUrl.searchParams.set('token', plainToken);
  const { transporter, from } = createTransport();

  await transporter.sendMail({
    from,
    to: user.email,
    subject: 'Verify your eCommerce account',
    text: `Hello ${user.firstname},\n\nVerify your email address by opening this link:\n${verificationUrl.toString()}\n\nThis link expires in 24 hours. If you did not create this account, you can ignore this email.`,
  });
}

async function issueVerification(user) {
  const token = crypto.randomBytes(32).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const now = new Date();
  const result = await User.updateOne(
    { _id: user._id },
    {
      $set: {
        emailVerified: false,
        emailVerificationTokenHash: tokenHash,
        emailVerificationExpiresAt: new Date(now.getTime() + TOKEN_TTL_MS),
      },
      $unset: { verificationEmailSentAt: 1 },
    }
  );
  if (result.matchedCount !== 1) {
    throw new Error('Account not found while preparing email verification');
  }

  await sendVerificationEmail(user, token);

  const sentAtResult = await User.updateOne(
    { _id: user._id, emailVerificationTokenHash: tokenHash },
    { $set: { verificationEmailSentAt: new Date() } }
  );
  if (sentAtResult.matchedCount !== 1) {
    throw new Error('Verification token changed before email delivery was recorded');
  }
}

module.exports = { issueVerification };
