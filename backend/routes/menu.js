const express = require('express');
const router = express.Router();
const { pool } = require('../config/database');

// GET /api/menu/items - Get all menu items
router.get('/items', async (req, res) => {
  try {
    const query = `
      SELECT 
        mi.menu_item_id as id,
        mi.name,
        mi.price,
        mi.servings_per_batch,
        mi.is_active,
        mi.image_url,
        mc.name as category,
        gu.unit_name as serving_unit,
        mi.created_at,
        mi.updated_at
      FROM MenuItems mi
      LEFT JOIN MenuCategories mc ON mi.category_id = mc.category_id
      LEFT JOIN GlobalUnits gu ON mi.serving_unit_id = gu.unit_id
      WHERE mi.is_active = true AND mi.business_id = 1
      ORDER BY mc.name, mi.name
    `;
    
    const result = await pool.query(query);
    
    // Use actual images if available, fallback to placeholder
    // Get the server's host and port from the request
    const protocol = req.protocol;
    const host = req.get('host');
    const baseUrl = `${protocol}://${host}`;
    const itemsWithImages = result.rows.map(item => {
      // Generate clean image name based on item name
      const cleanImageName = item.name.toLowerCase()
        .replace(/\s+/g, '_')
        .replace(/[^a-z0-9_]/g, '') + '.jpg';
      
      // Primary image URL - use the clean filename from uploads
      const imageUrl = `${baseUrl}/uploads/menu-items/original/${cleanImageName}`;
      
      // Fallback to static images directory
      const staticImageUrl = `${baseUrl}/images/${cleanImageName}`;
      
      // Create a simple data URI placeholder (orange background with white text)
      const createDataUriPlaceholder = (text) => {
        const canvas = `<svg width="300" height="200" xmlns="http://www.w3.org/2000/svg">
          <rect width="300" height="200" fill="#ff6b35"/>
          <text x="150" y="105" font-family="Roboto" font-size="16" fill="white" text-anchor="middle">${text}</text>
        </svg>`;
        return `data:image/svg+xml;base64,${Buffer.from(canvas).toString('base64')}`;
      };
      
      const placeholderUrl = createDataUriPlaceholder(item.name.substring(0, 8));
      
      return {
        ...item,
        img: imageUrl,
        fallback_img: staticImageUrl,
        placeholder_img: placeholderUrl
      };
    });
    
    res.status(200).json({
      success: true,
      data: itemsWithImages,
      count: itemsWithImages.length
    });
  } catch (error) {
    console.error('Error fetching menu items:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch menu items',
      details: error.message
    });
  }
});

// GET /api/menu/categories - Get all menu categories
router.get('/categories', async (req, res) => {
  try {
    const query = `
      SELECT 
        category_id as id,
        name,
        is_active,
        created_at
      FROM MenuCategories
      WHERE is_active = true AND business_id = 1
      ORDER BY name
    `;
    
    const result = await pool.query(query);
    
    res.status(200).json({
      success: true,
      data: result.rows,
      count: result.rows.length
    });
  } catch (error) {
    console.error('Error fetching menu categories:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch menu categories',
      details: error.message
    });
  }
});

// GET /api/menu/test-image - Test image accessibility
router.get('/test-image/:filename', async (req, res) => {
  try {
    const { filename } = req.params;
    const fs = require('fs');
    const path = require('path');
    
    // Check if image exists in uploads
    const uploadPath = path.join(__dirname, '..', 'uploads', 'menu-items', 'original', filename);
    const staticPath = path.join(__dirname, '..', 'images', filename);
    
    let imagePath = null;
    let imageType = null;
    
    if (fs.existsSync(uploadPath)) {
      imagePath = uploadPath;
      imageType = 'uploaded';
    } else if (fs.existsSync(staticPath)) {
      imagePath = staticPath;
      imageType = 'static';
    }
    
    if (imagePath) {
      const stats = fs.statSync(imagePath);
      res.json({
        success: true,
        filename,
        type: imageType,
        path: imagePath,
        size: stats.size,
        exists: true
      });
    } else {
      res.json({
        success: false,
        filename,
        exists: false,
        message: 'Image not found in uploads or static directories'
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

module.exports = router;