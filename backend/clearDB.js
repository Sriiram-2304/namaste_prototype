const { pool, testConnection } = require('./config/database');
require('dotenv').config();

class DatabaseCleaner {
    constructor() {
        this.pool = pool;
    }

    async connectToDatabase() {
        console.log('🔗 Testing database connection...');
        try {
            await testConnection();
            const client = await this.pool.connect();
            const result = await client.query('SELECT current_database()');
            console.log(`✅ Connected to database: ${result.rows[0].current_database}`);
            client.release();
            return true;
        } catch (error) {
            console.log(`ℹ️ Database connection failed: ${error.message}`);
            return false;
        }
    }

    async dropViews() {
        console.log('🗑️ Dropping views...');
        const viewQueries = [
            'DROP VIEW IF EXISTS StockInSummary CASCADE'
        ];

        for (const query of viewQueries) {
            try {
                await this.pool.query(query);
            } catch (error) {
                console.error('Error dropping view:', error.message);
            }
        }
        console.log('✅ Views dropped successfully');
    }

    async dropTables() {
        console.log('🗑️ Dropping tables...');
        
        // Drop tables in reverse order of creation to handle foreign key constraints
        const dropQueries = [
            'DROP TABLE IF EXISTS OCRProcessingLogs CASCADE',
            'DROP TABLE IF EXISTS ScannedImages CASCADE',
            'DROP TABLE IF EXISTS StockOutRecords CASCADE',
            'DROP TABLE IF EXISTS InventoryBatches CASCADE',
            'DROP TABLE IF EXISTS StockInLineItems CASCADE',
            'DROP TABLE IF EXISTS StockInRecords CASCADE',
            'DROP TABLE IF EXISTS InventoryItems CASCADE',
            'DROP TABLE IF EXISTS WastageReasons CASCADE',
            'DROP TABLE IF EXISTS InventoryCategories CASCADE',
            'DROP TABLE IF EXISTS BusinessUnitConversions CASCADE',
            'DROP TABLE IF EXISTS GlobalUnits CASCADE'
        ];

        for (const query of dropQueries) {
            try {
                await this.pool.query(query);
            } catch (error) {
                console.error('Error dropping table:', error.message);
            }
        }
        console.log('✅ All tables dropped successfully');
    }

    async dropIndexes() {
        console.log('🗑️ Dropping indexes...');
        
        // Get all custom indexes and drop them
        const getIndexesQuery = `
            SELECT indexname 
            FROM pg_indexes 
            WHERE schemaname = 'public' 
            AND indexname NOT LIKE '%_pkey'
            AND indexname NOT LIKE '%_key'
        `;

        try {
            const result = await this.pool.query(getIndexesQuery);
            for (const row of result.rows) {
                try {
                    await this.pool.query(`DROP INDEX IF EXISTS ${row.indexname}`);
                } catch (error) {
                    console.error(`Error dropping index ${row.indexname}:`, error.message);
                }
            }
            console.log('✅ Custom indexes dropped successfully');
        } catch (error) {
            console.error('Error getting indexes:', error.message);
        }
    }

    // Database dropping is not supported for managed databases

    async verifyCleanup() {
        console.log('🔍 Verifying cleanup...');
        
        try {
            // Check if any tables remain
            const checkTablesQuery = `
                SELECT table_name 
                FROM information_schema.tables 
                WHERE table_schema = 'public' 
                AND table_type = 'BASE TABLE'
            `;
            const result = await this.pool.query(checkTablesQuery);
            
            if (result.rows.length === 0) {
                console.log('✅ All tables successfully removed');
            } else {
                console.log(`⚠️ ${result.rows.length} tables still exist:`, result.rows.map(r => r.table_name));
            }
        } catch (error) {
            console.error('Error verifying cleanup:', error.message);
        }
    }

    // Connection is managed by the database config module

    async clearDatabase() {
        try {
            console.log('🧹 Starting database cleanup...\n');
            
            const connected = await this.connectToDatabase();
            
            if (connected) {
                await this.dropViews();
                await this.dropIndexes();
                await this.dropTables();
            }
            
            await this.verifyCleanup();
            
            console.log('\n🎉 Database cleanup completed successfully!');
            console.log('📊 All tables, views, and indexes have been removed from the database.');
            
        } catch (error) {
            console.error('\n❌ Database cleanup failed:', error.message);
            console.error('Stack trace:', error.stack);
            process.exit(1);
        } finally {
            console.log('🔄 Database cleanup process completed. Connection remains active.');
        }
    }

    // Method to clear only data but keep structure
    async clearDataOnly() {
        try {
            console.log('🧹 Starting data cleanup (keeping structure)...\n');
            
            const connected = await this.connectToDatabase();
            
            if (!connected) {
                console.log('ℹ️ Database connection failed, nothing to clear');
                return;
            }

            console.log('🗑️ Clearing table data...');
            
            // Clear data in reverse order of dependencies
            const clearQueries = [
                'DELETE FROM OCRProcessingLogs',
                'DELETE FROM ScannedImages',
                'DELETE FROM StockOutRecords',
                'DELETE FROM InventoryBatches',
                'DELETE FROM StockInLineItems',
                'DELETE FROM StockInRecords',
                'DELETE FROM InventoryItems',
                'DELETE FROM BusinessUnitConversions',
                'DELETE FROM InventoryCategories WHERE parent_category_id IS NOT NULL',
                'DELETE FROM InventoryCategories',
                'DELETE FROM WastageReasons',
                'DELETE FROM GlobalUnits'
            ];

            for (const query of clearQueries) {
                try {
                    const result = await this.pool.query(query);
                    console.log(`✅ ${query.split(' ')[2]}: ${result.rowCount} rows deleted`);
                } catch (error) {
                    console.error(`Error clearing ${query.split(' ')[2]}:`, error.message);
                }
            }

            // Reset sequences
            console.log('🔄 Resetting sequences...');
            const resetSequences = [
                'ALTER SEQUENCE globalunits_unit_id_seq RESTART WITH 1',
                'ALTER SEQUENCE businessunitconversions_conversion_id_seq RESTART WITH 1',
                'ALTER SEQUENCE inventorycategories_category_id_seq RESTART WITH 1',
                'ALTER SEQUENCE wastagereasons_reason_id_seq RESTART WITH 1',
                'ALTER SEQUENCE inventoryitems_item_id_seq RESTART WITH 1',
                'ALTER SEQUENCE stockinrecords_stock_in_id_seq RESTART WITH 1',
                'ALTER SEQUENCE stockinlineitems_line_item_id_seq RESTART WITH 1',
                'ALTER SEQUENCE inventorybatches_batch_id_seq RESTART WITH 1',
                'ALTER SEQUENCE stockoutrecords_stock_out_id_seq RESTART WITH 1',
                'ALTER SEQUENCE scannedimages_image_id_seq RESTART WITH 1',
                'ALTER SEQUENCE ocrprocessinglogs_log_id_seq RESTART WITH 1'
            ];

            for (const query of resetSequences) {
                try {
                    await this.pool.query(query);
                } catch (error) {
                    // Ignore errors for sequences that might not exist
                }
            }

            console.log('\n🎉 Data cleanup completed successfully!');
            console.log('📊 All data has been removed but database structure remains intact.');
            
        } catch (error) {
            console.error('\n❌ Data cleanup failed:', error.message);
            console.error('Stack trace:', error.stack);
            process.exit(1);
        } finally {
            console.log('🔄 Data cleanup process completed. Connection remains active.');
        }
    }
}

// Export the class for use in other files
module.exports = DatabaseCleaner;

// Run cleanup if this file is executed directly
if (require.main === module) {
    const dbCleaner = new DatabaseCleaner();
    
    // Parse command line arguments
    const args = process.argv.slice(2);
    const dataOnly = args.includes('--data-only') || args.includes('--clear-data');
    
    if (dataOnly) {
        dbCleaner.clearDataOnly()
            .then(() => {
                console.log('✅ Data cleanup process completed successfully');
                process.exit(0);
            })
            .catch((error) => {
                console.error('❌ Data cleanup process failed:', error);
                process.exit(1);
            });
    } else {
        dbCleaner.clearDatabase()
            .then(() => {
                console.log('✅ Database cleanup process completed successfully');
                process.exit(0);
            })
            .catch((error) => {
                console.error('❌ Database cleanup process failed:', error);
                process.exit(1);
            });
    }
}
