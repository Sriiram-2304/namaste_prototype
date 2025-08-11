const UnitMappingService = require('../services/unitMappingService');

async function simpleTest() {
  console.log('🧪 Simple Unit Mapping Test...\n');
  
  try {
    const businessId = 1;
    
    // Test 1: Save kitchen units
    console.log('1️⃣ Testing kitchen units save...');
    const kitchenUnits = {
      tsp: { value: '5', unit: 'ml' },
      tbsp: { value: '15', unit: 'ml' },
      cup: { value: '250', unit: 'ml' },
      bowl: { value: '400', unit: 'ml' }
    };
    
    const savedUnits = await UnitMappingService.saveKitchenUnits(businessId, kitchenUnits);
    console.log(`✅ Saved ${savedUnits.length} kitchen units`);
    
    // Test 2: Retrieve kitchen units
    console.log('\n2️⃣ Testing kitchen units retrieval...');
    const retrievedUnits = await UnitMappingService.getKitchenUnits(businessId);
    console.log('✅ Retrieved units:', JSON.stringify(retrievedUnits, null, 2));
    
    // Test 3: Save supplier conversions
    console.log('\n3️⃣ Testing supplier conversions save...');
    const supplierConversions = [
      { item: 'Olive Oil', containerType: 'carton', quantity: 1000, unit: 'ml' },
      { item: 'Rice', containerType: 'bag', quantity: 25, unit: 'kg' }
    ];
    
    const savedConversions = await UnitMappingService.saveSupplierConversions(businessId, supplierConversions);
    console.log(`✅ Saved ${savedConversions.length} supplier conversions`);
    
    // Test 4: Retrieve supplier conversions
    console.log('\n4️⃣ Testing supplier conversions retrieval...');
    const retrievedConversions = await UnitMappingService.getSupplierConversions(businessId);
    console.log('✅ Retrieved conversions:', JSON.stringify(retrievedConversions, null, 2));
    
    // Test 5: Get global units
    console.log('\n5️⃣ Testing global units...');
    const globalUnits = await UnitMappingService.getGlobalUnits();
    console.log(`✅ Found ${globalUnits.length} global units`);
    
    // Test 6: Complete setup
    console.log('\n6️⃣ Testing setup completion...');
    const setupResult = await UnitMappingService.completeSetup(businessId);
    console.log('✅ Setup completed:', JSON.stringify(setupResult, null, 2));
    
    console.log('\n🎉 All tests passed successfully!');
    return true;
    
  } catch (error) {
    console.error('\n❌ Test failed:', error.message);
    console.error('Stack:', error.stack);
    return false;
  }
}

// Run the test
if (require.main === module) {
  simpleTest()
    .then(success => {
      process.exit(success ? 0 : 1);
    })
    .catch(error => {
      console.error('💥 Test execution failed:', error);
      process.exit(1);
    });
}

module.exports = simpleTest;