const { pool } = require('../config/database');

class UnitMappingService {

  // Initialize default global units
  static async initializeDefaultUnits() {
    const defaultUnits = [
      { name: 'Milliliter', symbol: 'ml', type: 'volume' },
      { name: 'Liter', symbol: 'l', type: 'volume' },
      { name: 'Gram', symbol: 'g', type: 'weight' },
      { name: 'Kilogram', symbol: 'kg', type: 'weight' },
      { name: 'Piece', symbol: 'pc', type: 'count' },
      { name: 'Serving', symbol: 'srv', type: 'count' },
      { name: 'Cup', symbol: 'cup', type: 'volume' },
      { name: 'Teaspoon', symbol: 'tsp', type: 'volume' },
      { name: 'Tablespoon', symbol: 'tbsp', type: 'volume' },
      { name: 'Bowl', symbol: 'bowl', type: 'volume' },
      { name: 'Carton', symbol: 'carton', type: 'container' },
      { name: 'Packet', symbol: 'packet', type: 'container' },
      { name: 'Box', symbol: 'box', type: 'container' }
    ];

    for (const unit of defaultUnits) {
      await pool.query(`
        INSERT INTO GlobalUnits (unit_name, unit_symbol, unit_type, is_system_defined)
        VALUES ($1, $2, $3, true)
        ON CONFLICT (unit_name) DO NOTHING
      `, [unit.name, unit.symbol, unit.type]);
    }
  }

  // Get kitchen units for a business
  static async getKitchenUnits(businessId) {
    const query = `
      SELECT 
        buc.conversion_id,
        gu_from.unit_name as kitchen_unit,
        gu_from.unit_symbol as kitchen_symbol,
        buc.conversion_factor,
        gu_to.unit_name as standard_unit,
        gu_to.unit_symbol as standard_symbol
      FROM BusinessUnitConversions buc
      JOIN GlobalUnits gu_from ON buc.from_unit_id = gu_from.unit_id
      JOIN GlobalUnits gu_to ON buc.to_unit_id = gu_to.unit_id
      WHERE buc.business_id = $1 
      AND gu_from.unit_name IN ('Teaspoon', 'Tablespoon', 'Cup', 'Bowl')
      ORDER BY gu_from.unit_name
    `;
    
    const result = await pool.query(query, [businessId]);
    
    // Start with default values
    const units = {
      tsp: { value: '5', unit: 'ml' },
      tbsp: { value: '15', unit: 'ml' },
      cup: { value: '250', unit: 'ml' },
      bowl: { value: '400', unit: 'ml' }
    };

    // Override with saved values if they exist
    result.rows.forEach(row => {
      let key = row.kitchen_unit.toLowerCase();
      // Map kitchen unit names to frontend keys
      if (key === 'teaspoon') key = 'tsp';
      else if (key === 'tablespoon') key = 'tbsp';
      else if (key === 'cup') key = 'cup';
      else if (key === 'bowl') key = 'bowl';
      
      if (units[key] && row.conversion_factor) {
        units[key] = {
          value: row.conversion_factor.toString(),
          unit: row.standard_symbol || 'ml'
        };
      }
    });

    return units;
  }

  // Save kitchen units
  static async saveKitchenUnits(businessId, units) {
    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');

      // Ensure default units exist
      await this.initializeDefaultUnits();

      const unitMappings = {
        tsp: 'Teaspoon',
        tbsp: 'Tablespoon', 
        cup: 'Cup',
        bowl: 'Bowl'
      };

      const savedConversions = [];

      for (const [key, unitData] of Object.entries(units)) {
        const kitchenUnitName = unitMappings[key];
        if (!kitchenUnitName) continue;

        // Get unit IDs
        const fromUnitQuery = 'SELECT unit_id FROM GlobalUnits WHERE unit_name = $1';
        const toUnitQuery = 'SELECT unit_id FROM GlobalUnits WHERE unit_symbol = $1 OR unit_name = $1';
        
        const fromUnitResult = await client.query(fromUnitQuery, [kitchenUnitName]);
        const toUnitResult = await client.query(toUnitQuery, [unitData.unit]);

        if (fromUnitResult.rows.length === 0 || toUnitResult.rows.length === 0) {
          console.warn(`Unit not found: ${kitchenUnitName} -> ${unitData.unit}`);
          continue;
        }

        const fromUnitId = fromUnitResult.rows[0].unit_id;
        const toUnitId = toUnitResult.rows[0].unit_id;
        const conversionFactor = parseFloat(unitData.value);

        // Insert or update conversion
        const conversionQuery = `
          INSERT INTO BusinessUnitConversions 
          (business_id, from_unit_id, to_unit_id, conversion_factor, description)
          VALUES ($1, $2, $3, $4, $5)
          ON CONFLICT (business_id, from_unit_id, to_unit_id)
          DO UPDATE SET 
            conversion_factor = EXCLUDED.conversion_factor,
            updated_at = CURRENT_TIMESTAMP
          RETURNING conversion_id
        `;

        const conversionResult = await client.query(conversionQuery, [
          businessId,
          fromUnitId,
          toUnitId,
          conversionFactor,
          `1 ${kitchenUnitName} = ${conversionFactor} ${unitData.unit}`
        ]);

        savedConversions.push({
          conversion_id: conversionResult.rows[0].conversion_id,
          kitchen_unit: kitchenUnitName,
          value: conversionFactor,
          standard_unit: unitData.unit
        });
      }

      await client.query('COMMIT');
      return savedConversions;

    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  // Get supplier conversions for a business
  static async getSupplierConversions(businessId) {
    const query = `
      SELECT 
        buc.conversion_id,
        buc.description,
        gu_from.unit_name as container_type,
        buc.conversion_factor as quantity,
        gu_to.unit_name as unit,
        gu_to.unit_symbol as unit_symbol
      FROM BusinessUnitConversions buc
      JOIN GlobalUnits gu_from ON buc.from_unit_id = gu_from.unit_id
      JOIN GlobalUnits gu_to ON buc.to_unit_id = gu_to.unit_id
      WHERE buc.business_id = $1 
      AND gu_from.unit_type = 'container'
      ORDER BY buc.created_at DESC
    `;
    
    const result = await pool.query(query, [businessId]);
    
    return result.rows.map(row => ({
      conversion_id: row.conversion_id,
      item: this.extractItemFromDescription(row.description),
      containerType: row.container_type.toLowerCase(),
      quantity: parseInt(row.quantity),
      unit: row.unit_symbol || row.unit
    }));
  }

  // Save supplier conversions
  static async saveSupplierConversions(businessId, conversions) {
    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');

      // Ensure default units exist
      await this.initializeDefaultUnits();

      const savedConversions = [];

      for (const conversion of conversions) {
        if (!conversion.item || !conversion.containerType || !conversion.quantity || !conversion.unit) {
          continue;
        }

        // Get unit IDs
        const containerQuery = 'SELECT unit_id FROM GlobalUnits WHERE LOWER(unit_name) = LOWER($1)';
        const unitQuery = 'SELECT unit_id FROM GlobalUnits WHERE LOWER(unit_symbol) = LOWER($1) OR LOWER(unit_name) = LOWER($1)';
        
        const containerResult = await client.query(containerQuery, [conversion.containerType]);
        const unitResult = await client.query(unitQuery, [conversion.unit]);

        if (containerResult.rows.length === 0 || unitResult.rows.length === 0) {
          console.warn(`Unit not found: ${conversion.containerType} -> ${conversion.unit}`);
          continue;
        }

        const fromUnitId = containerResult.rows[0].unit_id;
        const toUnitId = unitResult.rows[0].unit_id;

        // Insert or update conversion
        const conversionQuery = `
          INSERT INTO BusinessUnitConversions 
          (business_id, from_unit_id, to_unit_id, conversion_factor, description)
          VALUES ($1, $2, $3, $4, $5)
          ON CONFLICT (business_id, from_unit_id, to_unit_id)
          DO UPDATE SET 
            conversion_factor = EXCLUDED.conversion_factor,
            description = EXCLUDED.description,
            updated_at = CURRENT_TIMESTAMP
          RETURNING conversion_id
        `;

        const description = `${conversion.item}: 1 ${conversion.containerType} = ${conversion.quantity} ${conversion.unit}`;
        
        const conversionResult = await client.query(conversionQuery, [
          businessId,
          fromUnitId,
          toUnitId,
          conversion.quantity,
          description
        ]);

        savedConversions.push({
          conversion_id: conversionResult.rows[0].conversion_id,
          ...conversion
        });
      }

      await client.query('COMMIT');
      return savedConversions;

    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  // Get all global units
  static async getGlobalUnits() {
    const query = `
      SELECT unit_id, unit_name, unit_symbol, unit_type, is_system_defined
      FROM GlobalUnits 
      WHERE is_active = true
      ORDER BY unit_type, unit_name
    `;
    
    const result = await pool.query(query);
    return result.rows;
  }

  // Create a new global unit
  static async createGlobalUnit(unitData) {
    const query = `
      INSERT INTO GlobalUnits (unit_name, unit_symbol, unit_type, is_system_defined)
      VALUES ($1, $2, $3, false)
      RETURNING unit_id, unit_name, unit_symbol, unit_type, is_system_defined
    `;
    
    const result = await pool.query(query, [
      unitData.unit_name,
      unitData.unit_symbol,
      unitData.unit_type || 'custom'
    ]);
    
    return result.rows[0];
  }

  // Get all conversions for a business
  static async getAllConversions(businessId) {
    const query = `
      SELECT 
        buc.conversion_id,
        buc.conversion_factor,
        buc.description,
        buc.created_at,
        gu_from.unit_name as from_unit,
        gu_from.unit_symbol as from_symbol,
        gu_to.unit_name as to_unit,
        gu_to.unit_symbol as to_symbol
      FROM BusinessUnitConversions buc
      JOIN GlobalUnits gu_from ON buc.from_unit_id = gu_from.unit_id
      JOIN GlobalUnits gu_to ON buc.to_unit_id = gu_to.unit_id
      WHERE buc.business_id = $1
      ORDER BY buc.created_at DESC
    `;
    
    const result = await pool.query(query, [businessId]);
    return result.rows;
  }

  // Delete a conversion
  static async deleteConversion(conversionId) {
    const query = 'DELETE FROM BusinessUnitConversions WHERE conversion_id = $1';
    await pool.query(query, [conversionId]);
  }

  // Complete setup - mark business as having completed unit mapping
  static async completeSetup(businessId) {
    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');

      // Update business onboarding status
      await client.query(`
        UPDATE Businesses 
        SET is_onboarded = true, updated_at = CURRENT_TIMESTAMP
        WHERE business_id = $1
      `, [businessId]);

      // Get setup summary
      const summaryQuery = `
        SELECT 
          COUNT(*) as total_conversions,
          COUNT(CASE WHEN gu_from.unit_type = 'volume' THEN 1 END) as kitchen_units,
          COUNT(CASE WHEN gu_from.unit_type = 'container' THEN 1 END) as supplier_units
        FROM BusinessUnitConversions buc
        JOIN GlobalUnits gu_from ON buc.from_unit_id = gu_from.unit_id
        WHERE buc.business_id = $1
      `;
      
      const summaryResult = await client.query(summaryQuery, [businessId]);
      
      await client.query('COMMIT');
      
      return {
        business_id: businessId,
        setup_completed: true,
        setup_summary: summaryResult.rows[0]
      };

    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  // Get setup status
  static async getSetupStatus(businessId) {
    const query = `
      SELECT 
        b.is_onboarded,
        COUNT(buc.conversion_id) as total_conversions,
        COUNT(CASE WHEN gu_from.unit_name IN ('Teaspoon', 'Tablespoon', 'Cup', 'Bowl') THEN 1 END) as kitchen_units,
        COUNT(CASE WHEN gu_from.unit_type = 'container' THEN 1 END) as supplier_units
      FROM Businesses b
      LEFT JOIN BusinessUnitConversions buc ON b.business_id = buc.business_id
      LEFT JOIN GlobalUnits gu_from ON buc.from_unit_id = gu_from.unit_id
      WHERE b.business_id = $1
      GROUP BY b.business_id, b.is_onboarded
    `;
    
    const result = await pool.query(query, [businessId]);
    
    if (result.rows.length === 0) {
      return {
        setup_completed: false,
        kitchen_units_configured: false,
        supplier_units_configured: false,
        total_conversions: 0
      };
    }

    const row = result.rows[0];
    return {
      setup_completed: row.is_onboarded,
      kitchen_units_configured: parseInt(row.kitchen_units) > 0,
      supplier_units_configured: parseInt(row.supplier_units) > 0,
      total_conversions: parseInt(row.total_conversions)
    };
  }

  // Helper method to extract item name from description
  static extractItemFromDescription(description) {
    if (!description) return '';
    const match = description.match(/^([^:]+):/);
    return match ? match[1].trim() : '';
  }

  // Convert units using business conversions
  static async convertUnits(businessId, fromUnitId, toUnitId, quantity) {
    const query = `
      SELECT conversion_factor 
      FROM BusinessUnitConversions 
      WHERE business_id = $1 AND from_unit_id = $2 AND to_unit_id = $3
    `;
    
    const result = await pool.query(query, [businessId, fromUnitId, toUnitId]);
    
    if (result.rows.length === 0) {
      throw new Error('Conversion not found');
    }
    
    return quantity * parseFloat(result.rows[0].conversion_factor);
  }
}

module.exports = UnitMappingService;