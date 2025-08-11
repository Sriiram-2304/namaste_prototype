// Simple script to add a single test user - run from backend directory
const bcrypt = require('bcrypt');
require('dotenv').config(); // This will load from backend/.env
const { pool } = require('./config/database');

async function addTestUser() {
  console.log('👤 Adding test user for login...\n');

  try {
    const testUser = {
      name: 'Test User',
      email: 'test@example.com',
      password: 'Test123!'
    };

    console.log('🔐 Creating user with credentials:');
    console.log(`   Email: ${testUser.email}`);
    console.log(`   Password: ${testUser.password}`);
    console.log('');

    // Hash the password
    const hashedPassword = await bcrypt.hash(testUser.password, 12);

    // Insert user with is_active = TRUE (verified)
    const result = await pool.query(`
      INSERT INTO Users (
        business_id, 
        email, 
        password_hash, 
        name, 
        role_id, 
        is_active, 
        created_at, 
        updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())
      ON CONFLICT (email) DO UPDATE SET
        password_hash = EXCLUDED.password_hash,
        name = EXCLUDED.name,
        is_active = EXCLUDED.is_active
      RETURNING user_id, email, name, is_active
    `, [
      1,                    // business_id
      testUser.email,       // email
      hashedPassword,       // password_hash
      testUser.name,        // name
      1,                   // role_id
      true                 // is_active (TRUE - verified)
    ]);

    const createdUser = result.rows[0];
    console.log('✅ Test user created successfully!');
    console.log(`   User ID: ${createdUser.user_id}`);
    console.log(`   Email: ${createdUser.email}`);
    console.log(`   Name: ${createdUser.name}`);
    console.log(`   Active: ${createdUser.is_active}`);
    console.log('');

    console.log('🎉 Ready to test login!');
    console.log('─'.repeat(30));
    console.log(`📧 Email: ${testUser.email}`);
    console.log(`🔑 Password: ${testUser.password}`);
    console.log('─'.repeat(30));
    console.log('');
    console.log('💡 Use these credentials in your login form to test the real login system!');

  } catch (error) {
    console.error('❌ Failed to create test user:', error.message);
    
    if (error.message.includes('DATABASE_URL')) {
      console.log('\n🔧 Make sure you are running this from the backend directory:');
      console.log('   cd backend');
      console.log('   node add-test-user.js');
    }
  } finally {
    await pool.end();
  }
}

addTestUser();