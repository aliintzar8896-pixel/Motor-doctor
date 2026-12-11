import User from '../models/User.js';
import config from '../config/env.js';
import jwt from 'jsonwebtoken';

export const authMiddleware = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    req.user = null;
    return next();
  }

  const [scheme, token, ...extra] = authHeader.split(' ');
  if (scheme !== 'Bearer' || !token || extra.length) {
    return res.status(401).json({ success: false, message: 'Invalid authorization header' });
  }

  let payload;
  try {
    payload = jwt.verify(token, config.JWT_SECRET, {
      issuer: 'motor-doctor',
    });
  } catch {
    return res.status(401).json({ success: false, message: 'Invalid or expired token' });
  }

  try {
    const user = await User.findById(payload.sub);
    if (!user) return res.status(401).json({ success: false, message: 'Invalid or expired token' });
    req.user = user;
    return next();
  } catch (err) {
    return next(err);
  }
};

export const requireAuth = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required to access this resource',
    });
  }
  next();
};

export const requireRole = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({ success: false, message: 'You do not have permission to access this resource' });
  }
  next();
};

export default authMiddleware;
