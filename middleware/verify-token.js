const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('../models/user');

async function verifyToken(req, res, next) {
  const authorization = req.get('Authorization') || '';
  const match = /^Bearer\s+(\S+)$/i.exec(authorization);

  if (!match) {
    return res.status(401).json({ success: false, message: 'Bearer token required' });
  }
  if (!process.env.SECRET) {
    console.error('JWT SECRET is not configured');
    return res.status(500).json({ success: false, message: 'Authentication is not configured' });
  }

  try {
    const claims = jwt.verify(match[1], process.env.SECRET, { algorithms: ['HS256'] });
    if (!claims || typeof claims !== 'object' || !mongoose.isValidObjectId(claims.iduser)) {
      return res.status(401).json({ success: false, message: 'Invalid token subject' });
    }

    const user = await User.findById(claims.iduser);
    if (!user || !user.isActive) {
      return res.status(401).json({ success: false, message: 'Account is unavailable' });
    }
    if (!user.emailVerified) {
      return res.status(403).json({ success: false, message: 'Email verification required' });
    }

    req.user = {
      id: user._id.toString(),
      role: user.role,
      email: user.email,
      firstname: user.firstname,
      lastname: user.lastname,
    };
    return next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, message: 'Invalid or expired token' });
    }
    return next(error);
  }
}

function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Administrator access required' });
  }
  return next();
}

module.exports = { verifyToken, requireAdmin };
