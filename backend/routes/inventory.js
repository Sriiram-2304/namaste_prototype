const express = require('express');
const router = express.Router();
const { pool } = require('../config/database');

// DELETE /api/inventory/items/:itemId/batches/:batchId - Delete inventory batch
router.delete('/items/:itemId/batches/:batchId', async (req, res) => {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    const itemId = parseInt(req.params.itemId);
    const batchId = req.params.batchId;
    
    if (isNaN(itemId)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid item ID'
      });
    }

    // First, get the batch information (matching your DBsetup.js schema)
    const batchQuery = `
      SELECT ib.*, ii.name as item_name 
      FROM InventoryBatches ib
      JOIN InventoryItems ii ON ib.item_id = ii.item_id
      WHERE ib.item_id = $1 AND ib.batch_id = $2 AND ib.is_expired = false
    `;
    
    const batchResult = await client.query(batchQuery, [itemId, batchId.split('-batch-')[1] || batchId]);
    
    if (batchResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({
        success: false,
        error: 'Batch not found'
      });
    }

    const batch = batchResult.rows[0];

    // Mark the batch as expired instead of deleting (for audit trail)
    const expireBatchQuery = `
      UPDATE InventoryBatches 
      SET is_expired = true, updated_at = NOW()
      WHERE batch_id = $1
      RETURNING *
    `;
    
    const expiredBatch = await client.query(expireBatchQuery, [batch.batch_id]);

    // Check if this was the last active batch for this item
    const remainingBatchesQuery = `
      SELECT COUNT(*) as count 
      FROM InventoryBatches 
      WHERE item_id = $1 AND is_expired = false AND quantity > 0
    `;
    
    const remainingBatches = await client.query(remainingBatchesQuery, [itemId]);
    
    // If no active batches remain, deactivate the inventory item
    if (parseInt(remainingBatches.rows[0].count) === 0) {
      await client.query(
        'UPDATE InventoryItems SET is_active = false, updated_at = NOW() WHERE item_id = $1',
        [itemId]
      );
    }

    await client.query('COMMIT');

    res.status(200).json({
      success: true,
      message: 'Batch deleted successfully',
      data: {
        deletedBatch: expiredBatch.rows[0],
        itemDeactivated: parseInt(remainingBatches.rows[0].count) === 0
      }
    });

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error deleting inventory batch:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete batch',
      details: error.message
    });
  } finally {
    client.release();
  }
});

// GET /api/inventory/items/:itemId/batches - Get all batches for an item
router.get('/items/:itemId/batches', async (req, res) => {
  try {
    const itemId = parseInt(req.params.itemId);
    
    if (isNaN(itemId)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid item ID'
      });
    }

    const query = `
      SELECT 
        ib.*,
        ii.name as item_name,
        gu.unit_name as unit,
        ib.received_date as procured_date,
        CASE 
          WHEN ib.expiry_date IS NULL THEN 'No expiry date'
          WHEN ib.expiry_date < CURRENT_DATE THEN 'Expired'
          WHEN ib.expiry_date <= CURRENT_DATE + INTERVAL '7 days' THEN 'Urgent'
          WHEN ib.expiry_date <= CURRENT_DATE + INTERVAL '30 days' THEN 'Warning'
          ELSE 'Good'
        END as status,
        CASE 
          WHEN ib.expiry_date IS NULL THEN 999
          ELSE COALESCE((ib.expiry_date - CURRENT_DATE), 999)
        END as days_to_expiry
      FROM InventoryBatches ib
      JOIN InventoryItems ii ON ib.item_id = ii.item_id
      LEFT JOIN GlobalUnits gu ON ii.standard_unit_id = gu.unit_id
      WHERE ib.item_id = $1 AND ib.is_expired = false
      ORDER BY ib.expiry_date ASC NULLS LAST, ib.created_at ASC
    `;
    
    const result = await pool.query(query, [itemId]);
    
    res.status(200).json({
      success: true,
      data: result.rows,
      count: result.rows.length
    });

  } catch (error) {
    console.error('Error fetching item batches:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch item batches',
      details: error.message
    });
  }
});

module.exports = router;