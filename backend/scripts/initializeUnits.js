const { pool } = require('../config/database');

class UnitInitializer {
  
  static async initializeGlobalUnits() {
    console.log('🔧 Initializing Global Units...');
    
    const defaultUnits = [
      // Volume units
      { name: 'Milliliter', symbol: 'ml', type: 'volume', system: true },
      { name: 'Liter', symbol: 'l', type: 'volume', system: true },
      { name: 'Cup', symbol: 'cup', type: 'volume', system: true },
      { name: 'Teaspoon', symbol: 'tsp', type: 'volume', system: true },
      { name: 'Tablespoon', symbol: 'tbsp', type: 'volume', system: true },
      { name: 'Bowl', symbol: 'bowl', type: 'volume', system: true },
      
      // Weight units
      { name: 'Gram', symbol: 'g', type: 'weight', system: true },
      { name: 'Kilogram', symbol: 'kg', type: 'weight', system: true },
      
      // Count units
      { name: 'Piece', symbol: 'pc', type: 'count', system: true },
      { name: 'Serving', symbol: 'srv', type: 'count', system: true },
      
      // Container units
      { name: 'Carton', symbol: 'carton', type: 'container', system: true },
      { name: 'Packet', symbol: 'packet', type: 'container', system: true },
      { name: 'Box', symbol: 'box', type: 'container', system: true },
      { name: 'Bottle', symbol: 'bottle', type: 'container', system: true },
      { name: 'Can', symbol: 'can', type: 'container', system: true },
      { name: 'Bag', symbol: 'bag', type: 'container', system: true }
    ];

    let insertedCount = 0;
    let skippedCount = 0;

    for (const unit of defaultUnits) {
      try {
        const result = await pool.query(`
          INSERT INTO GlobalUnits (unit_name, unit_symbol, unit_type, is_system_defined, is_active)
          VALUES ($1, $2, $3, $4, true)
          ON CONFLICT (unit_name) DO NOTHING
          RETURNING unit_id
        `, [unit.name, unit.symbol, unit.type, unit.system]);

        if (result.rows.length > 0) {
          insertedCount++;
          console.log(`  ✅ Created unit: ${unit.name} (${unit.symbol})`);
        } else {
          skippedCount++;
          console.log(`  ⏭️  Skipped existing unit: ${unit.name}`);
        }
      } catch (error) {
        console.error(`  ❌ Failed to create unit ${unit.name}:`, error.message);
      }
    }

    console.log(`\n📊 Unit initialization summary:`);
    console.log(`  - Created: ${insertedCount} units`);
    console.log(`  - Skipped: ${skippedCount} units`);
    console.log(`  - Total: ${defaultUnits.length} units processed`);
  }

  static async initializeDefaultConversions() {
    console.log('\n🔄 Initializing Default Unit Conversions...');
    
    // Standard conversions that apply to all businesses
    const standardConversions = [
      // Volume conversions (all to ml as base)
      { from: 'Liter', to: 'Milliliter', factor: 1000, desc: '1 Liter = 1000 Milliliters' },
      { from: 'Cup', to: 'Milliliter', factor: 250, desc: '1 Cup = 250 Milliliters' },
      { from: 'Teaspoon', to: 'Milliliter', factor: 5, desc: '1 Teaspoon = 5 Milliliters' },
      { from: 'Tablespoon', to: 'Milliliter', factor: 15, desc: '1 Tablespoon = 15 Milliliters' },
      { from: 'Bowl', to: 'Milliliter', factor: 400, desc: '1 Bowl = 400 Milliliters' },
      
      // Weight conversions (all to grams as base)
      { from: 'Kilogram', to: 'Gram', factor: 1000, desc: '1 Kilogram = 1000 Grams' },
      
      // Reverse conversions
      { from: 'Milliliter', to: 'Liter', factor: 0.001, desc: '1 Milliliter = 0.001 Liters' },
      { from: 'Gram', to: 'Kilogram', factor: 0.001, desc: '1 Gram = 0.001 Kilograms' }
    ];

    // Get all businesses to apply standard conversions
    const businessesResult = await pool.query('SELECT business_id FROM Businesses');
    const businesses = businessesResult.rows;

    let totalInserted = 0;
    let totalSkipped = 0;

    for (const business of businesses) {
      console.log(`\n  Processing business ID: ${business.business_id}`);
      
      for (const conversion of standardConversions) {
        try {
          // Get unit IDs
          const fromUnitResult = await pool.query(
            'SELECT unit_id FROM GlobalUnits WHERE unit_name = $1',
            [conversion.from]
          );
          const toUnitResult = await pool.query(
            'SELECT unit_id FROM GlobalUnits WHERE unit_name = $1',
            [conversion.to]
          );

          if (fromUnitResult.rows.length === 0 || toUnitResult.rows.length === 0) {
            console.log(`    ⚠️  Units not found: ${conversion.from} -> ${conversion.to}`);
            continue;
          }

          const fromUnitId = fromUnitResult.rows[0].unit_id;
          const toUnitId = toUnitResult.rows[0].unit_id;

          // Insert conversion
          const result = await pool.query(`
            INSERT INTO BusinessUnitConversions 
            (business_id, from_unit_id, to_unit_id, conversion_factor, description)
            VALUES ($1, $2, $3, $4, $5)
            ON CONFLICT (business_id, from_unit_id, to_unit_id) DO NOTHING
            RETURNING conversion_id
          `, [business.business_id, fromUnitId, toUnitId, conversion.factor, conversion.desc]);

          if (result.rows.length > 0) {
            totalInserted++;
            console.log(`    ✅ ${conversion.desc}`);
          } else {
            totalSkipped++;
          }
        } catch (error) {
          console.error(`    ❌ Failed to create conversion ${conversion.from} -> ${conversion.to}:`, error.message);
        }
      }
    }

    console.log(`\n📊 Conversion initialization summary:`);
    console.log(`  - Created: ${totalInserted} conversions`);
    console.log(`  - Skipped: ${totalSkipped} conversions`);
    console.log(`  - Businesses processed: ${businesses.length}`);
  }

  static async validateInitialization() {
    console.log('\n🔍 Validating initialization...');
    
    try {
      // Check units
      const unitsResult = await pool.query(`
        SELECT unit_type, COUNT(*) as count
        FROM GlobalUnits 
        WHERE is_active = true
        GROUP BY unit_type
        ORDER BY unit_type
      `);

      console.log('  📋 Units by type:');
      unitsResult.rows.forEach(row => {
        console.log(`    - ${row.unit_type}: ${row.count} units`);
      });

      // Check conversions
      const conversionsResult = await pool.query(`
        SELECT COUNT(*) as total_conversions
        FROM BusinessUnitConversions
      `);

      console.log(`  🔄 Total conversions: ${conversionsResult.rows[0].total_conversions}`);

      // Check businesses with conversions
      const businessConversionsResult = await pool.query(`
        SELECT business_id, COUNT(*) as conversion_count
        FROM BusinessUnitConversions
        GROUP BY business_id
        ORDER BY business_id
      `);

      console.log('  🏢 Conversions per business:');
      businessConversionsResult.rows.forEach(row => {
        console.log(`    - Business ${row.business_id}: ${row.conversion_count} conversions`);
      });

    } catch (error) {
      console.error('❌ Validation failed:', error.message);
    }
  }

  static async run() {
    console.log('🚀 Starting Unit System Initialization...\n');
    
    try {
      await this.initializeGlobalUnits();
      await this.initializeDefaultConversions();
      await this.validateInitialization();
      
      console.log('\n✅ Unit system initialization completed successfully!');
    } catch (error) {
      console.error('\n❌ Unit system initialization failed:', error);
      throw error;
    }
  }
}

// Run initialization if this file is executed directly
if (require.main === module) {
  UnitInitializer.run()
    .then(() => {
      console.log('🎉 Initialization process completed');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Initialization process failed:', error);
      process.exit(1);
    });
}

module.exports = UnitInitializer;