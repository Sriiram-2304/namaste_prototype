const { Pool } = require('pg');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const pool = new Pool({
  user: process.env.DB_USER || 'postgres',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'invexis_db',
  password: process.env.DB_PASSWORD || 'root',
  port: process.env.DB_PORT || 5432,
});

async function fixDatabase() {
  let client;
  
  try {
    client = await pool.connect();
    console.log('🔧 Starting database fix...');

    // Add missing is_active columns
    const alterQueries = [
      {
        table: 'InventoryItems',
        query: `ALTER TABLE InventoryItems ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE`
      },
      {
        table: 'InventoryBatches', 
        query: `ALTER TABLE InventoryBatches ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE`
      },
      {
        table: 'InventoryCategories',
        query: `ALTER TABLE InventoryCategories ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE`
      },
      {
        table: 'WastageReasons',
        query: `ALTER TABLE WastageReasons ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE`
      }
    ];

    for (const { table, query } of alterQueries) {
      try {
        await client.query(query);
        console.log(`✅ Added is_active column to ${table}`);
      } catch (error) {
        if (error.code === '42701') {
          console.log(`ℹ️  Column is_active already exists in ${table}`);
        } else {
          console.error(`❌ Error adding column to ${table}:`, error.message);
        }
      }
    }

    // Update existing records to be active
    const updateQueries = [
      'UPDATE InventoryItems SET is_active = TRUE WHERE is_active IS NULL',
      'UPDATE InventoryBatches SET is_active = TRUE WHERE is_active IS NULL',
      'UPDATE InventoryCategories SET is_active = TRUE WHERE is_active IS NULL',
      'UPDATE WastageReasons SET is_active = TRUE WHERE is_active IS NULL'
    ];

    for (const query of updateQueries) {
      try {
        const result = await client.query(query);
        console.log(`✅ Updated ${result.rowCount} records`);
      } catch (error) {
        console.error('❌ Error updating records:', error.message);
      }
    }

    console.log('🎉 Database fix completed successfully!');

  } catch (error) {
    console.error('❌ Database fix failed:', error);
  } finally {
    if (client) client.release();
    await pool.end();
  }
}

fixDatabase();