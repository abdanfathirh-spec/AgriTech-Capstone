import 'dotenv/config';
import express from 'express';
import mongoose from 'mongoose';
import api from './routes/index.js';

const app = express();
app.use(express.json({ limit: '16kb' }));
app.use('/api', api);
app.use((error, req, res, next) => {
  if (['ValidationError', 'CastError'].includes(error.name) || error.status === 400) {
    return res.status(400).json({ message: 'Periksa kembali data yang dimasukkan.' });
  }
  console.error(error.name);
  res.status(500).json({ message: 'Server gagal memproses permintaan.' });
});

try {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/agritech', {
    serverSelectionTimeoutMS: 5000,
  });
  const port = 3001;
  app.listen(port, '127.0.0.1', () => console.log('AgriTech API aktif di port', port));
} catch {
  console.error('Koneksi MongoDB gagal. Periksa MONGODB_URI dan status database.');
  process.exitCode = 1;
}
