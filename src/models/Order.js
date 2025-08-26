const mongoose = require('mongoose');

const ItemSchema = new mongoose.Schema({
  product:  { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  variant:  {
    weight: Number,
    price:  Number
  },
  quantity: { type: Number, default: 1 }
});

const OrderSchema = new mongoose.Schema({
  items:    [ItemSchema],                     // array item
  customer: {
    name:    { type: String, required: true },
    address: { type: String, required: true },
    phone:   { type: String }
  },
  total:    { type: Number, required: true },
  payment:  {
    method:     { type: String, default: 'Dana' },
    danaNumber: { type: String, required: true },
    status:     { type: String, enum: ['pending','confirmed'], default: 'pending' }
  }
}, {
  timestamps: true
});

OrderSchema.index({ 'payment.status': 1, createdAt: -1 }); // index untuk query pesanan terbaru/pending

module.exports = mongoose.model('Order', OrderSchema);