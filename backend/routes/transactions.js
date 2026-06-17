const express = require('express');
const router = express.Router();
const Transaction = require('../models/Transaction');
const axios = require('axios');

const getExchangeRateToUSD = async (fromCurrency) => {
  if (!fromCurrency || fromCurrency === 'USD') return 1;
  try {
    const response = await axios.get('https://open.er-api.com/v6/latest/USD');
    const rates = response.data.rates;
    if (rates && rates[fromCurrency]) {
      return 1 / rates[fromCurrency];
    }
    return 1;
  } catch (err) {
    console.error("Exchange Rate API failure, falling back to 1:", err.message);
    return 1;
  }
};

// @desc    Get active transactions (Handles legacy documents gracefully)
// @route   GET /api/transactions
router.get('/', async (req, res) => {
  try {
    const { userId } = req.query;
    if (!userId) return res.status(400).json({ error: "Missing userId" });

    // FIX: Using $ne (not equal) ensures that legacy documents without the 'isDeleted' field are safely retrieved!
    const transactions = await Transaction.find({ 
      userId, 
      isDeleted: { $ne: true } 
    }).sort({ date: -1 });
    
    res.status(200).json(transactions);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// @desc    Get aggregated data filtered to exclude soft-deleted trash
// @route   GET /api/transactions/analytics
router.get('/analytics', async (req, res) => {
  try {
    const { userId } = req.query;
    if (!userId) return res.status(400).json({ error: "Missing userId" });

    const analytics = await Transaction.aggregate([
      // FIX: Filter out deleted documents so the chart data remains clean
      { $match: { userId: userId, isDeleted: { $ne: true } } },
      {
        $group: {
          _id: { $dateToString: { format: "%b", date: "$date" } },
          Income: {
            $sum: { $cond: [{ $eq: ["$type", "income"] }, "$amountInUSD", 0] }
          },
          Expenses: {
            $sum: { $cond: [{ $eq: ["$type", "expense"] }, "$amountInUSD", 0] }
          },
          rawDate: { $first: "$date" }
        }
      },
      { $sort: { rawDate: 1 } },
      {
        $project: {
          _id: 0,
          name: "$_id",
          Income: { $round: ["$Income", 2] },
          Expenses: { $round: ["$Expenses", 2] },
          Net: { $round: [{ $subtract: ["$Income", "$Expenses"] }, 2] }
        }
      }
    ]);

    res.status(200).json(analytics);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// @desc    Scan transaction patterns and detect recurring active subscriptions
// @route   GET /api/transactions/subscriptions
router.get('/subscriptions', async (req, res) => {
  try {
    const { userId } = req.query;
    if (!userId) return res.status(400).json({ error: "Missing userId" });

    const subscriptions = await Transaction.aggregate([
      // FIX: Ensure soft-deleted items aren't picked up as active patterns
      { $match: { userId: userId, type: 'expense', isDeleted: { $ne: true } } },
      {
        $group: {
          _id: { $toLower: "$title" },
          title: { $first: "$title" },
          amount: { $first: "$amount" },
          category: { $first: "$category" },
          totalOccurrences: { $sum: 1 },
          lastOccurrence: { $max: "$date" } 
        }
      },
      { $match: { totalOccurrences: { $gte: 2 } } }
    ]);

    res.status(200).json(subscriptions);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// @desc    Add new transaction input row
// @route   POST /api/transactions
router.post('/', async (req, res) => {
  try {
    const { userId, title, amount, type, category, date, currency } = req.body;
    
    const chosenCurrency = currency || 'USD';
    const rate = await getExchangeRateToUSD(chosenCurrency);
    const convertedUSD = parseFloat(amount) * rate;

    const newTransaction = new Transaction({
      userId,
      title,
      amount: parseFloat(amount),
      amountInUSD: convertedUSD,
      currency: chosenCurrency,
      exchangeRate: rate,
      type,
      category,
      isDeleted: false, // Explicitly set structural anchor for fresh writes
      date: date ? new Date(date) : new Date()
    });

    const savedTransaction = await newTransaction.save();
    res.status(201).json(savedTransaction);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// @desc    Fetch only archived/soft-deleted items
// @route   GET /api/transactions/archived
router.get('/archived', async (req, res) => {
  try {
    const { userId } = req.query;
    if (!userId) return res.status(400).json({ error: "Missing userId" });

    const garbage = await Transaction.find({ userId, isDeleted: true }).sort({ updatedAt: -1 });
    res.status(200).json(garbage);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// @desc    Restore an item back to safety
// @route   PATCH /api/transactions/:id/restore
router.patch('/:id/restore', async (req, res) => {
  try {
    const { id } = req.params;
    const restoredTx = await Transaction.findByIdAndUpdate(
      id, 
      { isDeleted: false }, 
      { new: true }
    );
    if (!restoredTx) return res.status(404).json({ error: "Node not found" });
    res.status(200).json({ message: "Transaction revived perfectly!", restoredTx });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// @desc    Soft-delete an item (Move to Archive Bin)
// @route   DELETE /api/transactions/:id
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const softDeletedTx = await Transaction.findByIdAndUpdate(
      id, 
      { isDeleted: true }, 
      { new: true }
    );
    if (!softDeletedTx) return res.status(404).json({ error: "Node not found" });
    res.status(200).json({ message: "Transaction soft-deleted successfully", softDeletedTx });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/purge-all', async (req, res) => {
  // Gracefully handles reading from both query parameters or request body
  const userId = req.query.userId || req.body.userId;
  
  if (!userId) {
    return res.status(400).json({ error: "Identity validation missing. userId is required." });
  }

  try {
    // Looks for transactions belonging to this user that are marked as soft-deleted (isArchived: true)
    const result = await Transaction.deleteMany({ userId: userId, isArchived: true });
    
    console.log(`Vault purge complete. Cleared ${result.deletedCount} items for user ${userId}`);
    
    return res.status(200).json({ 
      message: "Vault cleared entirely.", 
      deletedCount: result.deletedCount 
    });
  } catch (err) {
    console.error("Bulk clearing dropped:", err);
    return res.status(500).json({ error: "Database bulk clearing failure: " + err.message });
  }
});

// ==========================================
// 2. PURGE AN INDIVIDUAL TRANSACTION
// ==========================================
router.delete('/:id/purge', async (req, res) => {
  try {
    const deletedTransaction = await Transaction.findByIdAndDelete(req.params.id);
    if (!deletedTransaction) {
      return res.status(404).json({ error: "Transaction instance not found." });
    }
    return res.status(200).json({ message: "Record cleanly wiped from database cluster." });
  } catch (err) {
    return res.status(500).json({ error: "Purge sequence failure: " + err.message });
  }
});
module.exports = router;