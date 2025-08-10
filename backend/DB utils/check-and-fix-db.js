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

async function checkAndFixDatabase() {
    let client;

    try {
        client = await pool.connect();
        console.log('🔍 Checking database schema...');

        // Check what tables exist
        const tablesQuery = `
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
      ORDER BY table_name
    `;
        const tables = await client.query(tablesQuery);
        console.log('📋 Existing tables:', tables.rows.map(r => r.table_name));

        // Check what columns exist in InventoryItems
        const columnsQuery = `
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = 'inventoryitems'
      ORDER BY column_name
    `;
        const columns = await client.query(columnsQuery);
        console.log('📋 InventoryItems columns:', columns.rows);

        // Check if is_active column exists
        const hasIsActive = columns.rows.some(col => col.column_name === 'is_active');
        console.log('🔍 Has is_active column:', hasIsActive);

        if (!hasIsActive) {
            console.log('➕ Adding is_active column to InventoryItems...');
            await client.query('ALTER TABLE InventoryItems ADD COLUMN is_active BOOLEAN DEFAULT TRUE');
            await client.query('UPDATE InventoryItems SET is_active = TRUE WHERE is_active IS NULL');
            console.log('✅ Added is_active column');
        }

        // Check InventoryBatches columns
        const batchColumnsQuery = `
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = 'inventorybatches'
      ORDER BY column_name
    `;
        const batchColumns = await client.query(batchColumnsQuery);
        console.log('📋 InventoryBatches columns:', batchColumns.rows);

        const batchHasIsActive = batchColumns.rows.some(col => col.column_name === 'is_active');
        if (!batchHasIsActive) {
            console.log('➕ Adding is_active column to InventoryBatches...');
            await client.query('ALTER TABLE InventoryBatches ADD COLUMN is_active BOOLEAN DEFAULT TRUE');
            await client.query('UPDATE InventoryBatches SET is_active = TRUE WHERE is_active IS NULL');
            console.log('✅ Added is_active column to InventoryBatches');
        }

        console.log('🎉 Database schema check completed!');

    } catch (error) {
        console.error('❌ Database check failed:', error);
    } finally {
        if (client) client.release();
        await pool.end();
    }
}

// Run if called directly
if (require.main === module) {
    checkAndFixDatabase();
}

module.exports = { checkAndFixDatabase };