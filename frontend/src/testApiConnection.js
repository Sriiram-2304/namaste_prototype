// Simple test to verify API connection
import UnitMappingService from './services/unitMappingService';

const testApiConnection = async () => {
    console.log('🧪 Testing API Connection...');

    try {
        // Test 1: Get global units
        console.log('1️⃣ Testing global units API...');
        const units = await UnitMappingService.getGlobalUnits();
        console.log(`✅ Found ${units.length} global units`);

        // Test 2: Get kitchen units
        console.log('2️⃣ Testing kitchen units API...');
        const kitchenUnits = await UnitMappingService.getKitchenUnits(1);
        console.log('✅ Kitchen units:', kitchenUnits);

        // Test 3: Get supplier conversions
        console.log('3️⃣ Testing supplier conversions API...');
        const supplierConversions = await UnitMappingService.getSupplierConversions(1);
        console.log('✅ Supplier conversions:', supplierConversions);

        // Test 4: Get setup status
        console.log('4️⃣ Testing setup status API...');
        const setupStatus = await UnitMappingService.getSetupStatus(1);
        console.log('✅ Setup status:', setupStatus);

        console.log('🎉 All API tests passed!');
        return true;

    } catch (error) {
        console.error('❌ API test failed:', error);
        return false;
    }
};

// Export for use in components
export default testApiConnection;

// Run test if this file is executed directly
if (typeof window !== 'undefined') {
    window.testApiConnection = testApiConnection;
}