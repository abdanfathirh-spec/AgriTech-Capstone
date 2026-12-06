import mongoose from 'mongoose';

const orderSchema = new mongoose.Schema({
  farmer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true,
  },
  productName: { type: String, required: true },
  unitPrice: {
    type: Number,
    required: true,
    min: 0,
    validate: Number.isSafeInteger,
  },
  quantity: {
    type: Number,
    required: true,
    min: 1,
    validate: Number.isSafeInteger,
  },
}, { timestamps: true });

export const Order = mongoose.model('Order', orderSchema);