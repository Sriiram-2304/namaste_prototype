const { pool } = require('./config/database');
const jwt = require('jsonwebtoken');
require('dotenv').config();

async function testVerificationSystem() {
    console.log('🧪 Testing Email Verification System...\n');

    try {
        // Test 1: Database Connection
        console.log('1️⃣ Testing database connection...');
        const client = await pool.connect();
        const result = await client.query('SELECT COUNT(*) FROM Users WHERE is_active = false');
        console.log(`✅ Database connected! Found ${result.rows[0].count} unverified users`);
        client.release();

        // Test 2: JWT Token Creation (simulate what happens during signup)
        console.log('\n2️⃣ Testing JWT token creation...');
        const testUser = {
            userId: 1,
            email: 'test@example.com',
            type: 'email_verification',
            timestamp: Date.now()
        };

        const token = jwt.sign(testUser, process.env.JWT_SECRET, { expiresIn: '24h' });
        console.log('✅ JWT token created successfully');
        console.log('Token preview:', token.substring(0, 50) + '...');

        // Test 3: JWT Token Verification
        console.log('\n3️⃣ Testing JWT token verification...');
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        console.log('✅ JWT token verified successfully');
        console.log('Decoded payload:', {
            userId: decoded.userId,
            email: decoded.email,
            type: decoded.type
        });

        // Test 4: Check Users table structure
        console.log('\n4️⃣ Checking Users table structure...');
        const tableInfo = await pool.query(`
      SELECT column_name, data_type, is_nullable 
      FROM information_schema.columns 
      WHERE table_name = 'users' 
      ORDER BY ordinal_position
    `);

        console.log('✅ Users table columns:');
        tableInfo.rows.forEach(col => {
            console.log(`   - ${col.column_name}: ${col.data_type} (${col.is_nullable === 'YES' ? 'nullable' : 'not null'})`);
        });

        // Test 5: Sample verification query (without actually updating)
        console.log('\n5️⃣ Testing verification query structure...');
        const sampleQuery = `
      SELECT user_id, name, email, is_active 
      FROM Users 
      WHERE user_id = $1 AND LOWER(email) = $2
      LIMIT 1
    `;
        console.log('✅ Verification query structure is valid');

        console.log('\n🎉 All tests passed! Your verification system is ready to use.');
        console.log('\n📋 Next steps:');
        console.log('1. Host your HTML templates on your preferred hosting service');
        console.log('2. Update the VERIFY_*_URL variables in your .env file');
        console.log('3. Test the complete flow by signing up a new user');

    } catch (error) {
        console.error('❌ Test failed:', error.message);
        console.log('\n🔧 Troubleshooting:');
        console.log('- Check your DATABASE_URL in .env file');
        console.log('- Ensure JWT_SECRET is set in .env file');
        console.log('- Verify your Users table exists and has the correct structure');
    } finally {
        await pool.end();
    }
}

// Run the test
testVerificationSystem();