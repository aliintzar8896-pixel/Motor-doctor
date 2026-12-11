import mongoose from 'mongoose';
import db from '../config/db.js';
import config from '../config/env.js';

const userSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  name: { type: String, required: true, trim: true, maxlength: 100 },
  phone: { type: String, required: true, trim: true, maxlength: 30 },
  phoneKey: { type: String, required: true, unique: true },
  email: { type: String, trim: true, lowercase: true, maxlength: 254, sparse: true, unique: true },
  role: { type: String, enum: ['driver', 'mechanic', 'admin'], default: 'driver' },
  vehicleModel: { type: String, default: '', maxlength: 100 },
  vehicleNumber: { type: String, default: '', maxlength: 30 },
  passwordHash: { type: String, required: true, select: true },
}, { timestamps: true });

const MongoUser = mongoose.models.User || mongoose.model('User', userSchema);
const usesMongoDB = Boolean(config.MONGODB_URI);

const phoneKey = value => value.replace(/\D/g, '').slice(-10);

export class User {
  static async findById(id) {
    if (usesMongoDB) return MongoUser.findOne({ id }).exec();
    return db.users.find(user => user.id === id) || null;
  }

  static async findByEmailOrPhone(emailOrPhone) {
    const value = String(emailOrPhone || '').trim();
    if (!value) return null;

    if (usesMongoDB) {
      if (value.includes('@')) {
        return MongoUser.findOne({ email: value.toLowerCase() }).exec();
      }
      const key = phoneKey(value);
      return key ? MongoUser.findOne({ phoneKey: key }).exec() : null;
    }

    const digits = value.replace(/\D/g, '');
    const last10 = digits.length >= 10 ? digits.slice(-10) : '';
    return db.users.find(user => {
      if (user.email && user.email.toLowerCase() === value.toLowerCase()) return true;
      if (user.phone === value) return true;
      if (last10 && user.phone) {
        const userDigits = user.phone.replace(/\D/g, '');
        return userDigits.length >= 10 && userDigits.slice(-10) === last10;
      }
      return false;
    }) || null;
  }

  static async create(userData) {
    const user = {
      id: `usr-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name: userData.name.trim(),
      phone: userData.phone.trim(),
      email: (userData.email || '').trim().toLowerCase(),
      role: userData.role || 'driver',
      vehicleModel: userData.vehicleModel || '',
      vehicleNumber: userData.vehicleNumber || '',
      passwordHash: userData.passwordHash,
    };

    if (usesMongoDB) {
      return MongoUser.create({
        ...user,
        email: user.email || undefined,
        phoneKey: phoneKey(user.phone),
      });
    }

    db.users.push(user);
    return user;
  }

  static toPublic(user) {
    if (!user) return null;
    const value = typeof user.toObject === 'function' ? user.toObject() : user;
    const { _id, __v, passwordHash, phoneKey, ...safeUser } = value;
    return safeUser;
  }

  static async update(id, updates) {
    if (usesMongoDB) {
      const mongoUpdates = { ...updates };
      const updateOperation = { $set: mongoUpdates };
      if (typeof updates.phone === 'string') mongoUpdates.phoneKey = phoneKey(updates.phone);
      if (typeof updates.email === 'string' && !updates.email) {
        delete mongoUpdates.email;
        updateOperation.$unset = { email: 1 };
      }
      return MongoUser.findOneAndUpdate({ id }, updateOperation, {
        new: true,
        runValidators: true,
      }).exec();
    }

    const userIndex = db.users.findIndex(user => user.id === id);
    if (userIndex === -1) return null;
    db.users[userIndex] = { ...db.users[userIndex], ...updates };
    return db.users[userIndex];
  }
}

export default User;
