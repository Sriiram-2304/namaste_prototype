const { pool } = require('../config/database');

class StockInModel {
  
  // Create stock in record with line items and update inventory
  static async createStockInRecord(stockInData, isDraft = false) {
    if (!stockInData || !stockInData.items || !Array.isArray(stockInData.items)) {
      throw new Error('Invalid stock in data: items array is required');
    }

    if (stockInData.items.length === 0) {
      throw new Error('At least one item is required');
    }

    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');
      
      const { shift, items } = stockInData;
      const recordDate = new Date().toISOString().split('T')[0];
      
      // Validate and calculate total amount safely
      let totalAmount = 0;
      for (const item of items) {
        const quantity = parseFloat(item.quantity);
        const unitPrice = parseFloat(item.unit_price);
        
        if (isNaN(quantity) || quantity <= 0) {
          throw new Error(`Invalid quantity for item: ${item.item_name}`);
        }
        if (isNaN(unitPrice) || unitPrice < 0) {
          throw new Error(`Invalid unit price for item: ${item.item_name}`);
        }
        
        totalAmount += quantity * unitPrice;
      }

      // Insert main stock in record (matching your DBsetup.js schema)
      const stockInQuery = `
        INSERT INTO StockInRecords (
          business_id, received_date, total_cost, status, 
          entry_method, created_at, updated_at
        )
        VALUES ($1, $2, $3, $4, $5, NOW(), NOW())
        RETURNING stock_in_id, received_date, created_at
      `;
      
      const stockInResult = await client.query(stockInQuery, [
        1, // business_id
        recordDate,
        totalAmount.toFixed(2),
        isDraft ? 'Draft' : 'Submitted',
        'Manual Entry'
      ]);
      
      const stockInId = stockInResult.rows[0].stock_in_id;

      // Insert line items and create/update inventory
      const lineItems = [];
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        
        // Get or create unit first (needed for line item)
        const unitQuery = `
          SELECT unit_id FROM GlobalUnits 
          WHERE LOWER(unit_name) = LOWER($1) 
          LIMIT 1
        `;
        let unitResult = await client.query(unitQuery, [item.unit]);
        let unitId = null;

        if (unitResult.rows.length === 0) {
          // Create unit if it doesn't exist
          const createUnitQuery = `
            INSERT INTO GlobalUnits (unit_name, unit_type, is_active, created_at)
            VALUES ($1, 'weight', true, NOW())
            RETURNING unit_id
          `;
          const newUnit = await client.query(createUnitQuery, [item.unit]);
          unitId = newUnit.rows[0].unit_id;
        } else {
          unitId = unitResult.rows[0].unit_id;
        }

        // Insert line item (matching your DBsetup.js schema)
        const lineItemQuery = `
          INSERT INTO StockInLineItems (
            stock_in_id, raw_item_name_extracted, quantity, 
            unit_cost, expiry_date, received_unit_id,
            created_at, updated_at
          )
          VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())
          RETURNING line_item_id
        `;
        
        const lineTotal = parseFloat(item.quantity) * parseFloat(item.unit_price);
        
        const lineItemResult = await client.query(lineItemQuery, [
          stockInId,
          item.item_name,
          parseFloat(item.quantity),
          parseFloat(item.unit_price),
          item.expiry_date,
          unitId
        ]);

        // Create or get category (matching your DBsetup.js schema)
        const categoryQuery = `
          SELECT category_id FROM InventoryCategories 
          WHERE LOWER(name) = LOWER($1) AND business_id = 1
          LIMIT 1
        `;
        const categoryResult = await client.query(categoryQuery, [item.category]);
        let categoryId = null;

        if (categoryResult.rows.length === 0) {
          // Create category if it doesn't exist
          const createCategoryQuery = `
            INSERT INTO InventoryCategories (business_id, name, created_at)
            VALUES (1, $1, NOW())
            RETURNING category_id
          `;
          const newCategory = await client.query(createCategoryQuery, [item.category]);
          categoryId = newCategory.rows[0].category_id;
          console.log('Created new category:', item.category, 'with ID:', categoryId);
        } else {
          categoryId = categoryResult.rows[0].category_id;
        }

        // Create or update inventory item (matching your DBsetup.js schema)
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

        console.log('Creating inventory item:', {
          name: item.item_name,
          categoryId,
          unitId,
          quantity: parseFloat(item.quantity),
          price: parseFloat(item.unit_price)
        });

        const inventoryResult = await client.query(inventoryItemQuery, [
          item.item_name,
          categoryId,
          unitId
        ]);

        console.log('Inventory item created/updated:', inventoryResult.rows[0]);

        // Create inventory batch
        if (inventoryResult.rows.length > 0) {
          const itemId = inventoryResult.rows[0].item_id;
          
          const batchQuery = `
            INSERT INTO InventoryBatches (
              item_id, quantity, unit_cost, expiry_date, 
              received_date, is_expired, created_at, updated_at
            )
            VALUES ($1, $2, $3, $4, $5, false, NOW(), NOW())
            RETURNING batch_id
          `;

          console.log('Creating batch for item:', itemId);

          const batchResult = await client.query(batchQuery, [
            itemId,
            parseFloat(item.quantity),
            parseFloat(item.unit_price),
            item.expiry_date,
            recordDate
          ]);

          console.log('Batch created:', batchResult.rows[0]);
        }
        
        lineItems.push({
          line_item_id: lineItemResult.rows[0].line_item_id,
          ...item,
          line_total: lineTotal.toFixed(2)
        });
      }

      await client.query('COMMIT');
      console.log('✅ Stock in record created successfully with inventory items and batches');
      
      return {
        stock_in_id: stockInId,
        record_date: stockInResult.rows[0].record_date,
        shift,
        total_items: items.length,
        total_amount: totalAmount.toFixed(2),
        status: isDraft ? 'draft' : 'completed',
        created_at: stockInResult.rows[0].created_at,
        line_items: lineItems
      };
      
    } catch (error) {
      await client.query('ROLLBACK');
      console.error('❌ Error in createStockInRecord:', error);
      throw error;
    } finally {
      client.release();
    }
  }

  // Get all stock in records with pagination
  static async getAllStockInRecords(page = 1, limit = 50, status = null) {
    const offset = (page - 1) * limit;
    
    let query = `
      SELECT 
        sir.stock_in_id,
        sir.record_date,
        sir.shift,
        sir.total_items,
        sir.total_amount,
        sir.status,
        sir.created_at,
        sir.updated_at,
        COUNT(sil.line_item_id) as actual_items_count
      FROM StockInRecords sir
      LEFT JOIN StockInLineItems sil ON sir.stock_in_id = sil.stock_in_id
    `;
    
    const params = [];
    let paramIndex = 1;
    
    if (status) {
      query += ` WHERE sir.status = $${paramIndex}`;
      params.push(status);
      paramIndex++;
    }
    
    query += `
      GROUP BY sir.stock_in_id, sir.record_date, sir.shift, 
               sir.total_items, sir.total_amount, sir.status, 
               sir.created_at, sir.updated_at
      ORDER BY sir.created_at DESC
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `;
    
    params.push(limit, offset);
    
    const result = await pool.query(query, params);
    return result.rows;
  }

  // Get stock in record by ID with line items
  static async getStockInById(stockInId) {
    const mainQuery = `
      SELECT * FROM StockInRecords 
      WHERE stock_in_id = $1
    `;
    
    const lineItemsQuery = `
      SELECT * FROM StockInLineItems 
      WHERE stock_in_id = $1 
      ORDER BY line_number
    `;
    
    const [mainResult, lineItemsResult] = await Promise.all([
      pool.query(mainQuery, [stockInId]),
      pool.query(lineItemsQuery, [stockInId])
    ]);
    
    if (mainResult.rows.length === 0) {
      return null;
    }
    
    return {
      ...mainResult.rows[0],
      line_items: lineItemsResult.rows
    };
  }

  // Update draft to completed
  static async updateDraftToCompleted(stockInId) {
    const query = `
      UPDATE StockInRecords 
      SET status = 'completed', updated_at = NOW()
      WHERE stock_in_id = $1 AND status = 'draft'
      RETURNING *
    `;
    
    const result = await pool.query(query, [stockInId]);
    return result.rows[0];
  }

  // Delete stock in record and its line items
  static async deleteStockInRecord(stockInId) {
    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');
      
      // Get associated batches to delete
      const batchQuery = `
        SELECT ib.batch_id 
        FROM InventoryBatches ib
        JOIN StockInLineItems sil ON ib.stock_in_line_item_id = sil.line_item_id
        WHERE sil.stock_in_id = $1
      `;
      const batches = await client.query(batchQuery, [stockInId]);
      
      // Delete associated batches
      if (batches.rows.length > 0) {
        const batchIds = batches.rows.map(row => row.batch_id);
        await client.query(
          'DELETE FROM InventoryBatches WHERE batch_id = ANY($1)', 
          [batchIds]
        );
      }
      
      // Delete line items
      await client.query('DELETE FROM StockInLineItems WHERE stock_in_id = $1', [stockInId]);
      
      // Delete main record
      const result = await client.query(
        'DELETE FROM StockInRecords WHERE stock_in_id = $1 RETURNING *', 
        [stockInId]
      );
      
      await client.query('COMMIT');
      return result.rows[0];
      
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  // Get inventory overview data
  static async getInventoryOverview() {
    const query = `
      WITH LatestBatches AS (
        SELECT DISTINCT ON (ib.item_id)
          ib.item_id,
          ib.batch_id,
          ib.expiry_date,
          ib.quantity,
          ib.unit_cost,
          ib.updated_at,
          ib.received_date
        FROM InventoryBatches ib
        WHERE ib.is_active = true 
        AND ib.quantity > 0
        ORDER BY ib.item_id, ib.expiry_date ASC
      )
      SELECT 
        ii.item_id,
        ii.name as item_name,
        COALESCE(SUM(lb.quantity), 0) as quantity,
        COALESCE(gu.unit_name, 'units') as unit,
        COALESCE(ic.name, 'Uncategorized') as category,
        COALESCE(lb.batch_id::text, 'No batch') as batch_number,
        lb.expiry_date,
        lb.updated_at,
        CASE 
          WHEN lb.expiry_date IS NULL THEN 'No expiry date'
          WHEN lb.expiry_date < CURRENT_DATE THEN 'Expired'
          WHEN lb.expiry_date = CURRENT_DATE THEN 'Expires today'
          WHEN lb.expiry_date <= CURRENT_DATE + INTERVAL '1 day' THEN 'Expires tomorrow'
          WHEN lb.expiry_date <= CURRENT_DATE + INTERVAL '7 days' THEN 'Expires in ' || (lb.expiry_date - CURRENT_DATE) || ' days'
          WHEN lb.expiry_date <= CURRENT_DATE + INTERVAL '30 days' THEN 'Fresh'
          ELSE 'Good'
        END as status,
        CASE 
          WHEN lb.expiry_date IS NULL THEN 999
          ELSE COALESCE((lb.expiry_date - CURRENT_DATE), 999)
        END as days_to_expiry,
        CASE 
          WHEN COALESCE(SUM(lb.quantity), 0) <= COALESCE(ii.reorder_point, 0) THEN 'low'
          WHEN COALESCE(SUM(lb.quantity), 0) <= COALESCE(ii.safety_stock, 0) THEN 'medium'
          ELSE 'adequate'
        END as stock_level,
        ii.reorder_point as minimum_stock_level,
        ii.safety_stock as maximum_stock_level
      FROM InventoryItems ii
      LEFT JOIN GlobalUnits gu ON ii.standard_unit_id = gu.unit_id
      LEFT JOIN InventoryCategories ic ON ii.category_id = ic.category_id
      LEFT JOIN LatestBatches lb ON ii.item_id = lb.item_id
      WHERE ii.is_active = true
      GROUP BY ii.item_id, ii.name, gu.unit_name, ic.name, lb.batch_id, lb.expiry_date, lb.updated_at, ii.reorder_point, ii.safety_stock
      ORDER BY 
        CASE 
          WHEN lb.expiry_date IS NULL THEN 999
          WHEN lb.expiry_date < CURRENT_DATE THEN -1
          ELSE (lb.expiry_date - CURRENT_DATE)
        END ASC,
        ii.item_name ASC
    `;
    
    const result = await pool.query(query);
    return result.rows;
  }
}

module.exports = StockInModel;
