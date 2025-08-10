const { Pool } = require('pg');
require('dotenv').config();

// Check if DATABASE_URL is set
if (!process.env.DATABASE_URL) {
  console.error('❌ DATABASE_URL environment variable is not set!');
  console.log('Please set DATABASE_URL in your .env file with your Neon connection string');
  console.log('Current working directory:', process.cwd());
  console.log('Looking for .env file at:', require('path').join(process.cwd(), '.env'));
  process.exit(1);
}

// Parse the connection string to handle SSL properly
const connectionConfig = {
  connectionString: process.env.DATABASE_URL,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
};

// Add SSL configuration for Neon
if (process.env.DATABASE_URL.includes('neon.tech')) {
  connectionConfig.ssl = {
    rejectUnauthorized: false,
    require: true
  };
}

const pool = new Pool(connectionConfig);

// Handle pool errors
pool.on('error', (err) => {
  console.error('Unexpected error on idle client', err);
  process.exit(-1);
});

// Test database connection with retry logic
const testConnection = async (retries = 3) => {
  console.log('🔗 Testing database connection...');
  console.log('📍 Connection URL:', process.env.DATABASE_URL ? 'Set ✅' : 'Not set ❌');
  
  for (let i = 0; i < retries; i++) {
    try {
      console.log(`🔄 Connection attempt ${i + 1}/${retries}...`);
      const client = await pool.connect();
      const result = await client.query('SELECT NOW(), current_database(), current_user');
      client.release();
      
      console.log('✅ Database connection successful!');
      console.log(`📅 Connected at: ${result.rows[0].now}`);
      console.log(`🗄️ Database: ${result.rows[0].current_database}`);
      console.log(`👤 User: ${result.rows[0].current_user}`);
      return true;
    } catch (error) {
      console.error(`❌ Connection attempt ${i + 1} failed:`, error.message);
      
      // Provide specific error guidance
      if (error.message.includes('SSL')) {
        console.log('💡 SSL Error - This might be a Neon database SSL configuration issue');
      } else if (error.message.includes('authentication')) {
        console.log('💡 Authentication Error - Check your username/password in DATABASE_URL');
      } else if (error.message.includes('timeout')) {
        console.log('💡 Timeout Error - The database server might be slow to respond');
      }
      
      if (i === retries - 1) {
        throw new Error(`Failed to connect to database after ${retries} attempts: ${error.message}`);
      }
      
      const waitTime = 2000 * (i + 1);
      console.log(`⏳ Waiting ${waitTime}ms before retry...`);
      await new Promise(resolve => setTimeout(resolve, waitTime));
    }
  }
};

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('Shutting down gracefully...');
  await pool.end();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('Shutting down gracefully...');
  await pool.end();
  process.exit(0);
});

module.exports = { pool, testConnection };
