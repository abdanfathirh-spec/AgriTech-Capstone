import operations from './operations.js';
import { Router } from 'express';
import { dashboard, saveFarm, updateFarm, deleteFarm, saveCrop, updateStage, deleteCrop, updateCropName, weather } from '../controllers/index.js';
import { registerFarmer, login } from '../controllers/authController.js';
import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { listProducts, addProduct } from '../controllers/productController.js';
import { listMyOrders, createOrder } from '../controllers/orderController.js';

const api = Router();
api.post('/auth/register', registerFarmer);
api.post('/auth/login', login);
api.use((req, res, next) => {
  const authorization = req.get('Authorization') || '';
  const match = /^Bearer (\S+)$/i.exec(authorization);

  if (!match) {
    return res.status(401).json({ message: 'Silakan login terlebih dahulu.' });
  }

  try {
    req.user = jwt.verify(match[1], process.env.JWT_SECRET, {
      algorithms: ['HS256'],
    });
  } catch {
    return res.status(401).json({ message: 'Sesi berakhir. Silakan login kembali.' });
  }

  next();
});
api.get('/dashboard', dashboard);
api.post('/farms', saveFarm);
api.patch('/farms/:id', updateFarm);
api.delete('/farms/:id', deleteFarm);
api.post('/crops', saveCrop);
api.patch('/crops/:id/stage', updateStage);
api.patch('/crops/:id/name', updateCropName);
api.delete('/crops/:id', deleteCrop);
api.get('/weather', weather);

api.get('/admin/dashboard', async (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Halaman ini hanya untuk admin.' });
  }

  try {
    const users = await User.find()
      .select('name email role verified')
      .sort({ name: 1 })
      .lean();

    return res.json({
      message: 'Selamat datang di dashboard admin.',
      users,
    });
  } catch (error) {
    return next(error);
  }
});

api.get('/products', listProducts);
api.get('/orders', listMyOrders);
api.post('/orders', createOrder);
api.post('/admin/products', addProduct);

api.use(operations);
export default api;
