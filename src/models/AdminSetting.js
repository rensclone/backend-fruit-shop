import mongoose from 'mongoose';

const AdminSettingSchema = new mongoose.Schema({
  _id: { type: String, default: 'admin' },
  passwordHash: { type: String, required: true },
  updatedAt: { type: Date, default: Date.now },
}, { collection: 'settings' });

const AdminSetting = mongoose.model('AdminSetting', AdminSettingSchema);

export default AdminSetting;