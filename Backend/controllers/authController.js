import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import jwt from 'jsonwebtoken';

export async function registerFarmer(req, res, next) {
  const { name, email, password } = req.body ?? {};

  if (typeof name !== 'string' || !name.trim() || name.trim().length > 100) {
    return res.status(400).json({ message: 'Isi nama dengan 1–100 karakter.' });
  }

  if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    return res.status(400).json({ message: 'Masukkan alamat email yang valid.' });
  }

  if (typeof password !== 'string' || password.length < 8) {
    return res.status(400).json({ message: 'Password minimal 8 karakter.' });
  }

  if (Buffer.byteLength(password, 'utf8') > 72) {
    return res.status(400).json({ message: 'Password terlalu panjang.' });
  }

  try {
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      passwordHash,
      role: 'farmer',
    });

    return res.status(201).json({
      message: 'Akun petani berhasil dibuat.',
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'Email sudah terdaftar.' });
    }
    return next(error);
  }
}

export async function login(req, res, next) {
  const { email, password } = req.body ?? {};

  if (typeof email !== 'string' || typeof password !== 'string' ||
      !email.trim() || !password) {
    return res.status(400).json({ message: 'Isi email dan password.' });
  }

  try {
    const user = await User.findOne({
      email: email.trim().toLowerCase(),
    }).select('+passwordHash');

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ message: 'Email atau password salah.' });
    }

    const token = jwt.sign(
      { role: user.role },
      process.env.JWT_SECRET,
      { subject: String(user._id), algorithm: 'HS256', expiresIn: '1h' }
    );

    return res.json({
      message: 'Login berhasil.',
      token,
      user: { id: user.id, name: user.name, role: user.role },
    });
  } catch (error) {
    return next(error);
  }
}