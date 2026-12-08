const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/user');
const { verifyToken, requireAdmin } = require('../middleware/verify-token');
const { issueVerification } = require('../services/email-verification');
const crypto = require('crypto');

const router = express.Router();

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

router.post('/register', async (req, res) => {
  const { email, password, firstname, lastname } = req.body || {};
  if (![email, password, firstname, lastname].every(isNonEmptyString)) {
    return res.status(400).json({ success: false, message: 'All fields are required' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    return res.status(400).json({ success: false, message: 'A valid email address is required' });
  }
  if (password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) {
    return res.status(400).json({
      success: false,
      message: 'Password must be between 8 and 72 bytes',
    });
  }

  let user;
  try {
    user = await User.create({
      email: email.trim().toLowerCase(),
      password,
      firstname: firstname.trim(),
      lastname: lastname.trim(),
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ success: false, message: 'User already exists' });
    }
    if (error.name === 'ValidationError') {
      return res.status(400).json({ success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: 'Unable to create account' });
  }

  try {
    await issueVerification(user);
  } catch (error) {
    console.error('Unable to send verification email:', error);
    return res.status(503).json({
      success: false,
      code: 'EMAIL_DELIVERY_FAILED',
      message: 'Account created, but the verification email could not be sent. Please request another email.',
    });
  }

  return res.status(201).json({
    success: true,
    message: 'Account created. Check your email to verify your address.',
    user: {
      _id: user._id,
      email: user.email,
      firstname: user.firstname,
      lastname: user.lastname,
      role: user.role,
    },
  });
});

router.post('/verify-email', async (req, res) => {
  const { token } = req.body || {};
  if (typeof token !== 'string' || !/^[a-f0-9]{64}$/i.test(token)) {
    return res.status(400).json({ success: false, message: 'Invalid or expired verification link' });
  }

  try {
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const user = await User.findOneAndUpdate(
      {
        emailVerificationTokenHash: tokenHash,
        emailVerificationExpiresAt: { $gt: new Date() },
        emailVerified: false,
      },
      {
        $set: { emailVerified: true },
        $unset: {
          emailVerificationTokenHash: 1,
          emailVerificationExpiresAt: 1,
          verificationEmailSentAt: 1,
        },
      },
      { new: true }
    );
    if (!user) {
      return res.status(400).json({ success: false, message: 'Invalid or expired verification link' });
    }
    return res.status(200).json({ success: true, message: 'Email verified. You can now sign in.' });
  } catch (error) {
    console.error('Unable to verify email:', error);
    return res.status(500).json({ success: false, message: 'Unable to verify email' });
  }
});

router.post('/resend-verification', async (req, res) => {
  const { email } = req.body || {};
  if (!isNonEmptyString(email)) {
    return res.status(400).json({ success: false, message: 'Email is required' });
  }

  try {
    const user = await User.findOne({ email: email.trim().toLowerCase() })
      .select('+verificationEmailSentAt');
    if (!user || user.emailVerified) {
      return res.status(202).json({
        success: true,
        message: 'If the account needs verification, a message will be sent.',
      });
    }

    const resendDelayMs = 60 * 1000;
    if (
      user.verificationEmailSentAt &&
      Date.now() - user.verificationEmailSentAt.getTime() < resendDelayMs
    ) {
      return res.status(202).json({
        success: true,
        message: 'If the account needs verification, a message will be sent.',
      });
    }

    await issueVerification(user);
    return res.status(202).json({
      success: true,
      message: 'If the account needs verification, a message will be sent.',
    });
  } catch (error) {
    console.error('Unable to resend verification email:', error);
    return res.status(503).json({
      success: false,
      message: 'Unable to send verification email right now. Please try again later.',
    });
  }
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (!isNonEmptyString(email) || !isNonEmptyString(password)) {
    return res.status(400).json({ success: false, message: 'Email and password are required' });
  }
  if (!process.env.SECRET) {
    console.error('JWT SECRET is not configured');
    return res.status(500).json({ success: false, message: 'Authentication is not configured' });
  }

  try {
    const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password');
    if (
      !user ||
      Buffer.byteLength(password, 'utf8') > 72 ||
      !(await bcrypt.compare(password, user.password))
    ) {
      return res.status(401).json({ success: false, message: 'Please verify your credentials' });
    }
    if (!user.emailVerified) {
      return res.status(403).json({
        success: false,
        code: 'EMAIL_NOT_VERIFIED',
        message: 'Please verify your email before signing in.',
      });
    }
    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Your account is inactive. Please contact your administrator.',
      });
    }

    const token = jwt.sign(
      { iduser: user._id.toString() },
      process.env.SECRET,
      { algorithm: 'HS256', expiresIn: '1h' }
    );
    return res.status(200).json({ success: true, user, token });
  } catch (error) {
    console.error('Unable to log in:', error);
    return res.status(500).json({ success: false, message: 'Unable to log in' });
  }
});

router.use(verifyToken, requireAdmin);

router.get('/', async (req, res) => {
  try {
    const users = await User.find();
    return res.status(200).json(users);
  } catch (error) {
    return res.status(500).json({ message: 'Unable to load users' });
  }
});

router.get('/status/edit/', async (req, res) => {
  const { email } = req.query;
  if (!isNonEmptyString(email)) {
    return res.status(400).json({ success: false, message: 'Email is required' });
  }

  try {
    const account = await User.findOne({ email: email.trim().toLowerCase() }).lean();
    if (!account) {
      return res.status(404).json({ success: false, message: 'Account does not exist' });
    }

    const previousStatus = account.isActive === undefined
      ? { $exists: false }
      : account.isActive;
    const user = await User.findOneAndUpdate(
      { _id: account._id, isActive: previousStatus },
      { $set: { isActive: account.isActive === false } },
      { new: true }
    );

    if (!user) {
      return res.status(409).json({
        success: false,
        message: 'Account status changed concurrently',
      });
    }
    return res.status(200).json({ success: true, user });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Unable to update account status',
    });
  }
});

module.exports = router;
