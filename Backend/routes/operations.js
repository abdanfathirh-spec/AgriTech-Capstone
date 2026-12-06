import { Router } from 'express';
import { Product } from '../models/Product.js';
import { Farm, Crop } from '../models/index.js';
import { Booking, Topic, services } from '../models/Operations.js';
import { User } from '../models/User.js';

const router = Router();
const invalid = (res, message) => res.status(400).json({ message });
const missing = res => res.status(404).json({ message: 'Data tidak ditemukan.' });
const text = value => typeof value === 'string' && value.trim().length > 0 && value.trim().length <= 800;
const dayValid = day => typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day) &&
  Number.isFinite(Date.parse(day)) && new Date(day).toISOString().slice(0, 10) === day;
router.param('id', (req, res, next, id) => /^[a-f\d]{24}$/i.test(id) ? next() : missing(res));

router.post('/farms/:id/log', async (req, res) => {
  const { day, activity, moisture, nutrient, water, fertilizer, harvest, pest, irrigation, note } = req.body ?? {};
  if (!dayValid(day) || !['Tanam', 'Pengamatan', 'Pemupukan', 'Irigasi', 'Panen'].includes(activity))
    return invalid(res, 'Periksa tanggal dan kegiatan.');
  const values = { moisture, water, fertilizer, harvest };
  for (const [key, value] of Object.entries(values)) {
    if (value == null) { delete values[key]; continue; }
    if (!Number.isFinite(value) || value < 0 || value > (key === 'moisture' ? 100 : 1e9))
      return invalid(res, 'Periksa kembali nilai pengukuran.');
  }
  if (!['Belum diuji', 'Rendah', 'Cukup', 'Tinggi'].includes(nutrient) ||
      !['Tadah hujan', 'Manual', 'Tetes', 'Saluran'].includes(irrigation) ||
      typeof pest !== 'boolean' || typeof note !== 'string' || note.length > 800)
    return invalid(res, 'Periksa kondisi lapangan dan catatan.');
  const result = await Farm.updateOne({ _id: req.params.id, owner: req.user.sub }, {
    $push: { logs: { day, activity, ...values, nutrient, irrigation, pest, note: note.trim() } }
  }, { runValidators: true });
  return result.matchedCount ? res.status(201).json({ message: 'Catatan tersimpan.' }) : missing(res);
});

router.get('/bookings', async (req, res) => {
  const filter = req.user.role === 'admin' ? {} : { owner: req.user.sub };
  res.json(await Booking.find(filter).populate('owner', 'name').sort('-createdAt'));
});
router.post('/bookings', async (req, res) => {
  const { day, service, question } = req.body ?? {};
  if (!dayValid(day) || !services.includes(service) || !text(question))
    return invalid(res, 'Isi tanggal, layanan, dan kebutuhan.');
  res.status(201).json(await Booking.create({ owner: req.user.sub, day, service, question: question.trim() }));
});
router.patch('/bookings/:id', async (req, res) => {
  const { status, answer } = req.body ?? {};
  const admin = req.user.role === 'admin';
  const from = { Dikonfirmasi: ['Diajukan'], Selesai: ['Dikonfirmasi'], Dibatalkan: ['Diajukan','Dikonfirmasi'] };
  if (!Object.hasOwn(from, status) || (!admin && status !== 'Dibatalkan') || (admin && !text(answer)))
    return invalid(res, 'Periksa tindakan dan jawaban layanan.');
  const filter = { _id: req.params.id, status: { $in: from[status] } };
  if (!admin) filter.owner = req.user.sub;
  const booking = await Booking.findOneAndUpdate(filter, { $set: admin ? { status, answer: answer.trim() } : { status } }, { new: true });
  return booking ? res.json(booking) : res.status(409).json({ message: 'Permintaan tidak tersedia untuk tindakan ini.' });
});
router.get('/forum', async (req, res) => res.json(await Topic.find().sort('-updatedAt').limit(100)));
router.post('/forum', async (req, res) => {
  if (!text(req.body?.body)) return invalid(res, 'Isi topik 1–800 karakter.');
  const user = await User.findById(req.user.sub).select('name');
  if (!user) return missing(res);
  res.status(201).json(await Topic.create({ owner: user._id, author: user.name, body: req.body.body.trim() }));
});
router.post('/forum/:id/replies', async (req, res) => {
  if (!text(req.body?.body)) return invalid(res, 'Isi balasan 1–800 karakter.');
  const user = await User.findById(req.user.sub).select('name');
  if (!user) return missing(res);
  const result = await Topic.updateOne({ _id: req.params.id }, { $push: { replies: { author: user.name, body: req.body.body.trim() } } });
  return result.matchedCount ? res.json({ message: 'Balasan terkirim.' }) : missing(res);
});
router.patch('/crops/:id/calendar', async (req,res) => {
  const { plantingDay, harvestDay } = req.body ?? {};
  if (!dayValid(plantingDay) || !dayValid(harvestDay) || harvestDay < plantingDay)
    return invalid(res, 'Periksa urutan tanggal tanam dan panen.');
  const farms = await Farm.distinct('_id', {owner:req.user.sub});
  const crop = await Crop.findOneAndUpdate({_id:req.params.id, farm:{$in:farms}}, {$set:{plantingDay,harvestDay}}, {new:true});
  return crop ? res.json(crop) : missing(res);
});
router.post('/admin/products/:id/restock', async (req,res) => {
  if (req.user.role !== 'admin') return res.status(403).json({message:'Khusus admin.'});
  const quantity = req.body?.quantity;
  if (!Number.isSafeInteger(quantity) || quantity < 1) return invalid(res,'Masukkan jumlah stok tambahan.');
  const product = await Product.findOneAndUpdate({_id:req.params.id, stock:{$lte:Number.MAX_SAFE_INTEGER-quantity}},
    {$inc:{stock:quantity}}, {new:true}).select('name price stock');
  return product ? res.json(product) : invalid(res,'Produk atau jumlah stok tidak valid.');
});
router.patch('/admin/users/:id/verify', async (req,res) => {
  if (req.user.role !== 'admin') return res.status(403).json({message:'Khusus admin.'});
  const user = await User.findOneAndUpdate({_id:req.params.id,role:'farmer'}, {$set:{verified:true}}, {new:true}).select('name verified');
  return user ? res.json(user) : missing(res);
});
export default router;
