const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
require('dotenv').config();

const stockInRoutes = require('./routes/stockIn');
const inventoryRoutes = require('./routes/inventory');
const ocrRoutes = require('./routes/ocr');
const menuRoutes = require('./routes/menu');
const wastageRoutes = require('./routes/wastage');
const usersRoutes = require('./routes/users');
const healthRoutes = require('./routes/health');
const usageRoutes = require('./routes/usage');
const authRoutes = require('./routes/auth');
const { testConnection } = require('./config/database');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(helmet());
// Enhanced CORS configuration for mobile access
const corsOptions = {
  origin: function (origin, callback) {
    // Allow requests with no origin (mobile apps, curl, etc.)
    if (!origin) return callback(null, true);

    // Allow localhost and local network IPs
    const allowedOrigins = [
      'http://localhost:3000',
      'http://127.0.0.1:3000',
      process.env.FRONTEND_URL
    ];

    // Allow any local network IP (192.168.x.x, 10.x.x.x, etc.)
    const localNetworkRegex = /^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+):\d+$/;

    if (allowedOrigins.includes(origin) || localNetworkRegex.test(origin)) {
      callback(null, true);
    } else {
      console.log('CORS blocked origin:', origin);
      callback(null, true); // Allow all origins in development
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Cache-Control']
};

app.use(cors(corsOptions));

// Add Cross-Origin-Resource-Policy header to all responses
app.use((req, res, next) => {
  res.header('Cross-Origin-Resource-Policy', 'cross-origin');
  next();
});

// Minimal logging - only log OCR requests
app.use('/api/ocr', (req, res, next) => {
  console.log(`OCR ${req.method} request triggered`);
  next();
});
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Serve static files from uploads directory with CORS headers
app.use('/uploads', (req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  res.header('Cross-Origin-Resource-Policy', 'cross-origin');
  next();
}, express.static('uploads'));

// Serve static files from images directory with CORS headers
app.use('/images', (req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  res.header('Cross-Origin-Resource-Policy', 'cross-origin');
  next();
}, express.static('images'));

// Routes
app.use('/api/stock-in', stockInRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/ocr', ocrRoutes);
app.use('/api/menu', menuRoutes);
app.use('/api/wastage', wastageRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/health', healthRoutes);
app.use('/api/usage', usageRoutes);
app.use('/api/auth', authRoutes);

// Health check endpoint
app.get('/api/health', async (req, res) => {
  try {
    const { validateConnection, getDatabaseStats } = require('./utils/dbUtils');

    const isDbConnected = await validateConnection();
    const dbStats = isDbConnected ? await getDatabaseStats() : null;

    const healthStatus = {
      status: isDbConnected ? 'OK' : 'DEGRADED',
      message: isDbConnected ? 'Server and database are running' : 'Server running but database connection failed',
      timestamp: new Date().toISOString(),
      database: {
        connected: isDbConnected,
        stats: dbStats
      },
      environment: process.env.NODE_ENV || 'development',
      uptime: process.uptime()
    };

    res.status(isDbConnected ? 200 : 503).json(healthStatus);
  } catch (error) {
    console.error('Health check error:', error);
    res.status(500).json({
      status: 'ERROR',
      message: 'Health check failed',
      timestamp: new Date().toISOString(),
      error: error.message
    });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);

  // Handle different types of errors
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      error: 'Validation Error',
      details: err.message
    });
  }

  if (err.code === '23505') { // PostgreSQL unique constraint violation
    return res.status(409).json({
      success: false,
      error: 'Duplicate entry',
      details: 'A record with this information already exists'
    });
  }

  if (err.code === '23503') { // PostgreSQL foreign key violation
    return res.status(400).json({
      success: false,
      error: 'Invalid reference',
      details: 'Referenced record does not exist'
    });
  }

  // Default error response
  res.status(err.status || 500).json({
    success: false,
    error: err.message || 'Internal Server Error',
    status: err.status || 500,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    error: 'Route not found',
    path: req.originalUrl
  });
});

// Start server
const startServer = async () => {
  try {
    await testConnection();
    console.log('✅ Database connection established');

    // Auto-update frontend .env with current IP
    const { updateFrontendEnv } = require('../scripts/update-frontend-ip');
    updateFrontendEnv();

    app.listen(PORT, '0.0.0.0', () => {
      console.log(`🚀 Server running on http://0.0.0.0:${PORT}`);
      console.log(`📊 Environment: ${process.env.NODE_ENV || 'development'}`);

      // Show connection info
      console.log(`🌐 Frontend configured for: http://localhost:${PORT}`);
      console.log(`📱 For mobile access, update frontend/.env to use your computer's IP`);
      
      // Get local IP address for mobile access (informational only)
      const { getBestNetworkIP, getAllNetworkIPs } = require('../utils/networkUtils');
      const localIP = getBestNetworkIP();
      const allIPs = getAllNetworkIPs();

      if (localIP) {
        console.log(`💡 Your computer's IP: ${localIP} (for mobile testing)`);

        // Show all available IPs for debugging
        if (allIPs.length > 1) {
          console.log(`🔍 Available network interfaces:`);
          allIPs.forEach(ip => console.log(`   ${ip.name}: ${ip.address}`));
        }
      } else {
        console.log('⚠️ No network interface found for mobile access');
      }
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
};

startServer();