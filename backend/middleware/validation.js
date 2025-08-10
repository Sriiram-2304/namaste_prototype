const Joi = require('joi');

const stockInItemSchema = Joi.object({
  item_name: Joi.string().trim().min(1).max(255).required()
    .messages({
      'string.empty': 'Item name cannot be empty',
      'string.min': 'Item name must be at least 1 character long',
      'string.max': 'Item name cannot exceed 255 characters',
      'any.required': 'Item name is required'
    }),
  category: Joi.string().trim().min(1).max(100).required()
    .messages({
      'string.empty': 'Category cannot be empty',
      'any.required': 'Category is required'
    }),
  quantity: Joi.number().positive().precision(3).required()
    .messages({
      'number.positive': 'Quantity must be a positive number',
      'any.required': 'Quantity is required'
    }),
  unit: Joi.string().trim().min(1).max(50).required()
    .messages({
      'string.empty': 'Unit cannot be empty',
      'any.required': 'Unit is required'
    }),
  unit_price: Joi.number().min(0).precision(2).required()
    .messages({
      'number.min': 'Unit price cannot be negative',
      'any.required': 'Unit price is required'
    }),
  batch_number: Joi.string().trim().min(1).max(100).required()
    .messages({
      'string.empty': 'Batch number cannot be empty',
      'any.required': 'Batch number is required'
    }),
  expiry_date: Joi.date().iso().min('now').required()
    .messages({
      'date.min': 'Expiry date cannot be in the past',
      'any.required': 'Expiry date is required'
    }),
  time: Joi.string().pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).required()
    .messages({
      'string.pattern.base': 'Time must be in HH:MM format',
      'any.required': 'Time is required'
    })
});

const stockInSchema = Joi.object({
  shift: Joi.string().valid('Morning', 'Afternoon', 'Evening', 'Night').required()
    .messages({
      'any.only': 'Shift must be one of: Morning, Afternoon, Evening, Night',
      'any.required': 'Shift is required'
    }),
  items: Joi.array().items(stockInItemSchema).min(1).max(50).required()
    .messages({
      'array.min': 'At least one item is required',
      'array.max': 'Cannot exceed 50 items per submission',
      'any.required': 'Items array is required'
    })
});

const validateStockIn = (req, res, next) => {
  try {
    // Check if request body exists
    if (!req.body || Object.keys(req.body).length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: [{ field: 'body', message: 'Request body is required' }]
      });
    }

    const { error, value } = stockInSchema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
      convert: true
    });

    if (error) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: error.details.map(detail => ({
          field: detail.path.join('.'),
          message: detail.message,
          value: detail.context?.value
        }))
      });
    }

    // Additional business logic validation
    const duplicateBatches = [];
    const batchNumbers = value.items.map(item => item.batch_number);
    const uniqueBatches = [...new Set(batchNumbers)];
    
    if (batchNumbers.length !== uniqueBatches.length) {
      batchNumbers.forEach((batch, index) => {
        if (batchNumbers.indexOf(batch) !== index) {
          duplicateBatches.push({
            field: `items.${index}.batch_number`,
            message: `Duplicate batch number: ${batch}`,
            value: batch
          });
        }
      });
    }

    if (duplicateBatches.length > 0) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: duplicateBatches
      });
    }

    req.validatedData = value;
    next();
  } catch (validationError) {
    console.error('Validation middleware error:', validationError);
    return res.status(500).json({
      success: false,
      error: 'Validation processing failed',
      details: validationError.message
    });
  }
};

module.exports = { validateStockIn };
