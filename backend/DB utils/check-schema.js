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

async function checkTableSchema(tableName, displayName = null) {
    const client = await pool.connect();
    try {
        console.log(`\n=== ${displayName || tableName} Schema ===`);
        const res = await client.query(`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = $1
      ORDER BY ordinal_position
    `, [tableName]);
        res.rows.forEach(row =>
            console.log(
                `  ${row.column_name}: ${row.data_type} (${row.is_nullable === 'YES' ? 'nullable' : 'not null'})`
            )
        );
    } finally {
        client.release();
    }
}

async function main() {
    try {
        await checkTableSchema('inventorybatches', 'InventoryBatches');
        await checkTableSchema('inventoryitems', 'InventoryItems');
        await checkTableSchema('globalunits', 'GlobalUnits');
        await checkTableSchema('stockinlineitems', 'StockInLineItems');
    } finally {
        await pool.end();
    }
}

main().catch(console.error);
