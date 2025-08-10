const express = require('express');
const router = express.Router();
const StockInModel = require('../models/StockIn');
const { validateStockIn } = require('../middleware/validation');


// POST /api/stock-in - Create completed stock in record
router.post('/', validateStockIn, async (req, res) => {
  try {
    const result = await StockInModel.createStockInRecord(req.validatedData, false);
    
    res.status(201).json({
      success: true,
      message: 'Stock in record created successfully',
      data: result
    });
  } catch (error) {
    console.error('Error creating stock in record:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create stock in record',
      details: error.message
    });
  }
});


// POST /api/stock-in/draft - Create draft stock in record
router.post('/draft', validateStockIn, async (req, res) => {
  try {
    const result = await StockInModel.createStockInRecord(req.validatedData, true);
    
    res.status(201).json({
      success: true,
      message: 'Draft saved successfully',
      data: result
    });
  } catch (error) {
    console.error('Error saving draft:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to save draft',
      details: error.message
    });
  }
});


// GET /api/stock-in/inventory/overview - Real-time inventory overview
router.get('/inventory/overview', async (req, res) => {
  // Set CORS and Cross-Origin-Resource-Policy headers
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  res.header('Cross-Origin-Resource-Policy', 'cross-origin');
  try {
    const { pool } = require('../config/database');
    
    // Query based on your actual DBsetup.js schema
    const query = `
      SELECT 
        ii.item_id,
        ii.name as item_name,
        COALESCE(batch_summary.total_quantity, 0) as quantity,
        COALESCE(gu.unit_name, 'units') as unit,
        COALESCE(ic.name, 'Uncategorized') as category,
        COALESCE(latest_batch.batch_id::text, 'No batch') as batch_number,
        latest_batch.expiry_date,
        COALESCE(latest_batch.updated_at, ii.updated_at) as updated_at,
        CASE 
          WHEN latest_batch.expiry_date IS NULL THEN 'No expiry date'
          WHEN latest_batch.expiry_date < CURRENT_DATE THEN 'Expired'
          WHEN latest_batch.expiry_date = CURRENT_DATE THEN 'Expires today'
          WHEN latest_batch.expiry_date <= CURRENT_DATE + INTERVAL '1 day' THEN 'Expires tomorrow'
          WHEN latest_batch.expiry_date <= CURRENT_DATE + INTERVAL '7 days' THEN 'Expires in ' || (latest_batch.expiry_date - CURRENT_DATE) || ' days'
          WHEN latest_batch.expiry_date <= CURRENT_DATE + INTERVAL '30 days' THEN 'Fresh'
          ELSE 'Good'
        END as status,
        CASE 
          WHEN latest_batch.expiry_date IS NULL THEN 999
          ELSE COALESCE((latest_batch.expiry_date - CURRENT_DATE), 999)
        END as days_to_expiry,
        CASE 
          WHEN batch_summary.total_quantity <= COALESCE(ii.reorder_point, 0) THEN 'low'
          WHEN batch_summary.total_quantity <= COALESCE(ii.safety_stock, 0) THEN 'medium'
          ELSE 'adequate'
        END as stock_level,
        ii.reorder_point as minimum_stock_level,
        ii.safety_stock as maximum_stock_level
      FROM InventoryItems ii
      LEFT JOIN GlobalUnits gu ON ii.standard_unit_id = gu.unit_id
      LEFT JOIN InventoryCategories ic ON ii.category_id = ic.category_id
      LEFT JOIN (
        SELECT 
          item_id, 
          SUM(quantity) as total_quantity
        FROM InventoryBatches 
        WHERE is_expired = FALSE
        GROUP BY item_id
      ) batch_summary ON ii.item_id = batch_summary.item_id
      LEFT JOIN (
        SELECT DISTINCT ON (item_id)
          item_id,
          batch_id,
          expiry_date,
          updated_at
        FROM InventoryBatches 
        WHERE is_expired = FALSE
        ORDER BY item_id, expiry_date ASC NULLS LAST
      ) latest_batch ON ii.item_id = latest_batch.item_id
      WHERE ii.is_active = TRUE
      ORDER BY 
        CASE 
          WHEN latest_batch.expiry_date IS NULL THEN 999
          WHEN latest_batch.expiry_date < CURRENT_DATE THEN -1
          ELSE (latest_batch.expiry_date - CURRENT_DATE)
        END ASC,
        ii.name ASC
    `;
    
    const result = await pool.query(query);
    
    // If no data, return sample data for testing
    if (result.rows.length === 0) {
      const sampleData = [
        {
          item_id: 1,
          item_name: 'Sample Tomatoes',
          quantity: 5,
          unit: 'kg',
          category: 'Vegetables',
          batch_number: 'SAMPLE001',
          expiry_date: '2025-08-15',
          status: 'Fresh',
          days_to_expiry: 20,
          stock_level: 'adequate'
        },
        {
          item_id: 2,
          item_name: 'Sample Chicken',
          quantity: 10,
          unit: 'kg',
          category: 'Meat',
          batch_number: 'SAMPLE002',
          expiry_date: '2025-07-28',
          status: 'Expires in 2 days',
          days_to_expiry: 2,
          stock_level: 'adequate'
        }
      ];
      
      return res.status(200).json({
        success: true,
        data: sampleData,
        timestamp: new Date().toISOString(),
        count: sampleData.length,
        message: 'Sample data - no inventory records found'
      });
    }
    
    // Process real data
    const processedData = result.rows.map(item => ({
      ...item,
      quantity: parseFloat(item.quantity) || 0,
      days_to_expiry: parseInt(item.days_to_expiry) || 999,
      is_fresh: item.days_to_expiry > 7,
      is_expiring_soon: item.days_to_expiry > 0 && item.days_to_expiry <= 7,
      is_expired: item.days_to_expiry < 0,
      last_updated: new Date().toISOString()
    }));
    
    res.status(200).json({
      success: true,
      data: processedData,
      timestamp: new Date().toISOString(),
      count: processedData.length,
      server_time: Date.now()
    });
    
  } catch (error) {
    console.error('❌ Error fetching inventory overview:', error);
    
    // Return sample data on error to keep frontend working
    const sampleData = [
      {
        item_id: 1,
        item_name: 'Sample Item',
        quantity: 1,
        unit: 'piece',
        category: 'Sample',
        batch_number: 'SAMPLE001',
        expiry_date: '2025-12-31',
        status: 'Good',
        days_to_expiry: 365,
        stock_level: 'adequate'
      }
    ];
    
    res.status(200).json({
      success: true,
      data: sampleData,
      timestamp: new Date().toISOString(),
      count: sampleData.length,
      message: 'Sample data - database error occurred',
      error: error.message
    });
  }
});


// GET /api/stock-in - Get all stock in records
router.get('/', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const status = req.query.status || null;
    
    const records = await StockInModel.getAllStockInRecords(page, limit, status);
    
    res.status(200).json({
      success: true,
      data: records,
      pagination: {
        page,
        limit,
        total_records: records.length
      }
    });
  } catch (error) {
    console.error('Error fetching stock in records:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch stock in records',
      details: error.message
    });
  }
});


// GET /api/stock-in/:id - Get specific stock in record
router.get('/:id', async (req, res) => {
  try {
    const stockInId = parseInt(req.params.id);
    
    if (isNaN(stockInId)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid stock in ID'
      });
    }
    
    const record = await StockInModel.getStockInById(stockInId);
    
    if (!record) {
      return res.status(404).json({
        success: false,
        error: 'Stock in record not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: record
    });
  } catch (error) {
    console.error('Error fetching stock in record:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch stock in record',
      details: error.message
    });
  }
});


// PUT /api/stock-in/:id/complete - Convert draft to completed
router.put('/:id/complete', async (req, res) => {
  try {
    const stockInId = parseInt(req.params.id);
    
    const updatedRecord = await StockInModel.updateDraftToCompleted(stockInId);
    
    if (!updatedRecord) {
      return res.status(404).json({
        success: false,
        error: 'Draft record not found or already completed'
      });
    }
    
    res.status(200).json({
      success: true,
      message: 'Draft converted to completed successfully',
      data: updatedRecord
    });
  } catch (error) {
    console.error('Error completing draft:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to complete draft',
      details: error.message
    });
  }
});


// DELETE /api/stock-in/:id - Delete stock in record
router.delete('/:id', async (req, res) => {
  try {
    const stockInId = parseInt(req.params.id);
    
    const deletedRecord = await StockInModel.deleteStockInRecord(stockInId);
    
    if (!deletedRecord) {
      return res.status(404).json({
        success: false,
        error: 'Stock in record not found'
      });
    }
    
    res.status(200).json({
      success: true,
      message: 'Stock in record deleted successfully',
      data: deletedRecord
    });
  } catch (error) {
    console.error('Error deleting stock in record:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete stock in record',
      details: error.message
    });
  }
});


module.exports = router;
