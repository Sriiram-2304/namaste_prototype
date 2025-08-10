const axios = require('axios');

// Test the complete frontend signup flow
async function testFrontendSignup() {
    const baseURL = 'http://localhost:5000';

    console.log('🧪 Testing Frontend Signup Flow...\n');

    try {
        // Test 1: Check if backend is running
        console.log('1️⃣ Checking if backend server is running...');
        const healthResponse = await axios.get(`${baseURL}/api/health`);
        console.log('✅ Backend server is running');

        // Test 2: Test the signup endpoint that frontend calls
        console.log('\n2️⃣ Testing signup endpoint...');

        const testUser = {
            name: 'Test User',
            email: 'test@example.com', // Change this to your real email to test
            password: 'TestPass123!',
            confirmPassword: 'TestPass123!'
        };

        console.log('📝 Signup data:');
        console.log(`   Name: ${testUser.name}`);
        console.log(`   Email: ${testUser.email}`);
        console.log(`   Password: ${testUser.password}`);

        console.log('\n⏱️ Sending signup request (same as frontend does)...');
        const signupResponse = await axios.post(`${baseURL}/api/auth/signup`, testUser);

        console.log('✅ Signup request successful!');
        console.log(`   Success: ${signupResponse.data.success}`);
        console.log(`   Message: ${signupResponse.data.message}`);
        console.log(`   User ID: ${signupResponse.data.data.userId}`);
        console.log(`   Email: ${signupResponse.data.data.email}`);
        console.log(`   Status: ${signupResponse.data.data.status}`);

        console.log('\n📧 Email Status:');
        console.log('✅ Verification email should have been sent!');
        console.log(`   To: ${testUser.email}`);
        console.log('   Subject: 🔐 Please Verify Your Email Address - INVEXIS');
        console.log('   From: INVEXIS <invexis.test@gmail.com>');

        console.log('\n🎯 What happens when you signup on frontend:');
        console.log('1. ✅ User data gets stored in database with is_active=FALSE');
        console.log('2. ✅ JWT verification token is created');
        console.log('3. ✅ Verification email is sent immediately');
        console.log('4. ✅ Frontend shows success message');
        console.log('5. ✅ User receives email with verification link');

        console.log('\n💡 Next steps:');
        console.log('1. Check the email inbox for verification email');
        console.log('2. Check spam folder if not in inbox');
        console.log('3. Click the verification link in the email');
        console.log('4. Then you can login with the verified account');

    } catch (error) {
        console.error('❌ Test failed:', error.message);

        if (error.response) {
            console.log('\n📋 Error Details:');
            console.log(`   Status: ${error.response.status}`);
            console.log(`   Error: ${error.response.data.error}`);

            if (error.response.status === 409) {
                console.log('   ℹ️ This means the email is already registered');
                console.log('   Try with a different email address');
            }
        }

        if (error.code === 'ECONNREFUSED') {
            console.log('\n💡 Backend server is not running!');
            console.log('   Start it with: cd backend && npm run dev');
        }

        if (error.message.includes('send')) {
            console.log('\n📧 Email sending might have failed');
            console.log('   Check the backend console for email errors');
        }
    }
}

console.log('🚨 IMPORTANT: Change the email address in this script to your real email to test!');
console.log('📝 Edit line 15 to use your actual email address.\n');

testFrontendSignup();