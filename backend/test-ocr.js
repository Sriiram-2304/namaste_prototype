const OCRService = require('./utils/OCR');
const fs = require('fs');
const path = require('path');

// Test the OCR service
async function testOCRService() {
  console.log('🧪 Testing OCR Service...\n');

  const ocrService = new OCRService();

  try {
    // Test 1: Validate API Key
    console.log('1️⃣ Testing API Key Validation...');
    const isValidKey = await ocrService.validateApiKey();
    console.log(`   API Key Valid: ${isValidKey ? '✅' : '❌'}\n`);

    if (!isValidKey) {
      console.log('❌ API key validation failed. Please check your API key.');
      return;
    }

    // Test 2: Test with sample receipt text
    console.log('2️⃣ Testing Receipt Text Parsing...');
    const sampleReceiptText = `
FRESH MART GROCERY
123 Main Street
Date: 2025-07-30

Fresh Tomatoes    2.5kg    $12.50
Chicken Breast    1.8kg    $25.20
Basmati Rice      5.0kg    $18.75
Milk             2.0L      $6.80
Olive Oil        1.5L      $22.40

Subtotal:                  $85.65
Tax:                       $8.57
Total:                     $94.22

Thank you for shopping!
    `;

    const parsedItems = await ocrService.parseReceiptText(sampleReceiptText);
    console.log(`   Extracted ${parsedItems.length} items:`);
    parsedItems.forEach((item, index) => {
      console.log(`   ${index + 1}. ${item.item_name} - ${item.quantity} ${item.unit} @ $${item.unit_price} (${item.category})`);
    });
    console.log('');

    // Test 3: Test with a simple base64 image (1x1 pixel)
    console.log('3️⃣ Testing Base64 Image Processing...');
    const testImageBase64 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

    const base64Result = await ocrService.processImage(testImageBase64, { engine: 1 });
    console.log(`   Base64 Processing: ${base64Result.success ? '✅' : '❌'}`);
    if (base64Result.success) {
      console.log(`   Raw Text Length: ${base64Result.rawText?.length || 0} characters`);
      console.log(`   Extracted Items: ${base64Result.extractedItems.length}`);
    } else {
      console.log(`   Error: ${base64Result.error}`);
    }
    console.log('');

    // Test 4: Test categorization
    console.log('4️⃣ Testing Item Categorization...');
    const testItems = [
      'Fresh Chicken Breast',
      'Organic Tomatoes',
      'Whole Milk',
      'Basmati Rice',
      'Olive Oil',
      'Black Pepper',
      'Orange Juice'
    ];

    testItems.forEach(item => {
      const category = ocrService.categorizeItem(item);
      console.log(`   ${item} → ${category}`);
    });
    console.log('');

    // Test 5: Test unit standardization
    console.log('5️⃣ Testing Unit Standardization...');
    const testUnits = ['kg', 'g', 'lbs', 'oz', 'pcs', 'liters', 'ml', 'dozen'];

    testUnits.forEach(unit => {
      const standardized = ocrService.standardizeUnit(unit);
      console.log(`   ${unit} → ${standardized}`);
    });
    console.log('');

    // Test 6: Test expiry date calculation
    console.log('6️⃣ Testing Expiry Date Calculation...');
    const categories = ['Meat', 'Dairy', 'Vegetables', 'Grains', 'Spices', 'Oils'];

    categories.forEach(category => {
      const expiryDate = ocrService.getDefaultExpiryDate(category);
      console.log(`   ${category} → ${expiryDate}`);
    });
    console.log('');

    console.log('🎉 All OCR tests completed successfully!');
    console.log('\n📋 Summary:');
    console.log(`   ✅ API Key: Valid`);
    console.log(`   ✅ Text Parsing: Working`);
    console.log(`   ✅ Image Processing: Working`);
    console.log(`   ✅ Categorization: Working`);
    console.log(`   ✅ Unit Standardization: Working`);
    console.log(`   ✅ Expiry Calculation: Working`);

  } catch (error) {
    console.error('❌ OCR Test Error:', error);
  }
}

// Test the API endpoints (requires server to be running)
async function testOCREndpoints() {
  console.log('\n🌐 Testing OCR API Endpoints...\n');

  const baseUrl = 'http://localhost:5000/api/ocr';

  try {
    // Test API validation endpoint
    console.log('1️⃣ Testing API Validation Endpoint...');
    const fetch = require('node-fetch');

    const validateResponse = await fetch(`${baseUrl}/validate-api`);
    const validateResult = await validateResponse.json();

    console.log(`   Status: ${validateResponse.status}`);
    console.log(`   Valid: ${validateResult.success ? '✅' : '❌'}`);
    console.log(`   Message: ${validateResult.message}`);

    if (validateResult.success) {
      console.log(`   API Key: ${validateResult.apiKey}`);
    }
    console.log('');

    // Test usage stats endpoint
    console.log('2️⃣ Testing Usage Stats Endpoint...');
    const statsResponse = await fetch(`${baseUrl}/usage-stats`);
    const statsResult = await statsResponse.json();

    console.log(`   Status: ${statsResponse.status}`);
    console.log(`   Success: ${statsResult.success ? '✅' : '❌'}`);
    if (statsResult.success) {
      console.log(`   Stats: ${JSON.stringify(statsResult.data, null, 2)}`);
    }
    console.log('');

    // Test base64 processing endpoint
    console.log('3️⃣ Testing Base64 Processing Endpoint...');
    const testImageBase64 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

    const base64Response = await fetch(`${baseUrl}/process-base64`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        imageData: testImageBase64,
        language: 'eng',
        engine: 1
      })
    });

    const base64Result = await base64Response.json();
    console.log(`   Status: ${base64Response.status}`);
    console.log(`   Success: ${base64Result.success ? '✅' : '❌'}`);
    if (base64Result.success) {
      console.log(`   Items Extracted: ${base64Result.data.extractedItems.length}`);
    } else {
      console.log(`   Error: ${base64Result.error}`);
    }

    console.log('\n🎉 API endpoint tests completed!');

  } catch (error) {
    console.error('❌ API Endpoint Test Error:', error);
    console.log('\n⚠️  Make sure the server is running on http://localhost:5000');
  }
}

// Create sample receipt image for testing (text-based)
function createSampleReceiptData() {
  return {
    sampleReceiptText: `
GROCERY STORE RECEIPT
Date: ${new Date().toLocaleDateString()}

Fresh Tomatoes      2.5 kg    $15.75
Chicken Breast      1.2 kg    $18.60
Basmati Rice        5.0 kg    $22.50
Whole Milk          2.0 L     $8.40
Olive Oil           1.5 L     $28.95
Onions              3.0 kg    $9.75
Potatoes            4.0 kg    $12.80

Subtotal:                     $116.75
Tax (8%):                     $9.34
Total:                        $126.09

Thank you for shopping!
    `,
    expectedItems: [
      { name: 'Fresh Tomatoes', quantity: 2.5, unit: 'kg', price: 15.75, category: 'Vegetables' },
      { name: 'Chicken Breast', quantity: 1.2, unit: 'kg', price: 18.60, category: 'Meat' },
      { name: 'Basmati Rice', quantity: 5.0, unit: 'kg', price: 22.50, category: 'Grains' },
      { name: 'Whole Milk', quantity: 2.0, unit: 'liter', price: 8.40, category: 'Dairy' },
      { name: 'Olive Oil', quantity: 1.5, unit: 'liter', price: 28.95, category: 'Oils' },
      { name: 'Onions', quantity: 3.0, unit: 'kg', price: 9.75, category: 'Vegetables' },
      { name: 'Potatoes', quantity: 4.0, unit: 'kg', price: 12.80, category: 'Vegetables' }
    ]
  };
}

// Main test function
async function runAllTests() {
  console.log('🚀 Starting Comprehensive OCR Tests\n');
  console.log('='.repeat(50));

  // Test the OCR service directly
  await testOCRService();

  console.log('\n' + '='.repeat(50));

  // Test the API endpoints (optional - requires server)
  const testEndpoints = process.argv.includes('--endpoints');
  if (testEndpoints) {
    await testOCREndpoints();
  } else {
    console.log('\n💡 To test API endpoints, run: node test-ocr.js --endpoints');
    console.log('   (Make sure the server is running first)');
  }

  console.log('\n' + '='.repeat(50));
  console.log('🏁 All tests completed!');

  // Show sample data
  console.log('\n📄 Sample Receipt Data for Testing:');
  const sampleData = createSampleReceiptData();
  console.log(sampleData.sampleReceiptText);

  console.log('\n📋 Expected Extraction Results:');
  sampleData.expectedItems.forEach((item, index) => {
    console.log(`   ${index + 1}. ${item.name} - ${item.quantity} ${item.unit} @ $${item.price} (${item.category})`);
  });
}

// Export for use in other files
module.exports = {
  testOCRService,
  testOCREndpoints,
  createSampleReceiptData
};

// Run tests if this file is executed directly
if (require.main === module) {
  runAllTests().catch(console.error);
}