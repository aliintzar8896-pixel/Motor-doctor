import User from '../models/User.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import config from '../config/env.js';

const createToken = user => jwt.sign({}, config.JWT_SECRET, {
  subject: user.id,
  issuer: 'motor-doctor',
  expiresIn: '1h',
});

export const authController = {
  login: async (req, res, next) => {
    try {
      const { emailOrPhone, password } = req.body;
      if (typeof emailOrPhone !== 'string' || typeof password !== 'string') {
        return res.status(400).json({ success: false, message: 'Email/phone and password are required' });
      }

      const user = await User.findByEmailOrPhone(emailOrPhone);
      const passwordIsValid = user?.passwordHash
        ? await bcrypt.compare(password, user.passwordHash)
        : false;
      if (!passwordIsValid) {
        return res.status(401).json({ success: false, message: 'Invalid email/phone or password' });
      }

      return res.json({
        success: true,
        user: User.toPublic(user),
        token: createToken(user),
        message: 'Login successful',
      });
    } catch (err) {
      next(err);
    }
  },

  register: async (req, res, next) => {
    try {
      const { name, phone, email, password, vehicleModel, vehicleNumber } = req.body;
      if (typeof name !== 'string' || typeof phone !== 'string' || typeof password !== 'string') {
        return res.status(400).json({ success: false, message: 'Name, phone, and password are required' });
      }
      if (name.trim().length < 2 || name.length > 100 || phone.trim().length < 7 || phone.length > 30 || phone.replace(/\D/g, '').length < 7) {
        return res.status(400).json({ success: false, message: 'Name or phone number is invalid' });
      }
      if (password.length < 12 || password.length > 128) {
        return res.status(400).json({ success: false, message: 'Password must be between 12 and 128 characters' });
      }
      if (email !== undefined && (typeof email !== 'string' || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
        return res.status(400).json({ success: false, message: 'Email address is invalid' });
      }
      if (email && await User.findByEmailOrPhone(email)) {
        return res.status(409).json({ success: false, message: 'An account with that email already exists' });
      }
      if (await User.findByEmailOrPhone(phone)) {
        return res.status(409).json({ success: false, message: 'An account with that email or phone already exists' });
      }

      const user = await User.create({
        name,
        phone,
        email,
        role: 'driver',
        vehicleModel: typeof vehicleModel === 'string' ? vehicleModel.slice(0, 100) : '',
        vehicleNumber: typeof vehicleNumber === 'string' ? vehicleNumber.slice(0, 30) : '',
        passwordHash: await bcrypt.hash(password, 12),
      });

      return res.status(201).json({
        success: true,
        user: User.toPublic(user),
        token: createToken(user),
        message: 'Registration successful',
      });
    } catch (err) {
      if (err?.code === 11000) {
        return res.status(409).json({ success: false, message: 'An account with that email or phone already exists' });
      }
      next(err);
    }
  },

  getMe: async (req, res, next) => {
    try {
      return res.json({ success: true, user: User.toPublic(req.user) });
    } catch (err) {
      next(err);
    }
  },

  updateProfile: async (req, res, next) => {
    try {
      const { name, phone, email, vehicleModel, vehicleNumber } = req.body;
      const updates = {};
      if (typeof name === 'string') updates.name = name.trim().slice(0, 100);
      if (typeof phone === 'string') updates.phone = phone.trim().slice(0, 30);
      if (typeof email === 'string') updates.email = email.trim().toLowerCase().slice(0, 254);
      if (typeof vehicleModel === 'string') updates.vehicleModel = vehicleModel.slice(0, 100);
      if (typeof vehicleNumber === 'string') updates.vehicleNumber = vehicleNumber.slice(0, 30);
      if (updates.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(updates.email)) {
        return res.status(400).json({ success: false, message: 'Email address is invalid' });
      }
      if (typeof updates.phone === 'string' &&
        (updates.phone.length < 7 || updates.phone.replace(/\D/g, '').length < 7)) {
        return res.status(400).json({ success: false, message: 'Phone number is invalid' });
      }
      const duplicatePhone = updates.phone ? await User.findByEmailOrPhone(updates.phone) : null;
      const duplicateEmail = updates.email ? await User.findByEmailOrPhone(updates.email) : null;
      if ([duplicatePhone, duplicateEmail].some(user => user && user.id !== req.user.id)) {
        return res.status(409).json({ success: false, message: 'That email or phone is already in use' });
      }
      const updated = await User.update(req.user.id, updates);
      if (!updated) {
        return res.status(404).json({ success: false, message: 'User not found' });
      }
      return res.json({ success: true, user: User.toPublic(updated), message: 'Profile updated' });
    } catch (err) {
      if (err?.code === 11000) {
        return res.status(409).json({ success: false, message: 'That email or phone is already in use' });
      }
      next(err);
    }
  },
};

export default authController;
