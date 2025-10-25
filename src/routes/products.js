import express from 'express';
import auth from '../middleware/auth.js';
import Product from '../models/Product.js';

const router = express.Router();

// GET /api/products → list semua produk
router.get('/', async (req, res) => {
  try {
    const products = await Product.find();
    console.log(`📦 Found ${products.length} products`);
    res.json(products);
  } catch (err) {
    console.error('❌ Error fetching products:', err);
    res.status(500).json({ message: err.message });
  }
});

// GET /api/products/:id → detail produk
router.get('/:id', async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      console.warn(`⚠️ Product not found: ${req.params.id}`);
      return res.status(404).json({ message: 'Produk tidak ditemukan' });
    }
    console.log(`✅ Product found: ${product.name}`);
    res.json(product);
  } catch (err) {
    console.error('❌ Error fetching product:', err);
    res.status(500).json({ message: err.message });
  }
});

// POST /api/products → tambah produk (admin)
router.post('/', auth, async (req, res) => {
  const { name, images, variants, stock, description } = req.body;
  const newProduct = new Product({ name, images, variants, stock, description });
  try {
    const saved = await newProduct.save();
    console.log(`✅ Product created: ${saved.name}`);
    res.status(201).json(saved);
  } catch (err) {
    console.error('❌ Error creating product:', err);
    res.status(400).json({ message: err.message });
  }
});

// PUT /api/products/:id → update produk (admin)
router.put('/:id', auth, async (req, res) => {
  try {
    const updated = await Product.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );
    if (!updated) {
      console.warn(`⚠️ Product not found for update: ${req.params.id}`);
      return res.status(404).json({ message: 'Produk tidak ditemukan' });
    }
    console.log(`✅ Product updated: ${updated.name}`);
    res.json(updated);
  } catch (err) {
    console.error('❌ Error updating product:', err);
    res.status(400).json({ message: err.message });
  }
});

// DELETE /api/products/:id → hapus produk (admin)
router.delete('/:id', auth, async (req, res) => {
  try {
    const removed = await Product.findByIdAndDelete(req.params.id);
    if (!removed) {
      console.warn(`⚠️ Product not found for deletion: ${req.params.id}`);
      return res.status(404).json({ message: 'Produk tidak ditemukan' });
    }
    console.log(`✅ Product deleted: ${removed.name}`);
    res.json({ message: 'Produk berhasil dihapus' });
  } catch (err) {
    console.error('❌ Error deleting product:', err);
    res.status(500).json({ message: err.message });
  }
});

// POST /api/products/:id/reduce-stock → kurangi stok produk ketika ditambah ke keranjang
router.post('/:id/reduce-stock', async (req, res) => {
  try {
    const { quantity = 1 } = req.body;
    const productId = req.params.id;
    
    console.log(`📉 Reducing stock for product ${productId} by ${quantity}`);
    
    const product = await Product.findById(productId);
    
    if (!product) {
      console.warn(`⚠️ Product not found for stock reduction: ${productId}`);
      return res.status(404).json({ message: 'Produk tidak ditemukan' });
    }
    
    console.log(`📦 Current stock: ${product.stock}`);
    
    // Check if stock is sufficient
    if (product.stock < quantity) {
      console.warn(`⚠️ Insufficient stock: requested ${quantity}, available ${product.stock}`);
      return res.status(400).json({ 
        message: 'Stok tidak mencukupi',
        availableStock: product.stock,
        requestedQuantity: quantity
      });
    }
    
    // Reduce stock
    const previousStock = product.stock;
    product.stock -= quantity;
    await product.save();
    
    console.log(`✅ Stock reduced from ${previousStock} to ${product.stock}`);
    
    res.json({ 
      message: 'Stok berhasil dikurangi',
      product: product,
      reducedBy: quantity,
      previousStock: previousStock,
      newStock: product.stock
    });
    
  } catch (err) {
    console.error('❌ Error reducing stock:', err);
    res.status(500).json({ message: err.message, error: err.toString() });
  }
});

// POST /api/products/:id/increase-stock → tambah stok produk (untuk admin atau ketika item dihapus dari keranjang)
router.post('/:id/increase-stock', async (req, res) => {
  try {
    const { quantity = 1 } = req.body;
    const productId = req.params.id;
    
    console.log(`📈 Increasing stock for product ${productId} by ${quantity}`);
    
    const product = await Product.findById(productId);
    
    if (!product) {
      console.warn(`⚠️ Product not found for stock increase: ${productId}`);
      return res.status(404).json({ message: 'Produk tidak ditemukan' });
    }
    
    // Increase stock
    const previousStock = product.stock;
    product.stock += quantity;
    await product.save();
    
    console.log(`✅ Stock increased from ${previousStock} to ${product.stock}`);
    
    res.json({ 
      message: 'Stok berhasil ditambah',
      product: product,
      increasedBy: quantity,
      previousStock: previousStock,
      newStock: product.stock
    });
    
  } catch (err) {
    console.error('❌ Error increasing stock:', err);
    res.status(500).json({ message: err.message });
  }
});

// GET /api/products/:id/check-stock → cek ketersediaan stok
router.get('/:id/check-stock', async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    
    if (!product) {
      console.warn(`⚠️ Product not found for stock check: ${req.params.id}`);
      return res.status(404).json({ message: 'Produk tidak ditemukan' });
    }
    
    const stockStatus = {
      productId: product._id,
      productName: product.name,
      currentStock: product.stock,
      isAvailable: product.stock > 0,
      isLowStock: product.stock <= 5 && product.stock > 0,
      isOutOfStock: product.stock <= 0
    };
    
    console.log(`📊 Stock status for ${product.name}:`, stockStatus);
    
    res.json(stockStatus);
    
  } catch (err) {
    console.error('❌ Error checking stock:', err);
    res.status(500).json({ message: err.message });
  }
});

// Debug endpoint to get all products with detailed info
router.get('/debug/all', async (req, res) => {
  try {
    const products = await Product.find();
    const debugInfo = products.map(p => ({
      id: p._id,
      name: p.name,
      stock: p.stock,
      variants: p.variants?.length || 0,
      hasImages: p.images?.length > 0
    }));
    
    console.log('🔍 Debug - All products:', debugInfo);
    res.json({
      totalProducts: products.length,
      products: debugInfo,
      rawProducts: products
    });
  } catch (err) {
    console.error('❌ Error in debug endpoint:', err);
    res.status(500).json({ message: err.message });
  }
});

export default router;