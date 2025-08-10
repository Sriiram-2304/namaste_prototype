const express = require('express');
const router = express.Router();
const { pool } = require('../config/database');

// GET /api/users/staff - Get all staff members
router.get('/staff', async (req, res) => {
  try {
    const query = `
      SELECT 
        u.user_id as id,
        u.name,
        u.email,
        u.phone_number,
        r.role_name as role,
        u.is_active,
        u.created_at
      FROM Users u
      LEFT JOIN Roles r ON u.role_id = r.role_id
      WHERE u.business_id = 1 AND u.is_active = true
      ORDER BY r.role_name, u.name
    `;
    
    const result = await pool.query(query);
    
    res.status(200).json({
      success: true,
      data: result.rows,
      count: result.rows.length
    });
  } catch (error) {
    console.error('Error fetching staff members:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch staff members',
      details: error.message
    });
  }
});

module.exports = router;