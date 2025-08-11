const { pool } = require('../config/database');

class UnitMappingModel {
  
  // Get unit by name or symbol
  static async getUnitByNameOrSymbol(nameOrSymbol) {
    const query = `
      SELECT unit_id, unit_name, unit_symbol, unit_type
      FROM GlobalUnits 
      WHERE LOWER(unit_name) = LOWER($1) 
      OR LOWER(unit_symbol) = LOWER($1)
      AND is_active = true
      LIMIT 1
    `;
    
    const result = await pool.query(query, [nameOrSymbol]);
    return result.rows[0] || null;
  }

  // Get all units by type
  static async getUnitsByType(unitType) {
    const query = `
      SELECT unit_id, unit_name, unit_symbol, unit_type
      FROM GlobalUnits 
      WHERE unit_type = $1 AND is_active = true
      ORDER BY unit_name
    `;
    
    const result = await pool.query(query, [unitType]);
    return result.rows;
  }

  // Get conversion factor between two units for a business
  static async getConversionFactor(businessId, fromUnitId, toUnitId) {
    const query = `
      SELECT conversion_factor, description
      FROM BusinessUnitConversions 
      WHERE business_id = $1 AND from_unit_id = $2 AND to_unit_id = $3
    `;
    
    const result = await pool.query(query, [businessId, fromUnitId, toUnitId]);
    return result.rows[0] || null;
  }

  // Get all conversions for a specific unit
  static async getConversionsForUnit(businessId, unitId) {
    const query = `
      SELECT 
        buc.conversion_id,
        buc.conversion_factor,
        buc.description,
        gu_from.unit_name as from_unit,
        gu_from.unit_symbol as from_symbol,
        gu_to.unit_name as to_unit,
        gu_to.unit_symbol as to_symbol
      FROM BusinessUnitConversions buc
      JOIN GlobalUnits gu_from ON buc.from_unit_id = gu_from.unit_id
      JOIN GlobalUnits gu_to ON buc.to_unit_id = gu_to.unit_id
      WHERE buc.business_id = $1 AND (buc.from_unit_id = $2 OR buc.to_unit_id = $2)
      ORDER BY buc.created_at DESC
    `;
    
    const result = await pool.query(query, [businessId, unitId]);
    return result.rows;
  }

  // Check if conversion exists
  static async conversionExists(businessId, fromUnitId, toUnitId) {
    const query = `
      SELECT conversion_id 
      FROM BusinessUnitConversions 
      WHERE business_id = $1 AND from_unit_id = $2 AND to_unit_id = $3
    `;
    
    const result = await pool.query(query, [businessId, fromUnitId, toUnitId]);
    return result.rows.length > 0;
  }

  // Get business onboarding status
  static async getBusinessOnboardingStatus(businessId) {
    const query = `
      SELECT 
        business_id,
        name,
        is_onboarded,
        created_at,
        updated_at
      FROM Businesses 
      WHERE business_id = $1
    `;
    
    const result = await pool.query(query, [businessId]);
    return result.rows[0] || null;
  }

  // Update business onboarding status
  static async updateBusinessOnboardingStatus(businessId, isOnboarded) {
    const query = `
      UPDATE Businesses 
      SET is_onboarded = $2, updated_at = CURRENT_TIMESTAMP
      WHERE business_id = $1
      RETURNING business_id, name, is_onboarded, updated_at
    `;
    
    const result = await pool.query(query, [businessId, isOnboarded]);
    return result.rows[0];
  }

  // Get inventory items that need unit conversions
  static async getInventoryItemsWithUnits(businessId) {
    const query = `
      SELECT 
        ii.item_id,
        ii.name,
        ii.standard_unit_id,
        gu.unit_name as standard_unit,
        gu.unit_symbol as standard_symbol,
        ic.name as category
      FROM InventoryItems ii
      JOIN GlobalUnits gu ON ii.standard_unit_id = gu.unit_id
      LEFT JOIN InventoryCategories ic ON ii.category_id = ic.category_id
      WHERE ii.business_id = $1 AND ii.is_active = true
      ORDER BY ii.name
    `;
    
    const result = await pool.query(query, [businessId]);
    return result.rows;
  }

  // Get recipe ingredients that need unit conversions
  static async getRecipeIngredientsWithUnits(businessId) {
    const query = `
      SELECT 
        ri.recipe_id,
        ri.item_id,
        ri.quantity,
        ri.unit_id,
        ii.name as ingredient_name,
        gu.unit_name as recipe_unit,
        gu.unit_symbol as recipe_symbol,
        mi.name as menu_item_name
      FROM RecipeIngredients ri
      JOIN InventoryItems ii ON ri.item_id = ii.item_id
      JOIN GlobalUnits gu ON ri.unit_id = gu.unit_id
      JOIN MenuItems mi ON ri.recipe_id = mi.menu_item_id
      WHERE ii.business_id = $1
      ORDER BY mi.name, ii.name
    `;
    
    const result = await pool.query(query, [businessId]);
    return result.rows;
  }

  // Validate unit conversion data
  static validateConversionData(conversionData) {
    const errors = [];
    
    if (!conversionData.business_id) {
      errors.push('Business ID is required');
    }
    
    if (!conversionData.from_unit_id) {
      errors.push('From unit ID is required');
    }
    
    if (!conversionData.to_unit_id) {
      errors.push('To unit ID is required');
    }
    
    if (!conversionData.conversion_factor || conversionData.conversion_factor <= 0) {
      errors.push('Conversion factor must be a positive number');
    }
    
    if (conversionData.from_unit_id === conversionData.to_unit_id) {
      errors.push('From unit and to unit cannot be the same');
    }
    
    return errors;
  }

  // Get conversion chain (for complex conversions)
  static async getConversionChain(businessId, fromUnitId, toUnitId) {
    // This could be expanded to handle multi-step conversions
    // For now, we only handle direct conversions
    const directConversion = await this.getConversionFactor(businessId, fromUnitId, toUnitId);
    
    if (directConversion) {
      return [{
        from_unit_id: fromUnitId,
        to_unit_id: toUnitId,
        conversion_factor: directConversion.conversion_factor,
        description: directConversion.description
      }];
    }
    
    // Could implement reverse conversion lookup here
    const reverseConversion = await this.getConversionFactor(businessId, toUnitId, fromUnitId);
    
    if (reverseConversion) {
      return [{
        from_unit_id: toUnitId,
        to_unit_id: fromUnitId,
        conversion_factor: 1 / parseFloat(reverseConversion.conversion_factor),
        description: `Reverse of: ${reverseConversion.description}`,
        is_reverse: true
      }];
    }
    
    return null; // No conversion path found
  }

  // Get unit usage statistics
  static async getUnitUsageStats(businessId) {
    const query = `
      SELECT 
        gu.unit_name,
        gu.unit_symbol,
        gu.unit_type,
        COUNT(DISTINCT ii.item_id) as inventory_items_count,
        COUNT(DISTINCT ri.recipe_id) as recipe_usage_count,
        COUNT(DISTINCT buc_from.conversion_id) as conversions_from_count,
        COUNT(DISTINCT buc_to.conversion_id) as conversions_to_count
      FROM GlobalUnits gu
      LEFT JOIN InventoryItems ii ON gu.unit_id = ii.standard_unit_id AND ii.business_id = $1
      LEFT JOIN RecipeIngredients ri ON gu.unit_id = ri.unit_id
      LEFT JOIN BusinessUnitConversions buc_from ON gu.unit_id = buc_from.from_unit_id AND buc_from.business_id = $1
      LEFT JOIN BusinessUnitConversions buc_to ON gu.unit_id = buc_to.to_unit_id AND buc_to.business_id = $1
      WHERE gu.is_active = true
      GROUP BY gu.unit_id, gu.unit_name, gu.unit_symbol, gu.unit_type
      HAVING COUNT(DISTINCT ii.item_id) > 0 
         OR COUNT(DISTINCT ri.recipe_id) > 0 
         OR COUNT(DISTINCT buc_from.conversion_id) > 0 
         OR COUNT(DISTINCT buc_to.conversion_id) > 0
      ORDER BY 
        (COUNT(DISTINCT ii.item_id) + COUNT(DISTINCT ri.recipe_id) + 
         COUNT(DISTINCT buc_from.conversion_id) + COUNT(DISTINCT buc_to.conversion_id)) DESC
    `;
    
    const result = await pool.query(query, [businessId]);
    return result.rows;
  }
}

module.exports = UnitMappingModel;