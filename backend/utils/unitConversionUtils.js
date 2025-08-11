const UnitMappingModel = require('../models/UnitMapping');
const UnitMappingService = require('../services/unitMappingService');

class UnitConversionUtils {
  
  // Standard unit mappings for common conversions
  static standardConversions = {
    // Volume conversions to ml
    volume: {
      'l': 1000,
      'liter': 1000,
      'litre': 1000,
      'ml': 1,
      'milliliter': 1,
      'millilitre': 1,
      'cup': 250,
      'tsp': 5,
      'teaspoon': 5,
      'tbsp': 15,
      'tablespoon': 15,
      'bowl': 400
    },
    // Weight conversions to grams
    weight: {
      'kg': 1000,
      'kilogram': 1000,
      'g': 1,
      'gm': 1,
      'gram': 1
    }
  };

  // Get the base unit for a unit type
  static getBaseUnit(unitType) {
    switch (unitType) {
      case 'volume': return 'ml';
      case 'weight': return 'g';
      case 'count': return 'pc';
      default: return null;
    }
  }

  // Convert quantity using standard conversions (fallback)
  static convertUsingStandardRates(fromUnit, toUnit, quantity) {
    const fromUnitLower = fromUnit.toLowerCase();
    const toUnitLower = toUnit.toLowerCase();
    
    // Try volume conversions
    if (this.standardConversions.volume[fromUnitLower] && this.standardConversions.volume[toUnitLower]) {
      const fromRate = this.standardConversions.volume[fromUnitLower];
      const toRate = this.standardConversions.volume[toUnitLower];
      return (quantity * fromRate) / toRate;
    }
    
    // Try weight conversions
    if (this.standardConversions.weight[fromUnitLower] && this.standardConversions.weight[toUnitLower]) {
      const fromRate = this.standardConversions.weight[fromUnitLower];
      const toRate = this.standardConversions.weight[toUnitLower];
      return (quantity * fromRate) / toRate;
    }
    
    return null; // No standard conversion available
  }

  // Convert quantity between units for a business
  static async convertQuantity(businessId, fromUnit, toUnit, quantity) {
    try {
      // Get unit objects
      const fromUnitObj = await UnitMappingModel.getUnitByNameOrSymbol(fromUnit);
      const toUnitObj = await UnitMappingModel.getUnitByNameOrSymbol(toUnit);
      
      if (!fromUnitObj || !toUnitObj) {
        throw new Error(`Unit not found: ${fromUnit} or ${toUnit}`);
      }
      
      // If same unit, return original quantity
      if (fromUnitObj.unit_id === toUnitObj.unit_id) {
        return quantity;
      }
      
      // Try business-specific conversion first
      try {
        return await UnitMappingService.convertUnits(
          businessId, 
          fromUnitObj.unit_id, 
          toUnitObj.unit_id, 
          quantity
        );
      } catch (businessConversionError) {
        // Fall back to standard conversions
        const standardResult = this.convertUsingStandardRates(fromUnit, toUnit, quantity);
        
        if (standardResult !== null) {
          return standardResult;
        }
        
        throw new Error(`No conversion available from ${fromUnit} to ${toUnit}`);
      }
    } catch (error) {
      console.error('Unit conversion error:', error);
      throw error;
    }
  }

  // Normalize unit name (handle variations)
  static normalizeUnitName(unitName) {
    const normalizations = {
      'tsp': 'teaspoon',
      'tbsp': 'tablespoon',
      'l': 'liter',
      'ml': 'milliliter',
      'kg': 'kilogram',
      'g': 'gram',
      'gm': 'gram',
      'pc': 'piece',
      'pcs': 'piece',
      'srv': 'serving'
    };
    
    const normalized = normalizations[unitName.toLowerCase()];
    return normalized || unitName.toLowerCase();
  }

  // Get compatible units for a given unit type
  static getCompatibleUnits(unitType) {
    switch (unitType) {
      case 'volume':
        return ['ml', 'l', 'cup', 'tsp', 'tbsp', 'bowl'];
      case 'weight':
        return ['g', 'kg'];
      case 'count':
        return ['pc', 'serving'];
      case 'container':
        return ['carton', 'packet', 'box'];
      default:
        return [];
    }
  }

  // Validate if two units are compatible for conversion
  static areUnitsCompatible(unit1Type, unit2Type) {
    // Same type units are always compatible
    if (unit1Type === unit2Type) {
      return true;
    }
    
    // Special cases for compatible types
    const compatiblePairs = [
      ['volume', 'container'], // containers can hold volume
      ['weight', 'container'],  // containers can hold weight
    ];
    
    return compatiblePairs.some(pair => 
      (pair[0] === unit1Type && pair[1] === unit2Type) ||
      (pair[1] === unit1Type && pair[0] === unit2Type)
    );
  }

  // Calculate recipe cost using unit conversions
  static async calculateRecipeCost(businessId, ingredients) {
    let totalCost = 0;
    const costBreakdown = [];
    
    for (const ingredient of ingredients) {
      try {
        // Get latest inventory batch for cost
        const inventoryQuery = `
          SELECT ib.unit_cost, ii.standard_unit_id, gu.unit_name as standard_unit
          FROM InventoryBatches ib
          JOIN InventoryItems ii ON ib.item_id = ii.item_id
          JOIN GlobalUnits gu ON ii.standard_unit_id = gu.unit_id
          WHERE ii.business_id = $1 AND ii.name = $2 AND ib.is_active = true
          ORDER BY ib.received_date DESC
          LIMIT 1
        `;
        
        const { pool } = require('../config/database');
        const result = await pool.query(inventoryQuery, [businessId, ingredient.item_name]);
        
        if (result.rows.length > 0) {
          const inventoryItem = result.rows[0];
          
          // Convert recipe quantity to inventory standard unit
          const convertedQuantity = await this.convertQuantity(
            businessId,
            ingredient.unit,
            inventoryItem.standard_unit,
            ingredient.quantity
          );
          
          const itemCost = convertedQuantity * parseFloat(inventoryItem.unit_cost);
          totalCost += itemCost;
          
          costBreakdown.push({
            item_name: ingredient.item_name,
            recipe_quantity: ingredient.quantity,
            recipe_unit: ingredient.unit,
            converted_quantity: convertedQuantity,
            standard_unit: inventoryItem.standard_unit,
            unit_cost: inventoryItem.unit_cost,
            total_cost: itemCost
          });
        }
      } catch (error) {
        console.warn(`Failed to calculate cost for ${ingredient.item_name}:`, error.message);
        costBreakdown.push({
          item_name: ingredient.item_name,
          error: error.message,
          total_cost: 0
        });
      }
    }
    
    return {
      total_cost: totalCost,
      cost_breakdown: costBreakdown
    };
  }

  // Convert inventory quantities for display
  static async convertInventoryForDisplay(businessId, inventoryItems, displayUnit) {
    const convertedItems = [];
    
    for (const item of inventoryItems) {
      try {
        const convertedQuantity = await this.convertQuantity(
          businessId,
          item.current_unit,
          displayUnit,
          item.quantity
        );
        
        convertedItems.push({
          ...item,
          display_quantity: convertedQuantity,
          display_unit: displayUnit,
          original_quantity: item.quantity,
          original_unit: item.current_unit
        });
      } catch (error) {
        // Keep original if conversion fails
        convertedItems.push({
          ...item,
          display_quantity: item.quantity,
          display_unit: item.current_unit,
          conversion_error: error.message
        });
      }
    }
    
    return convertedItems;
  }

  // Validate conversion setup completeness
  static async validateSetupCompleteness(businessId) {
    const issues = [];
    
    try {
      // Check if kitchen units are configured
      const kitchenUnits = await UnitMappingService.getKitchenUnits(businessId);
      const requiredKitchenUnits = ['tsp', 'tbsp', 'cup', 'bowl'];
      
      for (const unit of requiredKitchenUnits) {
        if (!kitchenUnits[unit] || !kitchenUnits[unit].value) {
          issues.push(`Kitchen unit not configured: ${unit}`);
        }
      }
      
      // Check if supplier conversions exist
      const supplierConversions = await UnitMappingService.getSupplierConversions(businessId);
      if (supplierConversions.length === 0) {
        issues.push('No supplier conversions configured');
      }
      
      // Check for inventory items without unit mappings
      const inventoryItems = await UnitMappingModel.getInventoryItemsWithUnits(businessId);
      for (const item of inventoryItems) {
        const conversions = await UnitMappingModel.getConversionsForUnit(businessId, item.standard_unit_id);
        if (conversions.length === 0) {
          issues.push(`No conversions available for inventory item: ${item.name} (${item.standard_unit})`);
        }
      }
      
    } catch (error) {
      issues.push(`Validation error: ${error.message}`);
    }
    
    return {
      is_complete: issues.length === 0,
      issues: issues,
      total_issues: issues.length
    };
  }

  // Generate conversion suggestions based on usage patterns
  static async generateConversionSuggestions(businessId) {
    const suggestions = [];
    
    try {
      // Get unit usage statistics
      const usageStats = await UnitMappingModel.getUnitUsageStats(businessId);
      
      // Suggest conversions for frequently used units without conversions
      for (const stat of usageStats) {
        if (stat.conversions_from_count === '0' && stat.conversions_to_count === '0') {
          const compatibleUnits = this.getCompatibleUnits(stat.unit_type);
          
          suggestions.push({
            unit: stat.unit_name,
            unit_type: stat.unit_type,
            usage_count: parseInt(stat.inventory_items_count) + parseInt(stat.recipe_usage_count),
            suggested_conversions: compatibleUnits,
            priority: parseInt(stat.inventory_items_count) > 0 ? 'high' : 'medium'
          });
        }
      }
      
    } catch (error) {
      console.error('Error generating conversion suggestions:', error);
    }
    
    return suggestions;
  }
}

module.exports = UnitConversionUtils;