const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');

const routes = require('./routes');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
// Allow multiple origins
const allowedOrigins = [
  'http://localhost:5173',  // Vite dev server
  'http://localhost:3000',  // React dev server
  'https://rai-royals-code-frontend-msay.vercel.app', // Production Vercel
];

app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (mobile apps, curl, etc.)
    if (!origin) return callback(null, true);

    if (allowedOrigins.indexOf(origin) === -1) {
      return callback(null, true); // Allow all for now, restrict later
    }
    return callback(null, true);
  },
  credentials: true
}));
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Database Connection
mongoose.connect(process.env.MONGODB_URI, {
  serverSelectionTimeoutMS: 5000, // Fail faster if not connected
})
  .then(() => console.log('✅ MongoDB connected successfully'))
  .catch(err => {
    console.error('❌ MongoDB connection error:');
    console.error(err.message);
  });

// Routes
app.use('/api', routes);

// updated server 

// Health Check Endpoint (Moved to root level)
app.get('/health', (req, res) => {
  const states = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  res.json({
    status: 'online',
    database: states[mongoose.connection.readyState] || 'unknown',
    mongoose_version: mongoose.version,
    timestamp: new Date().toISOString(),
    env_keys: Object.keys(process.env).filter(k => k.includes('MONGO') || k.includes('PORT'))
  });
});

app.get('/', (req, res) => {
  res.send('✅ RaiRoyalsCode Management API is live and listening...');
});

// Start Server
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
