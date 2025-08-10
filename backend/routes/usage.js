const express = require('express');
const router = express.Router();
const { pool } = require('../config/database');

// POST /api/usage/record - Record production usage
router.post('/record', async (req, res) => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const { 
      production_date, 
      shift, 
      shift_time, 
      items, 
      total_estimated_cost, 
      notes, 
      recorded_by_user_id 
    } = req.body;

    // Validate required fields
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Items array is required and cannot be empty'
      });
    }

    if (!recorded_by_user_id || isNaN(parseInt(recorded_by_user_id))) {
      return res.status(400).json({
        success: false,
        error: 'Valid user ID is required'
      });
    }

    if (!production_date) {
      return res.status(400).json({
        success: false,
        error: 'Production date is required'
      });
    }

    let totalEstimatedCost = 0;
    const usageRecords = [];

    // Process each item
    for (const item of items) {
      const { menu_item_id, quantity, unit } = item;

      // Enhanced validation
      if (!menu_item_id || isNaN(parseInt(menu_item_id)) || parseInt(menu_item_id) <= 0) {
        throw new Error('Invalid menu_item_id: must be a valid positive number');
      }

      if (!quantity || isNaN(parseFloat(quantity)) || parseFloat(quantity) <= 0) {
        throw new Error('Invalid quantity: must be a positive number');
      }

      // Get menu item details
      const menuItemQuery = `
        SELECT price, name FROM MenuItems 
        WHERE menu_item_id = $1 AND business_id = 1 AND is_active = true
      `;
      const menuItemResult = await client.query(menuItemQuery, [parseInt(menu_item_id)]);

      if (menuItemResult.rows.length === 0) {
        throw new Error(`Menu item with ID ${menu_item_id} not found or inactive`);
      }

      const itemDetails = menuItemResult.rows[0];
      const estimatedCost = parseFloat(quantity) * parseFloat(itemDetails.price);
      totalEstimatedCost += estimatedCost;

      // Create usage record in StockOutRecords table with reason_type = 'Usage'
      const usageRecordQuery = `
        INSERT INTO StockOutRecords (
          business_id, item_id, item_type, quantity, unit_id,
          reason_type, notes, deducted_by_user_id,
          deducted_date, production_date, shift, estimated_cost_impact, status
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, 'Confirmed')
        RETURNING stock_out_id
      `;

      const usageRecordResult = await client.query(usageRecordQuery, [
        1, // business_id
        parseInt(menu_item_id),
        'MenuItem',
        parseFloat(quantity),
        6, // Default serving unit (you might want to map this properly)
        'Usage', // reason_type
        notes || `Production usage recorded - ${shift} shift`,
        parseInt(recorded_by_user_id),
        new Date(), // deducted_date (current timestamp)
        production_date, // production_date
        `${shift} (${shift_time})`, // shift with time
        estimatedCost
      ]);

      const usageRecordId = usageRecordResult.rows[0].stock_out_id;
      usageRecords.push({
        usage_record_id: usageRecordId,
        item_name: itemDetails.name,
        quantity: parseFloat(quantity),
        unit: unit || 'Servings',
        estimated_cost: estimatedCost
      });

      // Update inventory based on recipe ingredients (FIFO)
      const recipeIngredientsQuery = `
        SELECT item_id, quantity as ingredient_quantity
        FROM RecipeIngredients
        WHERE recipe_id = $1
      `;
      const ingredientsResult = await client.query(recipeIngredientsQuery, [parseInt(menu_item_id)]);

      // Update inventory batches for each ingredient using FIFO
      for (const ingredient of ingredientsResult.rows) {
        const ingredientItemId = ingredient.item_id;
        const ingredientQuantityPerItem = parseFloat(ingredient.ingredient_quantity);
        let remainingReduction = ingredientQuantityPerItem * parseFloat(quantity);

        // Get all available batches sorted by expiry date (FIFO)
        const batchesQuery = `
          SELECT batch_id, quantity, expiry_date
          FROM InventoryBatches
          WHERE item_id = $1 AND quantity > 0 AND is_active = true
          ORDER BY expiry_date ASC NULLS LAST
        `;
        const batchesResult = await client.query(batchesQuery, [ingredientItemId]);

        if (batchesResult.rows.length === 0) {
          console.warn(`No active batches found for ingredient item ID ${ingredientItemId}, skipping inventory update`);
          continue;
        }

        // Check if total available quantity is sufficient
        const totalAvailable = batchesResult.rows.reduce((sum, batch) => sum + parseFloat(batch.quantity), 0);
        if (totalAvailable < remainingReduction) {
          console.warn(`Insufficient inventory for ingredient item ID ${ingredientItemId}. Required: ${remainingReduction}, Available: ${totalAvailable}. Proceeding with available quantity.`);
        }

        // Process batches in FIFO order
        for (const batch of batchesResult.rows) {
          if (remainingReduction <= 0) break;

          const batchQuantity = parseFloat(batch.quantity);
          const deductionFromBatch = Math.min(batchQuantity, remainingReduction);

          // Update the batch
          await client.query(
            `UPDATE InventoryBatches 
             SET quantity = quantity - $1, 
                 updated_at = NOW()
             WHERE batch_id = $2`,
            [deductionFromBatch, batch.batch_id]
          );

          remainingReduction -= deductionFromBatch;
        }
      }
    }

    await client.query('COMMIT');

    res.status(201).json({
      success: true,
      message: 'Usage record created successfully and inventory updated',
      data: {
        total_items: items.length,
        total_estimated_cost: totalEstimatedCost.toFixed(2),
        production_date,
        shift: `${shift} (${shift_time})`,
        records: usageRecords
      }
    });

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error recording usage:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to record usage',
      details: error.message
    });
  } finally {
    client.release();
  }
});

// GET /api/usage/records - Get usage records
router.get('/records', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const offset = (page - 1) * limit;

    const query = `
      SELECT 
        sor.stock_out_id,
        sor.quantity,
        sor.estimated_cost_impact,
        sor.deducted_date,
        sor.production_date,
        sor.shift,
        sor.notes,
        sor.status,
        mi.name as item_name,
        mi.price as item_price,
        u.name as recorded_by_name
      FROM StockOutRecords sor
      LEFT JOIN MenuItems mi ON sor.item_id = mi.menu_item_id AND sor.item_type = 'MenuItem'
      LEFT JOIN Users u ON sor.deducted_by_user_id = u.user_id
      WHERE sor.business_id = 1 AND sor.reason_type = 'Usage'
      ORDER BY sor.deducted_date DESC, sor.production_date DESC
      LIMIT $1 OFFSET $2
    `;

    const result = await pool.query(query, [limit, offset]);

    res.status(200).json({
      success: true,
      data: result.rows,
      pagination: {
        page,
        limit,
        total_records: result.rows.length
      }
    });
  } catch (error) {
    console.error('Error fetching usage records:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch usage records',
      details: error.message
    });
  }
});

// GET /api/usage/summary - Get usage summary by date range
router.get('/summary', async (req, res) => {
  try {
    const { start_date, end_date } = req.query;
    
    let dateFilter = '';
    let queryParams = [1]; // business_id
    
    if (start_date && end_date) {
      dateFilter = 'AND sor.production_date BETWEEN $2 AND $3';
      queryParams.push(start_date, end_date);
    } else if (start_date) {
      dateFilter = 'AND sor.production_date >= $2';
      queryParams.push(start_date);
    } else if (end_date) {
      dateFilter = 'AND sor.production_date <= $2';
      queryParams.push(end_date);
    }

    const query = `
      SELECT 
        sor.production_date,
        sor.shift,
        COUNT(*) as total_items_produced,
        SUM(sor.quantity) as total_quantity,
        SUM(sor.estimated_cost_impact) as total_estimated_cost,
        STRING_AGG(DISTINCT mi.name, ', ') as items_produced
      FROM StockOutRecords sor
      LEFT JOIN MenuItems mi ON sor.item_id = mi.menu_item_id AND sor.item_type = 'MenuItem'
      WHERE sor.business_id = $1 AND sor.reason_type = 'Usage' ${dateFilter}
      GROUP BY sor.production_date, sor.shift
      ORDER BY sor.production_date DESC, sor.shift
    `;

    const result = await pool.query(query, queryParams);

    res.status(200).json({
      success: true,
      data: result.rows,
      summary: {
        total_production_days: result.rows.length,
        total_estimated_cost: result.rows.reduce((sum, row) => sum + parseFloat(row.total_estimated_cost || 0), 0)
      }
    });
  } catch (error) {
    console.error('Error fetching usage summary:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch usage summary',
      details: error.message
    });
  }
});

module.exports = router;