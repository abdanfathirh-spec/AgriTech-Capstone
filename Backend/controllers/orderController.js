import mongoose from 'mongoose';
import { Product } from '../models/Product.js';

export async function listMyOrders(req, res, next) {
  try {
    const farmer = new mongoose.Types.ObjectId(req.user.sub);

    const orders = await Product.aggregate([
      { $match: { 'orders.farmer': farmer } },
      { $unwind: '$orders' },
      { $match: { 'orders.farmer': farmer } },
      { $replaceRoot: { newRoot: '$orders' } },
      { $sort: { createdAt: -1 } },
    ]);

    return res.json({ orders });
  } catch (error) {
    return next(error);
  }
}

export async function createOrder(req, res, next) {
  if (req.user.role !== 'farmer') {
    return res.status(403).json({ message: 'Hanya petani yang bisa memesan.' });
  }

  const { productId, quantity, orderId } = req.body ?? {};

  if (!mongoose.isObjectIdOrHexString(productId) ||
      !mongoose.isObjectIdOrHexString(orderId)) {
    return res.status(400).json({ message: 'ID produk atau pesanan tidak valid.' });
  }

  if (!Number.isSafeInteger(quantity) || quantity < 1) {
    return res.status(400).json({ message: 'Jumlah pesanan minimal 1 unit.' });
  }

  try {
    const product = await Product.findById(productId).select('name price');
    if (!product) {
      return res.status(404).json({ message: 'Produk tidak ditemukan.' });
    }

    const order = {
      _id: new mongoose.Types.ObjectId(orderId),
      farmer: new mongoose.Types.ObjectId(req.user.sub),
      product: product._id,
      productName: product.name,
      unitPrice: product.price,
      quantity,
      createdAt: new Date(),
    };

    const result = await Product.updateOne(
      {
        _id: product._id,
        price: product.price,
        stock: { $gte: quantity },
        'orders._id': { $ne: order._id },
      },
      {
        $inc: { stock: -quantity },
        $push: { orders: order },
      },
      { runValidators: true }
    );

    if (result.modifiedCount === 1) {
      return res.status(201).json({ message: 'Pesanan berhasil dibuat.', order });
    }

    // Jika browser mengulang permintaan yang sama, stok cukup dikurangi sekali.
    const previous = await Product.findOne(
      { _id: product._id },
      { orders: { $elemMatch: { _id: order._id, farmer: order.farmer } } }
    ).lean();

    const saved = previous?.orders?.[0];
    if (saved && saved.quantity === quantity) {
      return res.json({ message: 'Pesanan sudah tercatat.', order: saved });
    }

    return res.status(409).json({
      message: 'Pesanan belum diproses. Muat ulang katalog dan cek stok serta harga.',
    });
  } catch (error) {
    return next(error);
  }
}