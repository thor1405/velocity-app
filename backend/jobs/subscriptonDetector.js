const cron = require('node-cron');
const Transaction = require('../models/Transaction');

// Run every midnight
cron.schedule('0 0 * * *', async () => {
  console.log('🔍 Running Background Ghost Subscription Detector...');
  
  // Basic Algorithm: Find expenses with identical merchants and amounts occurring across months
  const analytics = await Transaction.aggregate([
    { $match: { type: 'expense', isSubscription: false } },
    { $group: {
        _id: { householdId: '$householdId', merchant: '$merchant', amount: '$amount' },
        count: { $sum: 1 }
    }},
    { $match: { count: { $gte: 3 } } } // Appeared at least 3 times statically
  ]);

  for (let item of analytics) {
    // Flag these transactions automatically as highly probable subscriptions
    await Transaction.updateMany(
      { householdId: item._id.householdId, merchant: item._id.merchant, amount: item._id.amount },
      { $set: { isSubscription: true } }
    );
  }
  console.log('✅ Background Scan Completed.');
});