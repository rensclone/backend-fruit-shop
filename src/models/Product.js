import mongoose from 'mongoose';

const VariantSchema = new mongoose.Schema({
  weight: { type: Number, required: true },  // gram
  price:  { type: Number, required: true },  // mata uang
});

const ProductSchema = new mongoose.Schema({
  name:        { type: String, required: true, unique: true },
  images:      [String],                     // URL gambar
  variants:    [VariantSchema],              // varian produk
  stock:       { type: Number, default: 0 },
  description: { type: String },
}, {
  timestamps: true,
});

ProductSchema.index({ name: 1 });

const Product = mongoose.model('Product', ProductSchema);

export default Product;