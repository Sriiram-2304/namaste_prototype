const bcrypt = require('bcrypt');
const path = require('path');

// Load environment variables from the correct path
require('dotenv').config({ path: path.join(__dirname, '.env') });

const { pool } = require('./config/database');

// Create real test users with actual passwords for login testing
async function createTestUsers() {
    console.log('👥 Creating real test users for login...\n');

    try {
        // Test user credentials
        const testUsers = [
            {
                name: 'Test Owner',
                email: 'owner@test.com',
                password: 'Owner123!',
                role: 'Owner'
            },
            {
                name: 'Test Manager',
                email: 'manager@test.com',
                password: 'Manager123!',
                role: 'Manager'
            },
            {
                name: 'John Doe',
                email: 'john@example.com',
                password: 'Password123!',
                role: 'User'
            }
        ];

        for (const user of testUsers) {
            console.log(`Creating user: ${user.name} (${user.email})`);

            // Hash the password
            const hashedPassword = await bcrypt.hash(user.password, 12);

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
                user.email,           // email
                hashedPassword,       // password_hash
                user.name,           // name
                1,                   // role_id (default user role)
                true                 // is_active (TRUE - verified)
            ]);

            const createdUser = result.rows[0];
            console.log(`✅ User created/updated:`);
            console.log(`   ID: ${createdUser.user_id}`);
            console.log(`   Email: ${createdUser.email}`);
            console.log(`   Name: ${createdUser.name}`);
            console.log(`   Active: ${createdUser.is_active}`);
            console.log(`   Password: ${user.password}`);
            console.log('');
        }

        console.log('🎉 Test users created successfully!\n');
        console.log('📋 Login Credentials:');
        console.log('─'.repeat(50));

        testUsers.forEach(user => {
            console.log(`Email: ${user.email}`);
            console.log(`Password: ${user.password}`);
            console.log(`Role: ${user.role}`);
            console.log('─'.repeat(30));
        });

        console.log('\n💡 You can now use these credentials to test login!');
        console.log('🔐 All accounts are verified (is_active = TRUE)');

    } catch (error) {
        console.error('❌ Failed to create test users:', error.message);
    } finally {
        await pool.end();
    }
}

createTestUsers();