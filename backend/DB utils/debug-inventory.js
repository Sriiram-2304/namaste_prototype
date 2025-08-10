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

async function debugInventory() {
  const client = await pool.connect();
  try {
    console.log('=== Sample Inventory Items ===');
    const result = await client.query(`
      SELECT 
        ii.item_id,
        ii.name,
        ii.reorder_point,
        ii.safety_stock,
        SUM(ib.quantity) as total_quantity,
        CASE 
          WHEN SUM(ib.quantity) <= COALESCE(ii.reorder_point, 0) THEN 'low'
          WHEN SUM(ib.quantity) <= COALESCE(ii.safety_stock, 0) THEN 'medium'
          ELSE 'adequate'
        END as calculated_stock_level
      FROM InventoryItems ii
      LEFT JOIN InventoryBatches ib ON ii.item_id = ib.item_id AND ib.is_active = true
      WHERE ii.is_active = true
      GROUP BY ii.item_id, ii.name, ii.reorder_point, ii.safety_stock
      LIMIT 5
    `);
    
    result.rows.forEach(row => {
      console.log(`Item: ${row.name}`);
      console.log(`  Total Quantity: ${row.total_quantity || 0}`);
      console.log(`  Reorder Point: ${row.reorder_point || 'NULL'}`);
      console.log(`  Safety Stock: ${row.safety_stock || 'NULL'}`);
      console.log(`  Calculated Stock Level: ${row.calculated_stock_level}`);
      console.log('---');
    });
  } finally {
    client.release();
    await pool.end();
  }
}

debugInventory().catch(console.error);