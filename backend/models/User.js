const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, unique: true, required: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['Primary', 'Partner', 'Advisor'], default: 'Primary' },
  householdId: { type: mongoose.Schema.Types.ObjectId, ref: 'Household' }
});

module.exports = mongoose.model('User', UserSchema);