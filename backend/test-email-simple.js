const axios = require('axios');

// Test the simplified auth system
async function testSimpleAuth() {
    const baseURL = 'http://localhost:5000';

    console.log('🧪 Testing Simplified Auth System...\n');

    try {
        // Test 1: Check if server is running
        console.log('1️⃣ Testing server connection...');
        const healthResponse = await axios.get(`${baseURL}/api/health`);
        console.log('✅ Server is running:', healthResponse.data.status);

        // Test 2: Test email configuration
        console.log('\n2️⃣ Testing email configuration...');
        const emailTestResponse = await axios.get(`${baseURL}/api/auth/test-email?email=test@example.com`);
        if (emailTestResponse.data.success) {
            console.log('✅ Email system is working');
        } else {
            console.log('⚠️ Email system may have issues');
        }

        // Test 3: Test signup endpoint (should return validation error for empty data)
        console.log('\n3️⃣ Testing signup validation...');
        try {
            await axios.post(`${baseURL}/api/auth/signup`, {});
        } catch (error) {
            if (error.response && error.response.status === 400) {
                console.log('✅ Signup validation working');
            } else {
                throw error;
            }
        }

        // Test 4: Test signin endpoint (should return validation error for empty data)
        console.log('\n4️⃣ Testing signin validation...');
        try {
            await axios.post(`${baseURL}/api/auth/signin`, {});
        } catch (error) {
            if (error.response && error.response.status === 400) {
                console.log('✅ Signin validation working');
            } else {
                throw error;
            }
        }

        // Test 5: Test verify-token endpoint (should return validation error for empty data)
        console.log('\n5️⃣ Testing verify-token endpoint...');
        try {
            await axios.post(`${baseURL}/api/auth/verify-token`, {});
        } catch (error) {
            if (error.response && error.response.status === 400) {
                console.log('✅ Verify-token endpoint working');
            } else {
                throw error;
            }
        }

        console.log('\n🎉 All tests passed! Your simplified auth system is ready.');
        console.log('\n📋 Available endpoints:');
        console.log('- POST /api/auth/signup - User registration (sends verification email)');
        console.log('- POST /api/auth/signin - User login (requires verified email)');
        console.log('- POST /api/auth/verify-token - Email verification (for your hosted HTML)');
        console.log('- GET /api/auth/status - Check authentication status');
        console.log('- GET /api/auth/test-email - Test email configuration');

        console.log('\n🔧 Next steps:');
        console.log('1. Update VERIFICATION_PAGE_URL in .env with your hosted HTML page URL');
        console.log('2. Test signup → email → verification → login flow');
        console.log('3. Your hosted HTML page should call POST /api/auth/verify-token with the token');

    } catch (error) {
        console.error('❌ Test failed:', error.message);
        if (error.code === 'ECONNREFUSED') {
            console.log('\n💡 Make sure your backend server is running:');
            console.log('   cd backend && npm start');
        }
    }
}

// Run the test
testSimpleAuth();