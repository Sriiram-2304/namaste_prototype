const axios = require('axios');

const BASE_URL = 'http://localhost:5000/api/unit-mapping';
const TEST_BUSINESS_ID = 1;

class APITester {

    async testKitchenUnitsAPI() {
        console.log('🧪 Testing Kitchen Units API...');

        try {
            // Test saving kitchen units
            const kitchenUnitsData = {
                businessId: TEST_BUSINESS_ID,
                units: {
                    tsp: { value: '5', unit: 'ml' },
                    tbsp: { value: '15', unit: 'ml' },
                    cup: { value: '250', unit: 'ml' },
                    bowl: { value: '400', unit: 'ml' }
                }
            };

            console.log('  📤 Saving kitchen units...');
            const saveResponse = await axios.post(`${BASE_URL}/kitchen-units`, kitchenUnitsData);
            console.log('  ✅ Save response:', saveResponse.data);

            // Test retrieving kitchen units
            console.log('  📥 Retrieving kitchen units...');
            const getResponse = await axios.get(`${BASE_URL}/kitchen-units/${TEST_BUSINESS_ID}`);
            console.log('  ✅ Get response:', getResponse.data);

            return true;
        } catch (error) {
            console.error('  ❌ Kitchen Units API test failed:', error.response?.data || error.message);
            return false;
        }
    }

    async testSupplierConversionsAPI() {
        console.log('\n🧪 Testing Supplier Conversions API...');

        try {
            // Test saving supplier conversions
            const supplierData = {
                businessId: TEST_BUSINESS_ID,
                conversions: [
                    { item: 'Olive Oil', containerType: 'carton', quantity: 1000, unit: 'ml' },
                    { item: 'Rice', containerType: 'bag', quantity: 25, unit: 'kg' }
                ]
            };

            console.log('  📤 Saving supplier conversions...');
            const saveResponse = await axios.post(`${BASE_URL}/supplier-conversions`, supplierData);
            console.log('  ✅ Save response:', saveResponse.data);

            // Test retrieving supplier conversions
            console.log('  📥 Retrieving supplier conversions...');
            const getResponse = await axios.get(`${BASE_URL}/supplier-conversions/${TEST_BUSINESS_ID}`);
            console.log('  ✅ Get response:', getResponse.data);

            return true;
        } catch (error) {
            console.error('  ❌ Supplier Conversions API test failed:', error.response?.data || error.message);
            return false;
        }
    }

    async testGlobalUnitsAPI() {
        console.log('\n🧪 Testing Global Units API...');

        try {
            console.log('  📥 Retrieving global units...');
            const response = await axios.get(`${BASE_URL}/global-units`);
            console.log(`  ✅ Found ${response.data.data.length} global units`);

            // Show first few units
            const units = response.data.data.slice(0, 5);
            units.forEach(unit => {
                console.log(`    - ${unit.unit_name} (${unit.unit_symbol}) - ${unit.unit_type}`);
            });

            return true;
        } catch (error) {
            console.error('  ❌ Global Units API test failed:', error.response?.data || error.message);
            return false;
        }
    }

    async testSetupCompletionAPI() {
        console.log('\n🧪 Testing Setup Completion API...');

        try {
            // Test setup status
            console.log('  📊 Checking setup status...');
            const statusResponse = await axios.get(`${BASE_URL}/setup-status/${TEST_BUSINESS_ID}`);
            console.log('  ✅ Setup status:', statusResponse.data);

            // Test completing setup
            console.log('  🎯 Completing setup...');
            const completeResponse = await axios.post(`${BASE_URL}/complete-setup`, {
                businessId: TEST_BUSINESS_ID
            });
            console.log('  ✅ Setup completion:', completeResponse.data);

            return true;
        } catch (error) {
            console.error('  ❌ Setup Completion API test failed:', error.response?.data || error.message);
            return false;
        }
    }

    async runAllTests() {
        console.log('🚀 Starting API Endpoint Tests...\n');

        const results = {
            kitchenUnits: false,
            supplierConversions: false,
            globalUnits: false,
            setupCompletion: false
        };

        try {
            results.kitchenUnits = await this.testKitchenUnitsAPI();
            results.supplierConversions = await this.testSupplierConversionsAPI();
            results.globalUnits = await this.testGlobalUnitsAPI();
            results.setupCompletion = await this.testSetupCompletionAPI();

            console.log('\n📊 Test Results Summary:');
            Object.entries(results).forEach(([test, passed]) => {
                console.log(`  ${passed ? '✅' : '❌'} ${test}: ${passed ? 'PASSED' : 'FAILED'}`);
            });

            const passedCount = Object.values(results).filter(Boolean).length;
            const totalCount = Object.keys(results).length;

            console.log(`\n🎯 Overall: ${passedCount}/${totalCount} tests passed`);

            if (passedCount === totalCount) {
                console.log('🎉 All API tests passed successfully!');
                return true;
            } else {
                console.log('⚠️ Some API tests failed. Check the logs above.');
                return false;
            }

        } catch (error) {
            console.error('💥 API testing failed:', error.message);
            return false;
        }
    }
}

// Helper function to wait for server to be ready
async function waitForServer(maxAttempts = 10) {
    for (let i = 0; i < maxAttempts; i++) {
        try {
            await axios.get('http://localhost:5000/api/health');
            console.log('✅ Server is ready');
            return true;
        } catch (error) {
            console.log(`⏳ Waiting for server... (attempt ${i + 1}/${maxAttempts})`);
            await new Promise(resolve => setTimeout(resolve, 2000));
        }
    }
    console.error('❌ Server not ready after maximum attempts');
    return false;
}

// Run tests if this file is executed directly
if (require.main === module) {
    (async () => {
        console.log('🔄 Waiting for server to be ready...');

        const serverReady = await waitForServer();
        if (!serverReady) {
            console.error('💥 Cannot run tests - server not available');
            process.exit(1);
        }

        const tester = new APITester();
        const success = await tester.runAllTests();

        process.exit(success ? 0 : 1);
    })();
}

module.exports = APITester;