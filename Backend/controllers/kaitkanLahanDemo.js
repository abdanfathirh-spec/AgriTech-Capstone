import mongoose from 'mongoose';
import { Farm } from '../models/index.js';
import { User } from '../models/User.js';

try {
  await mongoose.connect(process.env.MONGODB_URI);

  const petani = await User.findOne({
    email: 'petani.demo@example.com',
    role: 'farmer',
  });
  if (!petani) throw new Error('Akun Petani Demo belum ditemukan.');

  const lahan = await Farm.find({
    name: 'sawah abdan',
    location: 'riau',
    hectares: 15,
  });

  if (lahan.length !== 1) {
    throw new Error(`Ditemukan ${lahan.length} lahan yang cocok. Periksa nama, lokasi, dan luas.`);
  }

    const filter = { _id: lahan[0]._id };

  await Farm.collection.updateOne(
    { ...filter, owner: null },
    { $set: { owner: petani._id } }
  );

  const tersimpan = await Farm.collection.findOne(filter);

  if (String(tersimpan?.owner) !== String(petani._id)) {
    throw new Error('Pemilik sawah belum cocok dengan ID Petani Demo.');
  }

  console.log('Terverifikasi: sawah abdan 15 ha milik Petani Demo.');
  
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}