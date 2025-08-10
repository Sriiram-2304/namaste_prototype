const express = require('express');
const router = express.Router();
const { pool } = require('../config/database');

// GET /api/wastage/raw-items - Get raw items for waste tracking
router.get('/raw-items', async (req, res) => {
  try {
    // Use the exact same query structure as the working inventory overview
    const query = `
      SELECT 
        ii.item_id,
        ii.name,
        COALESCE(batch_summary.total_quantity, 0) as quantity,
        COALESCE(gu.unit_name, 'units') as unit,
        COALESCE(ic.name, 'Raw Materials') as category,
        COALESCE(batch_summary.avg_unit_cost, 0) as unit_price,
        COALESCE(latest_batch.batch_id::text, 'No batch') as batch_number,
        latest_batch.expiry_date as nearest_expiry,
        CASE 
          WHEN latest_batch.expiry_date IS NULL THEN 999
          ELSE COALESCE((latest_batch.expiry_date - CURRENT_DATE), 999)
        END as days_to_expiry,
        CASE 
          WHEN batch_summary.total_quantity <= 0 THEN 'out-of-stock'
          WHEN batch_summary.total_quantity <= COALESCE(ii.reorder_point, 0) THEN 'low'
          WHEN COALESCE(ii.safety_stock, 0) > 0 AND batch_summary.total_quantity >= ii.safety_stock THEN 'overstocked'
          ELSE 'adequate'
        END as stock_level,
        COALESCE(ii.reorder_point, 0) as reorder_point,
        COALESCE(ii.safety_stock, 0) as safety_stock
      FROM InventoryItems ii
      LEFT JOIN GlobalUnits gu ON ii.standard_unit_id = gu.unit_id
      LEFT JOIN InventoryCategories ic ON ii.category_id = ic.category_id
      LEFT JOIN (
        SELECT 
          item_id, 
          SUM(quantity) as total_quantity,
          ROUND(AVG(unit_cost), 2) as avg_unit_cost
        FROM InventoryBatches 
        WHERE is_expired = FALSE AND quantity > 0
        GROUP BY item_id
      ) batch_summary ON ii.item_id = batch_summary.item_id
      LEFT JOIN (
        SELECT DISTINCT ON (item_id)
          item_id,
          batch_id,
          expiry_date,
          unit_cost
        FROM InventoryBatches 
        WHERE is_expired = FALSE AND quantity > 0
        ORDER BY item_id, expiry_date ASC NULLS LAST
      ) latest_batch ON ii.item_id = latest_batch.item_id
      WHERE ii.business_id = 1 AND ii.is_active = TRUE
      ORDER BY ii.name ASC
    `;

    const result = await pool.query(query);

    console.log('Raw items query result:', {
      count: result.rows.length,
      sample: result.rows.slice(0, 2)
    });

    res.status(200).json({
      success: true,
      data: result.rows,
      count: result.rows.length
    });
  } catch (error) {
    console.error('Error fetching raw items:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch raw items',
      details: error.message
    });
  }
});

// GET /api/wastage/reasons - Get all waste reasons
router.get('/reasons', async (req, res) => {
  try {
    const query = `
      SELECT 
        reason_id as id,
        reason_label as title,
        reason_category as category,
        is_active,
        created_at
      FROM WastageReasons
      WHERE is_active = true AND (business_id = 1 OR business_id IS NULL)
      ORDER BY reason_category, reason_label
    `;

    const result = await pool.query(query);

    res.status(200).json({
      success: true,
      data: result.rows,
      count: result.rows.length
    });
  } catch (error) {
    console.error('Error fetching waste reasons:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch waste reasons',
      details: error.message
    });
  }
});

// POST /api/wastage/record - Record waste/stock-out and update inventory
router.post('/record', async (req, res) => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const { items, reason_id, recorded_by_user_id, notes } = req.body;

    // Validate required fields
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Items array is required and cannot be empty'
      });
    }

    if (!reason_id || isNaN(parseInt(reason_id))) {
      return res.status(400).json({
        success: false,
        error: 'Valid waste reason ID is required'
      });
    }

    if (!recorded_by_user_id || isNaN(parseInt(recorded_by_user_id))) {
      return res.status(400).json({
        success: false,
        error: 'Valid user ID is required'
      });
    }

    let totalEstimatedCost = 0;
    const stockOutRecords = [];

    // Process each item
    for (const item of items) {
      const { menu_item_id, quantity } = item;
      const itemId = menu_item_id.toString();

      // Enhanced validation
      if (!menu_item_id || (!isNaN(parseInt(menu_item_id)) && parseInt(menu_item_id) <= 0)) {
        throw new Error('Invalid item_id: must be a valid identifier');
      }

      if (!quantity || isNaN(parseFloat(quantity)) || parseFloat(quantity) <= 0) {
        throw new Error('Invalid quantity: must be a positive number');
      }

      let itemDetails;
      let estimatedCost = 0;

      // Check if it's a raw item (starts with 'raw_')
      if (itemId.startsWith('raw_')) {
        const rawItemId = itemId.replace('raw_', '');
        const rawItemQuery = `
          SELECT 
            ii.name, 
            COALESCE(AVG(ib.unit_cost), 0) as price 
          FROM InventoryItems ii 
          LEFT JOIN InventoryBatches ib ON ii.item_id = ib.item_id AND ib.is_active = true
          WHERE ii.item_id = $1 AND ii.business_id = 1
          GROUP BY ii.name
        `;
        const rawItemResult = await client.query(rawItemQuery, [parseInt(rawItemId)]);

        if (rawItemResult.rows.length === 0) {
          throw new Error(`Raw item with ID ${rawItemId} not found`);
        }

        itemDetails = rawItemResult.rows[0];
        estimatedCost = parseFloat(quantity) * parseFloat(itemDetails.price);
      } else {
        // Regular menu item
        const menuItemQuery = `
          SELECT price, name FROM MenuItems 
          WHERE menu_item_id = $1 AND business_id = 1
        `;
        const menuItemResult = await client.query(menuItemQuery, [parseInt(menu_item_id)]);

        if (menuItemResult.rows.length === 0) {
          throw new Error(`Menu item with ID ${menu_item_id} not found`);
        }

        itemDetails = menuItemResult.rows[0];
        estimatedCost = parseFloat(quantity) * parseFloat(itemDetails.price);
      }
      totalEstimatedCost += estimatedCost;

      // Create stock out record
      const stockOutQuery = `
        INSERT INTO StockOutRecords (
          business_id, item_id, item_type, quantity, unit_id,
          reason_type, waste_reason_id, notes, deducted_by_user_id,
          deducted_date, estimated_cost_impact, status
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW(), $10, 'Confirmed')
        RETURNING stock_out_id
      `;

      const actualItemId = itemId.startsWith('raw_') ? parseInt(itemId.replace('raw_', '')) : parseInt(menu_item_id);
      const itemType = itemId.startsWith('raw_') ? 'InventoryItem' : 'MenuItem';

      const stockOutResult = await client.query(stockOutQuery, [
        1, // business_id
        actualItemId,
        itemType,
        parseFloat(quantity),
        6, // Default serving unit
        'Waste',
        parseInt(reason_id),
        notes || null,
        parseInt(recorded_by_user_id),
        estimatedCost
      ]);

      const stockOutId = stockOutResult.rows[0].stock_out_id;
      stockOutRecords.push({
        stock_out_id: stockOutId,
        item_name: itemDetails.name,
        quantity: parseFloat(quantity),
        estimated_cost: estimatedCost,
        item_type: itemType
      });

      // Handle inventory updates differently for raw items vs menu items
      if (itemId.startsWith('raw_')) {
        // For raw items, directly update the inventory batches
        const rawItemId = parseInt(itemId.replace('raw_', ''));
        let remainingReduction = parseFloat(quantity);

        // Get all available batches sorted by expiry date (FIFO)
        const batchesQuery = `
          SELECT batch_id, quantity, expiry_date
          FROM InventoryBatches
          WHERE item_id = $1 AND quantity > 0 AND is_active = true
          ORDER BY expiry_date ASC
        `;
        const batchesResult = await client.query(batchesQuery, [rawItemId]);

        if (batchesResult.rows.length === 0) {
          throw new Error(`No active batches found for raw item ID ${rawItemId}`);
        }

        // Check if total available quantity is sufficient
        const totalAvailable = batchesResult.rows.reduce((sum, batch) => sum + parseFloat(batch.quantity), 0);
        if (totalAvailable < remainingReduction) {
          throw new Error(`Insufficient inventory for raw item ID ${rawItemId}. Required: ${remainingReduction}, Available: ${totalAvailable}`);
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
      } else {
        // For menu items, fetch recipe ingredients and update inventory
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
            ORDER BY expiry_date ASC
          `;
          const batchesResult = await client.query(batchesQuery, [ingredientItemId]);

          if (batchesResult.rows.length === 0) {
            throw new Error(`No active batches found for ingredient item ID ${ingredientItemId}`);
          }

          // Check if total available quantity is sufficient
          const totalAvailable = batchesResult.rows.reduce((sum, batch) => sum + parseFloat(batch.quantity), 0);
          if (totalAvailable < remainingReduction) {
            throw new Error(`Insufficient inventory for ingredient item ID ${ingredientItemId}. Required: ${remainingReduction}, Available: ${totalAvailable}`);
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
    }

    await client.query('COMMIT');

    res.status(201).json({
      success: true,
      message: 'Waste record created successfully and inventory updated',
      data: {
        total_items: items.length,
        total_estimated_cost: totalEstimatedCost.toFixed(2),
        records: stockOutRecords
      }
    });

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error recording waste:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to record waste',
      details: error.message
    });
  } finally {
    client.release();
  }
});


// GET /api/wastage/records - Get waste records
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
        sor.notes,
        sor.status,
        mi.name as item_name,
        mi.price as item_price,
        wr.reason_label as waste_reason,
        wr.reason_category,
        u.name as recorded_by_name
      FROM StockOutRecords sor
      LEFT JOIN MenuItems mi ON sor.item_id = mi.menu_item_id AND sor.item_type = 'MenuItem'
      LEFT JOIN WastageReasons wr ON sor.waste_reason_id = wr.reason_id
      LEFT JOIN Users u ON sor.deducted_by_user_id = u.user_id
      WHERE sor.business_id = 1 AND sor.reason_type = 'Waste'
      ORDER BY sor.deducted_date DESC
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
    console.error('Error fetching waste records:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch waste records',
      details: error.message
    });
  }
});

module.exports = router;