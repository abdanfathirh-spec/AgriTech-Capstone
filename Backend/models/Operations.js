import mongoose from 'mongoose';

const { Schema } = mongoose;
const owner = { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true };
export const services = ['Konsultasi pertanian', 'Sewa peralatan'];
export const Booking = mongoose.model('Booking', new Schema({
  owner,
  service: { type: String, enum: services, required: true },
  day: { type: String, required: true },
  question: { type: String, required: true, maxlength: 800 },
  answer: { type: String, maxlength: 800 },
  status: { type: String, default: 'Diajukan', enum: ['Diajukan', 'Dikonfirmasi', 'Selesai', 'Dibatalkan'] },
}, { timestamps: true }));

export const Topic = mongoose.model('Topic', new Schema({
  owner, author: String, body: { type: String, required: true, maxlength: 800 },
  replies: [{ author: String, body: { type: String, required: true, maxlength: 800 } }],
}, { timestamps: true }));
