const { pool, testConnection } = require('./config/database');

require('dotenv').config();

class SeedData {
  constructor() {
    this.pool = pool;
  }

  async insertSeedData() {
    try {
      console.log('🌱 Starting seed data insertion...\n');

      // Test database connection first
      console.log('🔌 Testing database connection...');
      await testConnection();
      console.log('✅ Database connection successful\n');

      // 1. Create a test business
      await this.createTestBusiness();

      // 2. Create test roles and users
      await this.createTestUsersAndRoles();

      // 3. Create test vendors
      await this.createTestVendors();

      // 4. Create test categories
      await this.createTestCategories();

      // 5. Create 8 test inventory items
      await this.createTestInventoryItems();

      // 6. Create inventory batches for the items
      await this.createTestInventoryBatches();

      // 7. Create stock in records
      await this.createTestStockInRecords();

      // 8. Create 10 menu items with recipes
      await this.createTestMenuItems();

      // 9. Create test sales data
      await this.createTestSalesData();

      // 10. Create exactly 7 wastage reasons
      await this.createTestWastageReasons();

      // 11. Create test alerts
      await this.createTestAlerts();

      console.log('\n🎉 Seed data insertion completed successfully!');
      console.log('📊 Your database now has comprehensive test data for frontend testing.');
    } catch (error) {
      console.error('\n❌ Seed data insertion failed:', error.message);
      console.error('Stack trace:', error.stack);
      process.exit(1);
    } finally {
      // Pool is managed by the database config, so we don't close it here
      console.log('🔄 Seed data process completed. Database connection remains active.');
    }
  }

  async createTestBusiness() {
    console.log('🏢 Creating test business...');

    // Insert test business
    const businessResult = await this.pool.query(`
      INSERT INTO Businesses (name, business_type_id, num_workers, business_size, billing_model_id, preferred_language_id, is_onboarded)
      VALUES ('Spice Garden Restaurant', 1, 15, 'Medium', 1, 1, true)
      ON CONFLICT (name) DO UPDATE SET
        num_workers = EXCLUDED.num_workers,
        business_size = EXCLUDED.business_size,
        is_onboarded = EXCLUDED.is_onboarded
      RETURNING business_id
    `);

    this.businessId = businessResult.rows[0].business_id;
    console.log(`  ✅ Created business with ID: ${this.businessId}`);

    // Create business location
    await this.pool.query(`
      INSERT INTO BusinessLocations (business_id, name, address_street, address_city, address_state, address_zip_code)
      VALUES ($1, 'Main Kitchen', '123 Food Street', 'Mumbai', 'Maharashtra', '400001')
      ON CONFLICT (business_id, name) DO NOTHING
    `, [this.businessId]);
  }

  async createTestUsersAndRoles() {
    console.log('👥 Creating test roles and users...');

    // Create roles
    const ownerRoleResult = await this.pool.query(`
      INSERT INTO Roles (business_id, role_name, description, is_system_default, is_active)
      VALUES ($1, 'Owner', 'Business owner with full access', true, true)
      ON CONFLICT (business_id, role_name) DO UPDATE SET
        description = EXCLUDED.description
      RETURNING role_id
    `, [this.businessId]);

    const managerRoleResult = await this.pool.query(`
      INSERT INTO Roles (business_id, role_name, description, is_system_default, is_active)
      VALUES ($1, 'Manager', 'Kitchen manager with inventory access', true, true)
      ON CONFLICT (business_id, role_name) DO UPDATE SET
        description = EXCLUDED.description
      RETURNING role_id
    `, [this.businessId]);

    this.ownerRoleId = ownerRoleResult.rows[0].role_id;
    this.managerRoleId = managerRoleResult.rows[0].role_id;

    // Create test users
    const ownerResult = await this.pool.query(`
      INSERT INTO Users (business_id, email, password_hash, name, phone_number, role_id, is_active)
      VALUES ($1, 'owner@spicegarden.com', '$2b$10$test.hash', 'Raj Patel', '+91-9876543210', $2, true)
      ON CONFLICT (email) DO UPDATE SET
        name = EXCLUDED.name,
        phone_number = EXCLUDED.phone_number
      RETURNING user_id
    `, [this.businessId, this.ownerRoleId]);

    const managerResult = await this.pool.query(`
      INSERT INTO Users (business_id, email, password_hash, name, phone_number, role_id, is_active)
      VALUES ($1, 'manager@spicegarden.com', '$2b$10$test.hash', 'Priya Sharma', '+91-9876543211', $2, true)
      ON CONFLICT (email) DO UPDATE SET
        name = EXCLUDED.name,
        phone_number = EXCLUDED.phone_number
      RETURNING user_id
    `, [this.businessId, this.managerRoleId]);

    this.ownerUserId = ownerResult.rows[0].user_id;
    this.managerUserId = managerResult.rows[0].user_id;

    console.log(`  ✅ Created users: Owner (${this.ownerUserId}), Manager (${this.managerUserId})`);
  }

  async createTestVendors() {
    console.log('🏪 Creating test vendors...');

    const vendors = [
      {
        name: 'Fresh Veggie Suppliers',
        description: 'Premium fresh vegetables and herbs',
        contact_phone: '+91-9876543220',
        contact_email: 'orders@freshveggie.com',
        address: 'Wholesale Market, Mumbai',
        average_rating: 4.5,
        on_time_delivery_rate: 92.5
      },
      {
        name: 'Spice World Distributors',
        description: 'Authentic spices and seasonings',
        contact_phone: '+91-9876543221',
        contact_email: 'sales@spiceworld.com',
        address: 'Spice Market, Mumbai',
        average_rating: 4.8,
        on_time_delivery_rate: 95.0
      },
      {
        name: 'Dairy Fresh Co.',
        description: 'Fresh dairy products and milk',
        contact_phone: '+91-9876543222',
        contact_email: 'supply@dairyfresh.com',
        address: 'Andheri East, Mumbai',
        average_rating: 4.3,
        on_time_delivery_rate: 88.0
      }
    ];

    this.vendorIds = [];
    for (const vendor of vendors) {
      const result = await this.pool.query(`
        INSERT INTO Vendors (business_id, name, description, contact_phone, contact_email, address, average_rating, on_time_delivery_rate, is_active)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, true)
        ON CONFLICT (business_id, name) DO UPDATE SET
          description = EXCLUDED.description,
          contact_phone = EXCLUDED.contact_phone,
          contact_email = EXCLUDED.contact_email,
          address = EXCLUDED.address,
          average_rating = EXCLUDED.average_rating,
          on_time_delivery_rate = EXCLUDED.on_time_delivery_rate
        RETURNING vendor_id
      `, [this.businessId, vendor.name, vendor.description, vendor.contact_phone, vendor.contact_email, vendor.address, vendor.average_rating, vendor.on_time_delivery_rate]);

      this.vendorIds.push(result.rows[0].vendor_id);
    }

    console.log(`  ✅ Created ${vendors.length} vendors`);
  }

  async createTestCategories() {
    console.log('📂 Creating test categories...');

    const categories = [
      'Vegetables',
      'Spices & Seasonings',
      'Dairy Products',
      'Grains & Cereals',
      'Beverages',
      'Meat & Seafood'
    ];

    this.categoryIds = [];
    for (const category of categories) {
      const result = await this.pool.query(`
        INSERT INTO InventoryCategories (business_id, name, is_active)
        VALUES ($1, $2, true)
        ON CONFLICT (business_id, name) DO NOTHING
        RETURNING category_id
      `, [this.businessId, category]);

      if (result.rows.length > 0) {
        this.categoryIds.push(result.rows[0].category_id);
      }
    }

    // Get existing category IDs if conflicts occurred
    if (this.categoryIds.length === 0) {
      const result = await this.pool.query(`
        SELECT category_id FROM InventoryCategories WHERE business_id = $1 ORDER BY category_id
      `, [this.businessId]);
      this.categoryIds = result.rows.map(row => row.category_id);
    }

    console.log(`  ✅ Created/found ${this.categoryIds.length} categories`);
  }

  async createTestInventoryItems() {
    console.log('📦 Creating 8 test inventory items...');

    const items = [
      {
        name: 'Tomatoes',
        category_index: 0, // Vegetables
        unit_id: 1, // Kilogram
        reorder_point: 5.0,
        safety_stock: 2.0,
        vendor_index: 0, // Fresh Veggie Suppliers
        track_expiry: true,
        shelf_life_days: 7
      },
      {
        name: 'Onions',
        category_index: 0, // Vegetables
        unit_id: 1, // Kilogram
        reorder_point: 10.0,
        safety_stock: 5.0,
        vendor_index: 0, // Fresh Veggie Suppliers
        track_expiry: true,
        shelf_life_days: 14
      },
      {
        name: 'Turmeric Powder',
        category_index: 1, // Spices & Seasonings
        unit_id: 2, // Gram
        reorder_point: 500.0,
        safety_stock: 200.0,
        vendor_index: 1, // Spice World Distributors
        track_expiry: true,
        shelf_life_days: 365
      },
      {
        name: 'Red Chili Powder',
        category_index: 1, // Spices & Seasonings
        unit_id: 2, // Gram
        reorder_point: 1000.0,
        safety_stock: 500.0,
        vendor_index: 1, // Spice World Distributors
        track_expiry: true,
        shelf_life_days: 365
      },
      {
        name: 'Fresh Milk',
        category_index: 2, // Dairy Products
        unit_id: 3, // Liter
        reorder_point: 20.0,
        safety_stock: 10.0,
        vendor_index: 2, // Dairy Fresh Co.
        track_expiry: true,
        shelf_life_days: 3
      },
      {
        name: 'Paneer',
        category_index: 2, // Dairy Products
        unit_id: 1, // Kilogram
        reorder_point: 2.0,
        safety_stock: 1.0,
        vendor_index: 2, // Dairy Fresh Co.
        track_expiry: true,
        shelf_life_days: 5
      },
      {
        name: 'Basmati Rice',
        category_index: 3, // Grains & Cereals
        unit_id: 1, // Kilogram
        reorder_point: 25.0,
        safety_stock: 10.0,
        vendor_index: 0, // Fresh Veggie Suppliers
        track_expiry: false,
        shelf_life_days: null
      },
      {
        name: 'Cooking Oil',
        category_index: 4, // Beverages (using as general liquids)
        unit_id: 3, // Liter
        reorder_point: 10.0,
        safety_stock: 5.0,
        vendor_index: 0, // Fresh Veggie Suppliers
        track_expiry: true,
        shelf_life_days: 180
      }
    ];

    this.itemIds = [];
    for (const item of items) {
      const result = await this.pool.query(`
        INSERT INTO InventoryItems (
          business_id, name, category_id, standard_unit_id, reorder_point,
          safety_stock, default_vendor_id, track_expiry, shelf_life_days, is_active
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, true)
        ON CONFLICT (business_id, name) DO UPDATE SET
          category_id = EXCLUDED.category_id,
          standard_unit_id = EXCLUDED.standard_unit_id,
          reorder_point = EXCLUDED.reorder_point,
          safety_stock = EXCLUDED.safety_stock,
          default_vendor_id = EXCLUDED.default_vendor_id,
          track_expiry = EXCLUDED.track_expiry,
          shelf_life_days = EXCLUDED.shelf_life_days
        RETURNING item_id
      `, [
        this.businessId,
        item.name,
        this.categoryIds[item.category_index],
        item.unit_id,
        item.reorder_point,
        item.safety_stock,
        this.vendorIds[item.vendor_index],
        item.track_expiry,
        item.shelf_life_days
      ]);

      this.itemIds.push(result.rows[0].item_id);
    }

    console.log(`  ✅ Created 8 inventory items`);
  }

  async createTestInventoryBatches() {
    console.log('📦 Creating inventory batches...');

    const batches = [
      // Tomatoes - 2 batches
      { item_index: 0, quantity: 15.0, unit_cost: 30.0, vendor_index: 0, days_from_now: -2 },
      { item_index: 0, quantity: 8.0, unit_cost: 32.0, vendor_index: 0, days_from_now: -1 },

      // Onions - 1 batch (low stock alert)
      { item_index: 1, quantity: 3.0, unit_cost: 25.0, vendor_index: 0, days_from_now: -3 },

      // Turmeric Powder - 1 batch
      { item_index: 2, quantity: 2000.0, unit_cost: 0.15, vendor_index: 1, days_from_now: -5 },

      // Red Chili Powder - 1 batch (critical stock)
      { item_index: 3, quantity: 400.0, unit_cost: 0.20, vendor_index: 1, days_from_now: -4 },

      // Fresh Milk - 2 batches
      { item_index: 4, quantity: 25.0, unit_cost: 45.0, vendor_index: 2, days_from_now: 0 },
      { item_index: 4, quantity: 15.0, unit_cost: 45.0, vendor_index: 2, days_from_now: -1 },

      // Paneer - 1 batch
      { item_index: 5, quantity: 3.0, unit_cost: 250.0, vendor_index: 2, days_from_now: -1 },

      // Basmati Rice - 1 batch
      { item_index: 6, quantity: 50.0, unit_cost: 80.0, vendor_index: 0, days_from_now: -7 },

      // Cooking Oil - 1 batch
      { item_index: 7, quantity: 20.0, unit_cost: 120.0, vendor_index: 0, days_from_now: -3 }
    ];

    for (const batch of batches) {
      const received_date = new Date();
      received_date.setDate(received_date.getDate() + batch.days_from_now);

      const expiry_date = new Date(received_date);
      const item_index = batch.item_index;

      // Calculate expiry based on shelf life
      if (item_index === 0) expiry_date.setDate(expiry_date.getDate() + 7); // Tomatoes
      else if (item_index === 1) expiry_date.setDate(expiry_date.getDate() + 14); // Onions
      else if (item_index === 2 || item_index === 3) expiry_date.setDate(expiry_date.getDate() + 365); // Spices
      else if (item_index === 4) expiry_date.setDate(expiry_date.getDate() + 3); // Milk
      else if (item_index === 5) expiry_date.setDate(expiry_date.getDate() + 5); // Paneer
      else if (item_index === 7) expiry_date.setDate(expiry_date.getDate() + 180); // Oil

      await this.pool.query(`
        INSERT INTO InventoryBatches (
          item_id, quantity, unit_cost, expiry_date, received_date, vendor_id, is_active
        )
        VALUES ($1, $2, $3, $4, $5, $6, true)
      `, [
        this.itemIds[batch.item_index],
        batch.quantity,
        batch.unit_cost,
        item_index === 6 ? null : expiry_date, // Rice has no expiry
        received_date,
        this.vendorIds[batch.vendor_index]
      ]);
    }

    console.log(`  ✅ Created ${batches.length} inventory batches`);
  }

  async createTestStockInRecords() {
    console.log('📥 Creating stock in records...');

    const stockInRecords = [
      {
        vendor_index: 0,
        total_cost: 1200.0,
        days_ago: 5,
        items: [
          { item_index: 0, quantity: 20.0, unit_cost: 30.0 },
          { item_index: 1, quantity: 15.0, unit_cost: 25.0 }
        ]
      },
      {
        vendor_index: 1,
        total_cost: 800.0,
        days_ago: 3,
        items: [
          { item_index: 2, quantity: 2000.0, unit_cost: 0.15 },
          { item_index: 3, quantity: 1500.0, unit_cost: 0.20 }
        ]
      },
      {
        vendor_index: 2,
        total_cost: 1500.0,
        days_ago: 1,
        items: [
          { item_index: 4, quantity: 30.0, unit_cost: 45.0 },
          { item_index: 5, quantity: 2.0, unit_cost: 250.0 }
        ]
      }
    ];

    for (const record of stockInRecords) {
      const received_date = new Date();
      received_date.setDate(received_date.getDate() - record.days_ago);

      const stockInResult = await this.pool.query(`
        INSERT INTO StockInRecords (
          business_id, received_by_user_id, received_date, vendor_id,
          total_cost, status, entry_method
        )
        VALUES ($1, $2, $3, $4, $5, 'Submitted', 'Manual Entry')
        RETURNING stock_in_id
      `, [
        this.businessId,
        this.managerUserId,
        received_date,
        this.vendorIds[record.vendor_index],
        record.total_cost
      ]);

      const stockInId = stockInResult.rows[0].stock_in_id;

      // Create line items
      for (const item of record.items) {
        await this.pool.query(`
          INSERT INTO StockInLineItems (
            stock_in_id, item_id, raw_item_name_extracted, quantity,
            unit_cost, received_unit_id, is_mapped_to_inventory
          )
          VALUES ($1, $2, $3, $4, $5, $6, true)
        `, [
          stockInId,
          this.itemIds[item.item_index],
          `Raw ${this.itemIds[item.item_index]}`, // Mock raw name
          item.quantity,
          item.unit_cost,
          1 // Default to first unit
        ]);
      }
    }

    console.log(`  ✅ Created ${stockInRecords.length} stock in records`);
  }

  async createTestMenuItems() {
    console.log('🍽️ Creating 10 menu items with recipes...');

    // Create menu categories first
    const menuCategories = ['Main Course', 'Appetizers', 'Beverages', 'Desserts'];
    const menuCategoryIds = [];

    for (const category of menuCategories) {
      try {
        const result = await this.pool.query(`
          INSERT INTO MenuCategories (business_id, name, is_active)
          VALUES ($1, $2, true)
          ON CONFLICT (business_id, name) DO NOTHING
          RETURNING category_id
        `, [this.businessId, category]);

        if (result.rows.length > 0) {
          menuCategoryIds.push(result.rows[0].category_id);
        }
      } catch (error) {
        console.log(`    Warning: Could not insert category ${category}: ${error.message}`);
      }
    }

    // If no categories were inserted (due to conflicts), get existing ones
    if (menuCategoryIds.length === 0) {
      const existingResult = await this.pool.query(`
        SELECT category_id FROM MenuCategories WHERE business_id = $1 ORDER BY category_id
      `, [this.businessId]);

      if (existingResult.rows.length > 0) {
        existingResult.rows.forEach(row => menuCategoryIds.push(row.category_id));
      } else {
        // If still no categories, create at least one default
        const defaultResult = await this.pool.query(`
          INSERT INTO MenuCategories (business_id, name, is_active)
          VALUES ($1, 'General', true)
          RETURNING category_id
        `, [this.businessId]);
        menuCategoryIds.push(defaultResult.rows[0].category_id);
      }
    }

    // Create 10 menu items
    const menuItems = [
      {
        name: 'Paneer Butter Masala',
        category_index: 0,
        price: 280.0,
        servings_per_batch: 4,
        serving_unit_id: 6 // Serving
      },
      {
        name: 'Vegetable Biryani',
        category_index: 0,
        price: 220.0,
        servings_per_batch: 6,
        serving_unit_id: 6 // Serving
      },
      {
        name: 'Masala Chai',
        category_index: 2,
        price: 25.0,
        servings_per_batch: 1,
        serving_unit_id: 10 // Cup
      },
      {
        name: 'Chicken Tikka',
        category_index: 0,
        price: 350.0,
        servings_per_batch: 3,
        serving_unit_id: 6 // Serving
      },
      {
        name: 'Garlic Naan',
        category_index: 1,
        price: 40.0,
        servings_per_batch: 1,
        serving_unit_id: 5 // Piece
      },
      {
        name: 'Lassi',
        category_index: 2,
        price: 50.0,
        servings_per_batch: 1,
        serving_unit_id: 10 // Cup
      },
      {
        name: 'Tandoori Chicken',
        category_index: 0,
        price: 400.0,
        servings_per_batch: 4,
        serving_unit_id: 6 // Serving
      },
      {
        name: 'Paneer Tikka',
        category_index: 0,
        price: 320.0,
        servings_per_batch: 3,
        serving_unit_id: 6 // Serving
      },
      {
        name: 'Veggie Samosa',
        category_index: 1,
        price: 15.0,
        servings_per_batch: 4,
        serving_unit_id: 5 // Piece
      },
      {
        name: 'Sweet Ladoo',
        category_index: 3,
        price: 30.0,
        servings_per_batch: 6,
        serving_unit_id: 5 // Piece
      }
    ];

    // Ingredient mappings for each menu item (inventory item index, quantity needed)
    const ingredientMappings = [
      [[5, 0.3], [2, 0.01], [3, 0.02], [7, 0.05]], // Paneer Butter Masala
      [[6, 0.25], [0, 0.1], [1, 0.1], [3, 0.02], [7, 0.04]], // Vegetable Biryani
      [[4, 0.1], [2, 0.005]], // Masala Chai
      [[4, 0.5], [3, 0.03]], // Chicken Tikka
      [[7, 0.005], [1, 0.05]], // Garlic Naan
      [[4, 0.3], [7, 0.01]], // Lassi
      [[4, 0.4], [3, 0.04]], // Tandoori Chicken
      [[5, 0.25], [3, 0.03]], // Paneer Tikka
      [[0, 0.05], [1, 0.03], [7, 0.01]], // Veggie Samosa
      [[7, 0.02], [3, 0.01]] // Sweet Ladoo
    ];

    this.menuItemIds = [];

    for (let i = 0; i < menuItems.length; i++) {
      const item = menuItems[i];

      // Use appropriate category index, fallback to first available if out of bounds
      const categoryIndex = item.category_index < menuCategoryIds.length ? item.category_index : 0;

      // Generate image URL based on item name
      const imageName = item.name.toLowerCase()
        .replace(/\s+/g, '_')
        .replace(/[^a-z0-9_]/g, '');
      const imageUrl = `/images/${imageName}.jpg`;

      // Create menu item
      const result = await this.pool.query(`
        INSERT INTO MenuItems (
          business_id, name, category_id, price, servings_per_batch,
          serving_unit_id, image_url, is_active
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, true)
        ON CONFLICT (business_id, name) DO UPDATE SET
          price = EXCLUDED.price,
          servings_per_batch = EXCLUDED.servings_per_batch,
          image_url = EXCLUDED.image_url
        RETURNING menu_item_id
      `, [
        this.businessId,
        item.name,
        menuCategoryIds[categoryIndex],
        item.price,
        item.servings_per_batch,
        item.serving_unit_id,
        imageUrl
      ]);

      const menuItemId = result.rows[0].menu_item_id;
      this.menuItemIds.push(menuItemId);

      // Create recipe entry
      await this.pool.query(`
        INSERT INTO Recipes (recipe_id, instructions, estimated_cost, prep_time_minutes, cook_time_minutes)
        VALUES ($1, $2, $3, $4, $5)
        ON CONFLICT (recipe_id) DO UPDATE SET
          instructions = EXCLUDED.instructions,
          estimated_cost = EXCLUDED.estimated_cost
      `, [
        menuItemId,
        `Instructions for preparing ${item.name}`,
        item.price * 0.4, // Estimated cost as 40% of price
        15,
        30
      ]);

      // Create recipe ingredients
      const ingredients = ingredientMappings[i];
      if (ingredients && Array.isArray(ingredients)) {
        for (const [inventoryItemIndex, quantity] of ingredients) {
          if (this.itemIds && this.itemIds[inventoryItemIndex]) {
            await this.pool.query(`
              INSERT INTO RecipeIngredients (recipe_id, item_id, quantity, unit_id, notes)
              VALUES ($1, $2, $3, $4, $5)
              ON CONFLICT (recipe_id, item_id) DO UPDATE SET
                quantity = EXCLUDED.quantity
            `, [
              menuItemId,
              this.itemIds[inventoryItemIndex],
              quantity,
              1, // Default unit (kg)
              `Used in ${item.name}`
            ]);
          }
        }
      }
    }

    console.log(`  ✅ Created 10 menu items with recipes and ingredients`);
  }

  async createTestSalesData() {
    console.log('💰 Creating test sales data...');

    const salesData = [
      {
        transaction_date: new Date(Date.now() - 24 * 60 * 60 * 1000), // Yesterday
        total_amount: 1150.0,
        payment_method: 'Cash',
        items: [
          { menu_item_index: 0, quantity: 2, unit_price: 280.0 },
          { menu_item_index: 1, quantity: 1, unit_price: 220.0 },
          { menu_item_index: 2, quantity: 3, unit_price: 25.0 },
          { menu_item_index: 4, quantity: 4, unit_price: 40.0 },
          { menu_item_index: 8, quantity: 6, unit_price: 15.0 }
        ]
      },
      {
        transaction_date: new Date(), // Today
        total_amount: 925.0,
        payment_method: 'UPI',
        items: [
          { menu_item_index: 3, quantity: 1, unit_price: 350.0 },
          { menu_item_index: 6, quantity: 1, unit_price: 400.0 },
          { menu_item_index: 5, quantity: 1, unit_price: 50.0 },
          { menu_item_index: 9, quantity: 5, unit_price: 30.0 }
        ]
      }
    ];

    for (const sale of salesData) {
      const saleResult = await this.pool.query(`
        INSERT INTO SalesTransactions (
          business_id, transaction_date, total_amount, payment_method,
          processed_by_user_id, status
        )
        VALUES ($1, $2, $3, $4, $5, 'Confirmed')
        RETURNING sale_id
      `, [
        this.businessId,
        sale.transaction_date,
        sale.total_amount,
        sale.payment_method,
        this.ownerUserId
      ]);

      const saleId = saleResult.rows[0].sale_id;

      // Create line items
      for (const item of sale.items) {
        if (this.menuItemIds && this.menuItemIds[item.menu_item_index]) {
          await this.pool.query(`
            INSERT INTO SaleLineItems (
              sale_id, menu_item_id, quantity_sold, unit_price, line_item_amount
            )
            VALUES ($1, $2, $3, $4, $5)
          `, [
            saleId,
            this.menuItemIds[item.menu_item_index],
            item.quantity,
            item.unit_price,
            item.quantity * item.unit_price
          ]);
        }
      }
    }

    console.log(`  ✅ Created ${salesData.length} sales transactions`);
  }

  async createTestWastageReasons() {
    console.log('🗑️ Creating exactly 7 wastage reasons...');

    // Clear existing waste reasons for this business first to avoid duplicates
    await this.pool.query(`
      DELETE FROM WastageReasons WHERE business_id = $1
    `, [this.businessId]);

    // Create exactly 7 unique wastage reasons
    const wastageReasons = [
      {
        reason_label: 'Overcooked',
        reason_category: 'Dish Waste'
      },
      {
        reason_label: 'Customer Return',
        reason_category: 'Dish Waste'
      },
      {
        reason_label: 'Preparation Error',
        reason_category: 'Dish Waste'
      },
      {
        reason_label: 'Spoilage (Prepared)',
        reason_category: 'Dish Waste'
      },
      {
        reason_label: 'Excess Preparation',
        reason_category: 'Dish Waste'
      },
      {
        reason_label: 'Billing Errors',
        reason_category: 'General Waste'
      },
      {
        reason_label: 'No wastage recorded',
        reason_category: 'General Waste'
      }
    ];

    for (const reason of wastageReasons) {
      await this.pool.query(`
        INSERT INTO WastageReasons (business_id, reason_label, reason_category, is_active)
        VALUES ($1, $2, $3, true)
      `, [this.businessId, reason.reason_label, reason.reason_category]);
    }

    console.log(`  ✅ Created exactly ${wastageReasons.length} wastage reasons`);
  }

  async createTestAlerts() {
    console.log('🚨 Creating test alerts...');

    // Create low stock alerts for items that are below reorder point
    const lowStockItems = [
      { item_index: 1, current_quantity: 3.0, threshold_quantity: 10.0 }, // Onions
      { item_index: 3, current_quantity: 400.0, threshold_quantity: 1000.0 } // Red Chili Powder
    ];

    for (const alert of lowStockItems) {
      if (this.itemIds && this.itemIds[alert.item_index]) {
        await this.pool.query(`
          INSERT INTO LowStockAlerts (
            business_id, item_id, current_quantity, threshold_quantity,
            alert_type, status
          )
          VALUES ($1, $2, $3, $4, 'Low Stock', 'open')
        `, [
          this.businessId,
          this.itemIds[alert.item_index],
          alert.current_quantity,
          alert.threshold_quantity
        ]);
      }
    }

    // Create general alerts
    if (this.itemIds && this.itemIds.length >= 4 && this.ownerUserId) {
      await this.pool.query(`
        INSERT INTO Alerts (
          business_id, alert_type, title, description, severity,
          entity_type, entity_id, created_by_user_id
        )
        VALUES
        ($1, 'Stock Alert', 'Low Stock: Onions', 'Onions are running low. Current stock: 3kg, Reorder point: 10kg', 'High', 'InventoryItem', $2, $3),
        ($1, 'Stock Alert', 'Critical Stock: Red Chili Powder', 'Red Chili Powder is critically low. Immediate restocking required.', 'Critical', 'InventoryItem', $4, $3),
        ($1, 'System Update', 'New Feature Available', 'Advanced reporting module is now available for your business.', 'Low', NULL, NULL, NULL)
      `, [this.businessId, this.itemIds[1], this.ownerUserId, this.itemIds[3]]);
    }

    console.log(`  ✅ Created test alerts and low stock alerts`);
  }

  // Connection is managed by the database config module
}

// Export the class for use in other files
module.exports = SeedData;

// Run seed data insertion if this file is executed directly
if (require.main === module) {
  const seeder = new SeedData();
  seeder.insertSeedData()
    .then(() => {
      console.log('✅ Seed data process completed successfully');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Seed data process failed:', error);
      process.exit(1);
    });
}