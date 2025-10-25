require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// Connect to MongoDB (pastikan MONGO_URI ada di .env)
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('✅ MongoDB connected');
  } catch (err) {
    console.error('❌ MongoDB connection error:', err.message);
    process.exit(1);
  }
};

// Schema untuk AdminSetting
const AdminSettingSchema = new mongoose.Schema({
  _id: { type: String, default: 'admin' },
  passwordHash: { type: String, required: true },
  updatedAt: { type: Date, default: Date.now }
}, { collection: 'settings' });

const AdminSetting = mongoose.model('AdminSetting', AdminSettingSchema);

const debugPassword = async () => {
  await connectDB();
  
  console.log('\n=== DEBUG PASSWORD ===');
  
  // 1. Cek environment variable
  console.log('1. Environment variable ADMIN_PASSWORD:', process.env.ADMIN_PASSWORD || 'tidak ada (akan pakai default "admin123")');
  
  // 2. Cek password yang tersimpan di database
  try {
    const doc = await AdminSetting.findById('admin');
    if (doc) {
      console.log('2. Password hash ditemukan di database:', doc.passwordHash);
      console.log('   Created/Updated at:', doc.updatedAt);
      
      // 3. Test beberapa kemungkinan password
      const testPasswords = [
        'admin123',
        'Admin123', 
        process.env.ADMIN_PASSWORD,
        'admin',
        'password',
        'admin1234'
      ].filter(Boolean); // hapus yang undefined
      
      console.log('\n3. Testing passwords...');
      for (const testPwd of testPasswords) {
        const isMatch = await bcrypt.compare(testPwd, doc.passwordHash);
        console.log(`   "${testPwd}" : ${isMatch ? '✅ BENAR' : '❌ salah'}`);
      }
      
    } else {
      console.log('2. ❌ Tidak ada document admin di database');
      console.log('   Aplikasi akan membuat password default saat first run');
      
      // Simulasi password default yang akan dibuat
      const defaultPassword = process.env.ADMIN_PASSWORD || 'admin123';
      console.log(`   Password default yang akan dibuat: "${defaultPassword}"`);
    }
    
  } catch (err) {
    console.error('❌ Error:', err.message);
  }
  
  mongoose.disconnect();
};

// 4. Fungsi untuk reset password (jika diperlukan)
const resetPassword = async (newPassword = 'admin123') => {
  await connectDB();
  
  console.log(`\n=== RESET PASSWORD ke "${newPassword}" ===`);
  
  try {
    const hash = await bcrypt.hash(newPassword, 10);
    const doc = await AdminSetting.findByIdAndUpdate(
      'admin',
      { passwordHash: hash, updatedAt: new Date() },
      { upsert: true, new: true }
    );
    
    console.log('✅ Password berhasil direset');
    console.log('Document:', doc);
    
  } catch (err) {
    console.error('❌ Error reset password:', err.message);
  }
  
  mongoose.disconnect();
};

// Jalankan debug
if (process.argv[2] === 'reset') {
  const newPassword = process.argv[3] || 'admin123';
  resetPassword(newPassword);
} else {
  debugPassword();
}

console.log('\n=== CARA PAKAI ===');
console.log('node debug-password.js          # untuk debug password');
console.log('node debug-password.js reset    # untuk reset ke "admin123"');
console.log('node debug-password.js reset mypassword  # untuk reset ke "mypassword"');