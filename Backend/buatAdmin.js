import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { randomBytes } from 'node:crypto';
import { User } from './models/User.js';

const email = 'admin.demo@example.com';

try {
  await mongoose.connect(process.env.MONGODB_URI);

  const password = randomBytes(12).toString('hex');
  const passwordHash = await bcrypt.hash(password, 12);

  await User.create({
    name: 'Admin Demo',
    email,
    passwordHash,
    role: 'admin',
  });

  console.log('Akun Admin Demo berhasil dibuat.');
  console.log('Email:', email);
  console.log('Password demo:', password);
} catch (error) {
  if (error.code === 11000) {
    console.log('Email ini sudah terdaftar. Akun yang ada tetap memakai password sebelumnya.');
  } else {
    console.error('Gagal membuat admin:', error.message);
  }
} finally {
  await mongoose.disconnect();
}