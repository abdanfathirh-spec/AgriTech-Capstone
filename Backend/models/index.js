import mongoose from 'mongoose';

const options = { timestamps: true };
export const Farm = mongoose.model('Farm', new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true, trim: true, maxlength: 100 },
  location: { type: String, required: true, trim: true, maxlength: 100 },
  logs: [{ day: String, activity: String, moisture: Number, nutrient: String, water: Number, fertilizer: Number, harvest: Number, pest: Boolean, irrigation: String, note: String }],
  hectares: { type: Number, required: true, min: 0.01 },
}, options));

export const Crop = mongoose.model('Crop', new mongoose.Schema({
  farm: { type: mongoose.Schema.Types.ObjectId, ref: 'Farm', required: true },
  name: { type: String, required: true, trim: true, maxlength: 100 },
  plantingDay: String,
  harvestDay: String,
  stage: { type: String, enum: ['Tanam', 'Tumbuh', 'Panen'], required: true },
}, options));
