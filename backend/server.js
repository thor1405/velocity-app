require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');


const app = express();

// Connect to MongoDB
connectDB();

// Middleware
app.use(cors({
  origin: 'http://localhost:5173', // Points directly to your Vite web port
  credentials: true
}));
app.use(express.json());
// Link your new transaction analytics router path
app.use('/api/transactions', require('./routes/transactions'));

// Base Route Test
app.get('/', (req, res) => {
  res.send('Mega Finance API is running...');
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`📡 Server spinning on port ${PORT}`);
});

// Import your cron job automation here
require('./jobs/subscriptonDetector');