import { Product } from '../models/Product.js';

export async function listProducts(req, res, next) {
  try {
    const products = await Product.find()
      .select('name price stock')
      .sort({ name: 1 });

    return res.json({ products });
  } catch (error) {
    return next(error);
  }
}

export async function addProduct(req, res, next) {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Hanya admin yang bisa menambah produk.' });
  }

  const { name, price, stock } = req.body ?? {};

  if (typeof name !== 'string' || !name.trim() || name.trim().length > 100) {
    return res.status(400).json({ message: 'Isi nama produk dengan 1–100 karakter.' });
  }

  if (!Number.isSafeInteger(price) || price < 0 ||
      !Number.isSafeInteger(stock) || stock < 0) {
    return res.status(400).json({
      message: 'Harga dan stok harus berupa bilangan bulat minimal 0.',
    });
  }

  try {
    const product = await Product.create({ name: name.trim(), price, stock });
    return res.status(201).json({ message: 'Produk berhasil ditambahkan.', product });
  } catch (error) {
    return next(error);
  }
}