import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const UserSchema = new mongoose.Schema({
  username:     { type: String, unique: true, required: true },
  passwordHash: { type: String, required: true },
});

// helper untuk verifikasi password
UserSchema.methods.checkPassword = function(password) {
  return bcrypt.compare(password, this.passwordHash);
};

const User = mongoose.model('User', UserSchema);

export default User;