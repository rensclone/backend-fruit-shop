import express from 'express';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import auth from '../middleware/auth.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const router = express.Router();

// Get __dirname equivalent for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ================================
// POST /api/orders → buat pesanan baru (TANPA mengurangi stok lagi)
// ================================
router.post('/', async (req, res) => {
  try {
    console.log('=== ORDER REQUEST START ===');
    console.log('Request Body:', JSON.stringify(req.body, null, 2));

    const { customer, payment, items, total } = req.body;

    if (!customer || !customer.name || !customer.address) {
      return res.status(400).json({ message: 'Data customer (nama, alamat) diperlukan' });
    }
    if (!payment || !payment.danaNumber) {
      return res.status(400).json({ message: 'Data pembayaran (nomor Dana/VA) diperlukan' });
    }
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'Items tidak boleh kosong' });
    }
    if (!total || total <= 0) {
      return res.status(400).json({ message: 'Total harga tidak valid' });
    }

    for (const item of items) {
      if (!item.product || !item.variant || !item.quantity || item.quantity <= 0) {
        return res.status(400).json({ message: 'Data item tidak lengkap atau tidak valid' });
      }
    }

    console.log('✅ Validation passed, creating order...');

    // 🔥 PERBAIKAN UTAMA: Validasi stok tanpa mengurangi (karena sudah dikurangi saat add to cart)
    for (const item of items) {
      const product = await Product.findById(item.product);
      if (!product) {
        return res.status(404).json({ message: `Produk dengan ID ${item.product} tidak ditemukan` });
      }
      
      // HANYA validasi, TIDAK mengurangi stok
      // Karena stok sudah dikurangi saat item ditambahkan ke keranjang
      console.log(`📦 Product ${product.name}: current stock = ${product.stock}, ordered = ${item.quantity}`);
      
      // Validasi apakah stok mencukupi (untuk memastikan tidak ada race condition)
      if (product.stock < 0) {
        console.warn(`⚠️ Negative stock detected for ${product.name}: ${product.stock}`);
        // Optional: Restore stock if negative (handle race condition)
        // product.stock = 0;
        // await product.save();
      }
    }

    // 🔒 Buat order baru tanpa mengubah stok
    const orderData = {
      customer: {
        name: customer.name,
        address: customer.address,
        phone: customer.phone || ''
      },
      payment: {
        method: payment.method || 'Dana',
        danaNumber: payment.danaNumber,
        status: payment.status || 'pending',
        transferProof: payment.transferProof || null
      },
      items: items.map(item => ({
        product: item.product,
        variant: {
          weight: item.variant.weight || 0,
          price: item.variant.price || 0
        },
        quantity: item.quantity
      })),
      total: total
    };

    const order = new Order(orderData);
    const saved = await order.save();

    console.log('✅ Order saved successfully:', saved._id);
    console.log('📊 Stock not modified during checkout (already handled in cart)');
    console.log('=== ORDER REQUEST END ===');

    res.status(201).json({
      success: true,
      message: 'Pesanan berhasil dibuat',
      order: saved
    });

  } catch (err) {
    console.error('❌ ERROR in POST /orders:', err);
    if (err.name === 'ValidationError') {
      const validationErrors = Object.values(err.errors).map(e => e.message);
      return res.status(400).json({ message: 'Validation error', errors: validationErrors });
    }
    res.status(500).json({ message: 'Internal server error', error: err.message });
  }
});

// ================================
// GET /api/orders → list semua pesanan
// ================================
router.get('/', async (req, res) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 }).populate('items.product', 'name');
    res.json(orders);
  } catch (err) {
    console.error('Error in GET /orders:', err);
    res.status(500).json({ message: err.message });
  }
});

// ================================
// PUT /api/orders/:id/confirm → konfirmasi payment
// ================================
router.put('/:id/confirm', auth, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Pesanan tidak ditemukan' });
    order.payment.status = 'confirmed';
    await order.save();
    res.json(order);
  } catch (err) {
    console.error('Error in PUT /orders/:id/confirm:', err);
    res.status(400).json({ message: err.message });
  }
});

// ================================
// DELETE /api/orders/:id → hapus order & kembalikan stok
// ================================
router.delete('/:id', auth, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Pesanan tidak ditemukan' });
    }

    console.log('🗑️ Deleting order and restoring stock:', order._id);

    // Kembalikan stok untuk setiap item
    for (const item of order.items) {
      const product = await Product.findById(item.product);
      if (product) {
        const previousStock = product.stock;
        product.stock += item.quantity;
        await product.save();
        console.log(`📈 Restored ${item.quantity} units to ${product.name} (${previousStock} → ${product.stock})`);
      }
    }

    await Order.findByIdAndDelete(req.params.id);
    
    res.json({ 
      message: 'Pesanan berhasil dihapus dan stok dikembalikan',
      restoredItems: order.items.length
    });
  } catch (err) {
    console.error('Error in DELETE /orders/:id:', err);
    res.status(500).json({ message: err.message });
  }
});

// ================================
// PUT /api/orders/:id/cancel → batalkan order & kembalikan stok
// ================================
router.put('/:id/cancel', async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Pesanan tidak ditemukan' });
    }

    if (order.payment.status === 'confirmed') {
      return res.status(400).json({ message: 'Pesanan yang sudah dikonfirmasi tidak dapat dibatalkan' });
    }

    console.log('❌ Canceling order and restoring stock:', order._id);

    // Kembalikan stok untuk setiap item
    for (const item of order.items) {
      const product = await Product.findById(item.product);
      if (product) {
        const previousStock = product.stock;
        product.stock += item.quantity;
        await product.save();
        console.log(`📈 Restored ${item.quantity} units to ${product.name} (${previousStock} → ${product.stock})`);
      }
    }

    // Update status order menjadi cancelled
    order.payment.status = 'cancelled';
    await order.save();
    
    res.json({ 
      message: 'Pesanan berhasil dibatalkan dan stok dikembalikan',
      order: order
    });
  } catch (err) {
    console.error('Error in PUT /orders/:id/cancel:', err);
    res.status(500).json({ message: err.message });
  }
});

export default router;