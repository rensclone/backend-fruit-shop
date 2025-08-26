const mongoose = require('mongoose');

const AdminSettingSchema = new mongoose.Schema({
	_id: { type: String, default: 'admin' },
	passwordHash: { type: String, required: true },
	updatedAt: { type: Date, default: Date.now }
}, { collection: 'settings' });

module.exports = mongoose.model('AdminSetting', AdminSettingSchema);