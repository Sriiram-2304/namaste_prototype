const UnitMappingService = require('../services/unitMappingService');
const UnitMappingModel = require('../models/UnitMapping');

// Middleware to validate business access
const validateBusinessAccess = async (req, res, next) => {
  try {
    const businessId = req.params.businessId || req.body.businessId;
    
    if (!businessId) {
      return res.status(400).json({
        success: false,
        message: 'Business ID is required'
      });
    }

    // Check if business exists
    const business = await UnitMappingModel.getBusinessOnboardingStatus(businessId);
    if (!business) {
      return res.status(404).json({
        success: false,
        message: 'Business not found'
      });
    }

    req.business = business;
    next();
  } catch (error) {
    console.error('Business validation error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to validate business access',
      error: error.message
    });
  }
};

// Middleware to validate unit conversion data
const validateConversionData = (req, res, next) => {
  try {
    const { businessId, units, conversions } = req.body;
    
    if (!businessId) {
      return res.status(400).json({
        success: false,
        message: 'Business ID is required'
      });
    }

    // Validate kitchen units (Map1)
    if (units) {
      const validUnits = ['tsp', 'tbsp', 'cup', 'bowl'];
      const validStandardUnits = ['ml', 'gm'];
      
      for (const [key, unitData] of Object.entries(units)) {
        if (!validUnits.includes(key)) {
          return res.status(400).json({
            success: false,
            message: `Invalid kitchen unit: ${key}`
          });
        }
        
        if (!unitData.value || !unitData.unit) {
          return res.status(400).json({
            success: false,
            message: `Missing value or unit for ${key}`
          });
        }
        
        const value = parseFloat(unitData.value);
        if (isNaN(value) || value <= 0) {
          return res.status(400).json({
            success: false,
            message: `Invalid value for ${key}: must be a positive number`
          });
        }
        
        if (!validStandardUnits.includes(unitData.unit)) {
          return res.status(400).json({
            success: false,
            message: `Invalid standard unit for ${key}: ${unitData.unit}`
          });
        }
      }
    }

    // Validate supplier conversions (Map2)
    if (conversions && Array.isArray(conversions)) {
      for (let i = 0; i < conversions.length; i++) {
        const conversion = conversions[i];
        
        if (!conversion.item || !conversion.containerType || !conversion.quantity || !conversion.unit) {
          return res.status(400).json({
            success: false,
            message: `Incomplete conversion data at index ${i}`
          });
        }
        
        const quantity = parseInt(conversion.quantity);
        if (isNaN(quantity) || quantity <= 0) {
          return res.status(400).json({
            success: false,
            message: `Invalid quantity for conversion at index ${i}: must be a positive integer`
          });
        }
      }
    }

    next();
  } catch (error) {
    console.error('Conversion data validation error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to validate conversion data',
      error: error.message
    });
  }
};

// Middleware to initialize default units if needed
const ensureDefaultUnits = async (req, res, next) => {
  try {
    await UnitMappingService.initializeDefaultUnits();
    next();
  } catch (error) {
    console.error('Failed to initialize default units:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to initialize default units',
      error: error.message
    });
  }
};

// Middleware to log unit mapping operations
const logUnitMappingOperation = (operation) => {
  return (req, res, next) => {
    const businessId = req.params.businessId || req.body.businessId;
    console.log(`Unit Mapping Operation: ${operation} for Business ID: ${businessId}`);
    next();
  };
};

// Middleware to handle unit conversion in requests
const convertUnitsInRequest = async (req, res, next) => {
  try {
    // This middleware can be used to automatically convert units in incoming data
    // For example, converting recipe quantities to standard units
    
    if (req.body.ingredients && Array.isArray(req.body.ingredients)) {
      const businessId = req.body.businessId || req.params.businessId;
      
      for (let ingredient of req.body.ingredients) {
        if (ingredient.unit && ingredient.quantity && ingredient.target_unit) {
          try {
            // Get unit IDs
            const fromUnit = await UnitMappingModel.getUnitByNameOrSymbol(ingredient.unit);
            const toUnit = await UnitMappingModel.getUnitByNameOrSymbol(ingredient.target_unit);
            
            if (fromUnit && toUnit && fromUnit.unit_id !== toUnit.unit_id) {
              const convertedQuantity = await UnitMappingService.convertUnits(
                businessId, 
                fromUnit.unit_id, 
                toUnit.unit_id, 
                ingredient.quantity
              );
              
              ingredient.converted_quantity = convertedQuantity;
              ingredient.original_quantity = ingredient.quantity;
              ingredient.original_unit = ingredient.unit;
              ingredient.quantity = convertedQuantity;
              ingredient.unit = ingredient.target_unit;
            }
          } catch (conversionError) {
            console.warn(`Failed to convert units for ingredient: ${conversionError.message}`);
            // Continue without conversion if it fails
          }
        }
      }
    }
    
    next();
  } catch (error) {
    console.error('Unit conversion middleware error:', error);
    next(); // Continue without conversion if middleware fails
  }
};

// Error handling middleware for unit mapping operations
const handleUnitMappingErrors = (error, req, res, next) => {
  console.error('Unit Mapping Error:', error);
  
  // Handle specific database errors
  if (error.code === '23505') { // Unique constraint violation
    return res.status(409).json({
      success: false,
      message: 'Unit conversion already exists',
      error: 'Duplicate conversion'
    });
  }
  
  if (error.code === '23503') { // Foreign key constraint violation
    return res.status(400).json({
      success: false,
      message: 'Invalid unit reference',
      error: 'Referenced unit does not exist'
    });
  }
  
  // Handle validation errors
  if (error.message.includes('validation')) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      error: error.message
    });
  }
  
  // Generic error response
  res.status(500).json({
    success: false,
    message: 'Unit mapping operation failed',
    error: error.message
  });
};

module.exports = {
  validateBusinessAccess,
  validateConversionData,
  ensureDefaultUnits,
  logUnitMappingOperation,
  convertUnitsInRequest,
  handleUnitMappingErrors
};