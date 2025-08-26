const mongoose = require('mongoose');

const VariantSchema = new mongoose.Schema({
  weight: { type: Number, required: true },  // gram
  price:  { type: Number, required: true },  // dalam satuan mata uang
});

const ProductSchema = new mongoose.Schema({
  name:        { type: String, required: true, unique: true },
  images:      [String],                     // URL gambar
  variants:    [VariantSchema],              // embed varian
  stock:       { type: Number, default: 0 },
  description: { type: String },
}, {
  timestamps: true
});

ProductSchema.index({ name: 1 });             // index untuk pencarian nama

module.exports = mongoose.model('Product', ProductSchema);