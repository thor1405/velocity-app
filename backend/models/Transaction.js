const mongoose = require('mongoose');

const TransactionSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  title: { type: String, required: true },
  amount: { type: Number, required: true }, 
  amountInUSD: { type: Number, required: true }, 
  currency: { type: String, default: 'USD' },
  exchangeRate: { type: Number, default: 1 },
  type: { type: String, enum: ['income', 'expense'], required: true },
  category: { type: String, required: true },
  date: { type: Date, required: true },
  // CRITICAL ARCHIVE INFRASTRUCTURE
  isDeleted: { type: Boolean, default: false } // <--- Add this flag right here
}, { timestamps: true });

module.exports = mongoose.model('Transaction', TransactionSchema);