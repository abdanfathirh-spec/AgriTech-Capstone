import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100,
  },
  email: {
    type: String,
    required: true,
    trim: true,
    lowercase: true,
    unique: true,
  },
  passwordHash: {
    type: String,
    required: true,
    select: false,
  },
  verified: { type: Boolean, default: false },
  role: {
    type: String,
    enum: ['farmer', 'admin'],
    default: 'farmer',
  },
}, { timestamps: true });

export const User = mongoose.model('User', userSchema);