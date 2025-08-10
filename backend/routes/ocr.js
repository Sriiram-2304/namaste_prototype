const express = require('express');
const multer = require('multer');
const router = express.Router();
const OCRService = require('../utils/OCR');
const ReceiptParserService = require('../services/receiptParserService');
const { pool } = require('../config/database');

// Initialize OCR service
const ocrService = new OCRService();

// Initialize Receipt Parser with Google API key
const GOOGLE_API_KEY = process.env.GOOGLE_API_KEY || 'your-google-api-key-here';
const receiptParser = new ReceiptParserService(GOOGLE_API_KEY);

// Configure multer for file uploads
const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit (increased from 10MB)
    fieldSize: 50 * 1024 * 1024, // 50MB field limit
  },
  fileFilter: (req, file, cb) => {
    // Accept images only
    if (!file.originalname.match(/\.(jpg|jpeg|png|gif|bmp|tiff|webp)$/i)) {
      return cb(new Error('Only image files are allowed!'), false);
    }
    cb(null, true);
  }
});

// POST /api/ocr/process-image - Process single image
router.post('/process-image', upload.single('image'), async (req, res) => {
  try {

    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'No image file provided'
      });
    }



    // OCR options from request
    const options = {
      language: req.body.language || 'eng',
      engine: parseInt(req.body.engine) || 2,
      detectOrientation: req.body.detectOrientation !== 'false',
      isTable: req.body.isTable !== 'false'
    };



    // Process the image with OCR
    const ocrResult = await ocrService.processImage(req.file.buffer, options);

    if (ocrResult.success) {
      // Automatically use advanced Python parser for item extraction
      let extractedItems = [];
      let parsingMethod = 'python_ai';
      
      try {
        // Always try Python parser first for maximum accuracy
        const parseResult = await Promise.race([
          receiptParser.parseReceipt(ocrResult.rawText),
          new Promise((_, reject) => 
            setTimeout(() => reject(new Error('Python parser timeout')), 45000)
          )
        ]);
        
        if (parseResult.success && parseResult.items.length > 0) {
          extractedItems = parseResult.items;
          parsingMethod = parseResult.parsing_method || 'python_ai';
        } else {
          // Only fallback if Python parser completely fails
          extractedItems = ocrResult.extractedItems || [];
          parsingMethod = 'javascript_fallback';
        }
      } catch (parseError) {
        // If Python fails, use original JavaScript parsing
        extractedItems = ocrResult.extractedItems || [];
        parsingMethod = 'javascript_fallback';
      }

      // Save OCR result to database for audit trail
      const saveQuery = `
        INSERT INTO OCRProcessingLogs (
          original_filename, file_size, processing_options,
          raw_text, extracted_items_count, confidence_score,
          processing_time_ms, created_at
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
        RETURNING log_id
      `;

      try {
        await pool.query(saveQuery, [
          req.file.originalname,
          req.file.size,
          JSON.stringify(options),
          ocrResult.rawText,
          extractedItems.length,
          ocrResult.confidence ? 1.0 : 0.8,
          Date.now() - req.startTime || 0
        ]);
      } catch (dbError) {
        console.warn('⚠️ Could not save OCR log to database:', dbError.message);
        // Continue processing even if logging fails
      }

      // Log which OCR method was used
      console.log(`✅ OCR completed: ${extractedItems.length} items extracted using ${parsingMethod}`);

      res.status(200).json({
        success: true,
        message: `Successfully extracted ${extractedItems.length} items from image using ${parsingMethod}`,
        data: {
          extractedItems: extractedItems,
          rawText: ocrResult.rawText,
          confidence: ocrResult.confidence,
          processingOptions: options,
          parsingMethod: parsingMethod,
          filename: req.file.originalname,
          fileSize: req.file.size
        }
      });
    } else {
      res.status(422).json({
        success: false,
        error: 'OCR processing failed',
        details: result.error,
        filename: req.file.originalname
      });
    }

  } catch (error) {
    console.error('❌ Error in OCR processing route:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error during OCR processing',
      details: error.message
    });
  }
});

// POST /api/ocr/process-url - Process image from URL
router.post('/process-url', async (req, res) => {
  try {
    const { imageUrl, language = 'eng', engine = 2 } = req.body;

    if (!imageUrl) {
      return res.status(400).json({
        success: false,
        error: 'Image URL is required'
      });
    }

    // Validate URL format
    try {
      new URL(imageUrl);
    } catch (urlError) {
      return res.status(400).json({
        success: false,
        error: 'Invalid URL format'
      });
    }



    const options = {
      language,
      engine: parseInt(engine),
      detectOrientation: true,
      isTable: true
    };

    const result = await ocrService.processImage(imageUrl, options);

    if (result.success) {
      res.status(200).json({
        success: true,
        message: `Successfully extracted ${result.extractedItems.length} items from URL`,
        data: {
          extractedItems: result.extractedItems,
          rawText: result.rawText,
          confidence: result.confidence,
          processingOptions: options,
          sourceUrl: imageUrl
        }
      });
    } else {
      res.status(422).json({
        success: false,
        error: 'OCR processing failed',
        details: result.error,
        sourceUrl: imageUrl
      });
    }

  } catch (error) {
    console.error('❌ Error in OCR URL processing route:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error during OCR processing',
      details: error.message
    });
  }
});

// POST /api/ocr/process-base64 - Process base64 encoded image
router.post('/process-base64', async (req, res) => {
  try {
    const { imageData, language = 'eng', engine = 2 } = req.body;

    if (!imageData) {
      return res.status(400).json({
        success: false,
        error: 'Base64 image data is required'
      });
    }

    // Validate base64 format
    if (!imageData.startsWith('data:image/')) {
      return res.status(400).json({
        success: false,
        error: 'Invalid base64 image format. Must start with "data:image/"'
      });
    }



    const options = {
      language,
      engine: parseInt(engine),
      detectOrientation: true,
      isTable: true
    };

    const result = await ocrService.processImage(imageData, options);

    if (result.success) {
      res.status(200).json({
        success: true,
        message: `Successfully extracted ${result.extractedItems.length} items from base64 image`,
        data: {
          extractedItems: result.extractedItems,
          rawText: result.rawText,
          confidence: result.confidence,
          processingOptions: options
        }
      });
    } else {
      res.status(422).json({
        success: false,
        error: 'OCR processing failed',
        details: result.error
      });
    }

  } catch (error) {
    console.error('❌ Error in OCR base64 processing route:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error during OCR processing',
      details: error.message
    });
  }
});

// POST /api/ocr/process-and-create-stock - Process image and create stock-in record
router.post('/process-and-create-stock', upload.single('image'), async (req, res) => {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');

    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'No image file provided'
      });
    }

    const { shift = 'Morning', autoSubmit = false } = req.body;



    // Process OCR
    const ocrResult = await ocrService.processImage(req.file.buffer, {
      language: 'eng',
      engine: 2,
      isTable: true
    });

    if (!ocrResult.success || ocrResult.extractedItems.length === 0) {
      await client.query('ROLLBACK');
      return res.status(422).json({
        success: false,
        error: 'No items could be extracted from the image',
        details: ocrResult.error,
        rawText: ocrResult.rawText
      });
    }

    // Save image reference
    const imageQuery = `
      INSERT INTO ScannedImages (
        original_filename, file_size, mime_type,
        ocr_raw_text, items_extracted_count,
        created_at
      )
      VALUES ($1, $2, $3, $4, $5, NOW())
      RETURNING image_id
    `;

    const imageResult = await client.query(imageQuery, [
      req.file.originalname,
      req.file.size,
      req.file.mimetype,
      ocrResult.rawText,
      ocrResult.extractedItems.length
    ]);

    const imageId = imageResult.rows[0].image_id;

    // Calculate total amount
    const totalAmount = ocrResult.extractedItems.reduce((sum, item) => {
      return sum + (item.quantity * item.unit_price);
    }, 0);

    // Create stock-in record
    const stockInQuery = `
      INSERT INTO StockInRecords (
        record_date, shift, total_items, total_amount,
        scanned_image_id, ocr_processed, status,
        created_at, updated_at
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), NOW())
      RETURNING stock_in_id
    `;

    const stockInResult = await client.query(stockInQuery, [
      new Date().toISOString().split('T')[0],
      shift,
      ocrResult.extractedItems.length,
      totalAmount.toFixed(2),
      imageId,
      true,
      autoSubmit ? 'completed' : 'draft'
    ]);

    const stockInId = stockInResult.rows[0].stock_in_id;

    // Create line items and inventory
    const StockInModel = require('../models/StockIn');
    
    for (let i = 0; i < ocrResult.extractedItems.length; i++) {
      const item = ocrResult.extractedItems[i];
      
      // Create line item
      const lineItemQuery = `
        INSERT INTO StockInLineItems (
          stock_in_id, raw_item_name_extracted,
          quantity, unit_cost, expiry_date,
          received_unit_id, created_at, updated_at
        )
        VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())
        RETURNING line_item_id
      `;

      // Get unit_id for the unit (assuming 'kg' maps to unit_id 1, 'piece' to 2, etc.)
      const unitQuery = `SELECT unit_id FROM GlobalUnits WHERE unit_name = $1 LIMIT 1`;
      const unitResult = await client.query(unitQuery, [item.unit]);
      const unitId = unitResult.rows.length > 0 ? unitResult.rows[0].unit_id : 1; // Default to unit_id 1
      
      const lineItemResult = await client.query(lineItemQuery, [
        stockInId,
        item.item_name,
        item.quantity,
        item.unit_price,
        item.expiry_date,
        unitId
      ]);

      // Create/update inventory items (similar to StockInModel logic)
      // Get or create category
      const categoryQuery = `
        INSERT INTO InventoryCategories (business_id, name, created_at)
        VALUES (1, $1, NOW())
        ON CONFLICT (business_id, name) DO NOTHING
        RETURNING category_id
      `;
      
      let categoryResult = await client.query(categoryQuery, [item.category]);
      
      if (categoryResult.rows.length === 0) {
        const getCategoryQuery = `SELECT category_id FROM InventoryCategories WHERE name = $1 AND business_id = 1`;
        categoryResult = await client.query(getCategoryQuery, [item.category]);
      }
      
      const categoryId = categoryResult.rows[0].category_id;

      // Get or create unit
      const createUnitQuery = `
        INSERT INTO GlobalUnits (unit_name, unit_type, is_active, is_system_defined, created_at)
        VALUES ($1, 'weight', true, false, NOW())
        ON CONFLICT (unit_name) DO NOTHING
        RETURNING unit_id
      `;
      
      let unitCreateResult = await client.query(createUnitQuery, [item.unit]);
      
      if (unitCreateResult.rows.length === 0) {
        const getUnitQuery = `SELECT unit_id FROM GlobalUnits WHERE unit_name = $1`;
        unitCreateResult = await client.query(getUnitQuery, [item.unit]);
      }
      
      const unitIdForItem = unitCreateResult.rows[0].unit_id;

      // Create/update inventory item
      const inventoryItemQuery = `
        INSERT INTO InventoryItems (
          business_id, name, category_id, standard_unit_id,
          is_active, created_at, updated_at
        )
        VALUES (1, $1, $2, $3, true, NOW(), NOW())
        ON CONFLICT (business_id, name) 
        DO UPDATE SET 
          updated_at = NOW()
        RETURNING item_id
      `;

      const inventoryResult = await client.query(inventoryItemQuery, [
        item.item_name,
        categoryId,
        unitIdForItem
      ]);

      const itemId = inventoryResult.rows[0].item_id;

      // Create inventory batch
      const batchQuery = `
        INSERT INTO InventoryBatches (
          item_id, quantity,
          unit_cost, expiry_date, received_date,
          is_active, created_at, updated_at
        )
        VALUES ($1, $2, $3, $4, $5, true, NOW(), NOW())
        RETURNING batch_id
      `;

      await client.query(batchQuery, [
        itemId,
        item.quantity,
        item.unit_price,
        item.expiry_date,
        new Date().toISOString().split('T')[0] // received_date as today
      ]);
    }

    await client.query('COMMIT');

    res.status(201).json({
      success: true,
      message: `Successfully processed image and ${autoSubmit ? 'created' : 'saved draft'} stock-in record`,
      data: {
        stock_in_id: stockInId,
        image_id: imageId,
        total_items: ocrResult.extractedItems.length,
        total_amount: totalAmount.toFixed(2),
        status: autoSubmit ? 'completed' : 'draft',
        extractedItems: ocrResult.extractedItems,
        rawText: ocrResult.rawText,
        filename: req.file.originalname
      }
    });

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('❌ Error in process-and-create-stock route:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to process image and create stock record',
      details: error.message
    });
  } finally {
    client.release();
  }
});

// GET /api/ocr/validate-api - Validate OCR API key
router.get('/validate-api', async (req, res) => {
  try {
    console.log('🔑 Validating OCR API key...');
    
    const isValid = await ocrService.validateApiKey();
    
    if (isValid) {
      res.status(200).json({
        success: true,
        message: 'OCR API key is valid and working',
        apiKey: ocrService.apiKey.substring(0, 8) + '...',
        timestamp: new Date().toISOString()
      });
    } else {
      res.status(401).json({
        success: false,
        error: 'OCR API key validation failed',
        message: 'Please check your API key configuration'
      });
    }

  } catch (error) {
    console.error('❌ Error validating OCR API key:', error);
    res.status(500).json({
      success: false,
      error: 'Error during API key validation',
      details: error.message
    });
  }
});

// GET /api/ocr/usage-stats - Get API usage statistics
router.get('/usage-stats', async (req, res) => {
  try {
    const stats = await ocrService.getUsageStats();
    
    // Get processing statistics from database
    const dbStatsQuery = `
      SELECT 
        COUNT(*) as total_processed,
        AVG(extracted_items_count) as avg_items_per_image,
        AVG(confidence_score) as avg_confidence,
        MAX(created_at) as last_processed
      FROM OCRProcessingLogs
      WHERE created_at >= NOW() - INTERVAL '30 days'
    `;

    try {
      const dbStats = await pool.query(dbStatsQuery);
      stats.monthlyStats = dbStats.rows[0];
    } catch (dbError) {
      console.warn('⚠️ Could not fetch database stats:', dbError.message);
      stats.monthlyStats = null;
    }

    res.status(200).json({
      success: true,
      data: stats
    });

  } catch (error) {
    console.error('❌ Error fetching usage stats:', error);
    res.status(500).json({
      success: false,
      error: 'Error fetching usage statistics',
      details: error.message
    });
  }
});

// Error handling middleware for multer
router.use((error, req, res, next) => {
  console.error('OCR Route Error:', error);
  
  if (error instanceof multer.MulterError) {
    console.log('Multer Error Details:', {
      code: error.code,
      field: error.field,
      message: error.message
    });
    
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        error: 'File too large',
        details: 'Maximum file size is 10MB'
      });
    }
    
    if (error.code === 'LIMIT_UNEXPECTED_FILE') {
      return res.status(400).json({
        success: false,
        error: 'Unexpected file field',
        details: `Expected field name 'image', received '${error.field}'. Please check your form data.`
      });
    }
    
    return res.status(400).json({
      success: false,
      error: 'File upload error',
      details: error.message
    });
  }
  
  if (error.message === 'Only image files are allowed!') {
    return res.status(400).json({
      success: false,
      error: 'Invalid file type',
      details: 'Only image files (jpg, jpeg, png, gif, bmp, tiff, webp) are allowed'
    });
  }

  next(error);
});

module.exports = router;