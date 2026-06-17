const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    // Looks for the MONGO_URI string you put inside your backend .env file
    await mongoose.connect(process.env.MONGO_URI);
    console.log('🚀 MongoDB Connected Successfully');
  } catch (err) {
    console.error('❌ MongoDB Connection Failed:', err.message);
    process.exit(1);
  }
};

module.exports = connectDB;