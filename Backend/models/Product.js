import mongoose from 'mongoose';
import { Order } from './Order.js';

const productSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100,
  },
  price: {
    type: Number,
    required: true,
    min: 0,
    validate: {
      validator: Number.isSafeInteger,
      message: 'Harga harus berupa bilangan bulat dalam rupiah.',
    },
  },

    orders: {
    type: [Order.schema],
    default: [],
    select: false,
  },

  stock: {
    type: Number,
    required: true,
    min: 0,
    validate: {
      validator: Number.isSafeInteger,
      message: 'Stok harus berupa bilangan bulat.',
    },
  },
}, { timestamps: true });

export const Product = mongoose.model('Product', productSchema);