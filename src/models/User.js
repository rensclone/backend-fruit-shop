const mongoose = require('mongoose');
const bcrypt   = require('bcryptjs');

const UserSchema = new mongoose.Schema({
  username:     { type: String, unique: true, required: true },
  passwordHash: { type: String, required: true }
});

// helper untuk verifikasi password
UserSchema.methods.checkPassword = function(password) {
  return bcrypt.compare(password, this.passwordHash);
};

module.exports = mongoose.model('User', UserSchema);