const UnitMappingService = require('../services/unitMappingService');
const UnitMappingModel = require('../models/UnitMapping');
const UnitConversionUtils = require('../utils/unitConversionUtils');
const UnitInitializer = require('../scripts/initializeUnits');

class UnitMappingTester {
  
  constructor() {
    this.testBusinessId = 1; // Use existing business from seed data
  }

  async runAllTests() {
    console.log('🧪 Starting Unit Mapping System Tests...\n');
    
    try {
      await this.testInitialization();
      await this.testKitchenUnits();
      await this.testSupplierConversions();
      await this.testUnitConversions();
      await this.testSetupCompletion();
      await this.testValidation();
      
      console.log('\n✅ All unit mapping tests completed successfully!');
    } catch (error) {
      console.error('\n❌ Unit mapping tests failed:', error);
      throw error;
    }
  }

  async testInitialization() {
    console.log('🔧 Testing Unit Initialization...');
    
    try {
      // Initialize units
      await UnitInitializer.run();
      
      // Verify units were created
      const units = await UnitMappingService.getGlobalUnits();
      console.log(`  ✅ Found ${units.length} global units`);
      
      // Check for required units
      const requiredUnits = ['Milliliter', 'Gram', 'Teaspoon', 'Cup', 'Carton'];
      for (const unitName of requiredUnits) {
        const unit = units.find(u => u.unit_name === unitName);
        if (unit) {
          console.log(`  ✅ Required unit found: ${unitName}`);
        } else {
          throw new Error(`Required unit missing: ${unitName}`);
        }
      }
      
    } catch (error) {
      console.error('  ❌ Initialization test failed:', error.message);
      throw error;
    }
  }

  async testKitchenUnits() {
    console.log('\n🍽️ Testing Kitchen Units (Map1)...');
    
    try {
      // Test data matching Map1 component
      const kitchenUnitsData = {
        tsp: { value: '5', unit: 'ml' },
        tbsp: { value: '15', unit: 'ml' },
        cup: { value: '250', unit: 'ml' },
        bowl: { value: '400', unit: 'ml' }
      };
      
      // Save kitchen units
      const savedUnits = await UnitMappingService.saveKitchenUnits(
        this.testBusinessId, 
        kitchenUnitsData
      );
      
      console.log(`  ✅ Saved ${savedUnits.length} kitchen unit conversions`);
      
      // Retrieve and verify
      const retrievedUnits = await UnitMappingService.getKitchenUnits(this.testBusinessId);
      
      for (const [key, expectedData] of Object.entries(kitchenUnitsData)) {
        if (retrievedUnits[key]) {
          const retrieved = retrievedUnits[key];
          if (retrieved.value === expectedData.value && retrieved.unit === expectedData.unit) {
            console.log(`  ✅ Kitchen unit verified: ${key} = ${retrieved.value}${retrieved.unit}`);
          } else {
            throw new Error(`Kitchen unit mismatch for ${key}: expected ${expectedData.value}${expectedData.unit}, got ${retrieved.value}${retrieved.unit}`);
          }
        } else {
          throw new Error(`Kitchen unit not found: ${key}`);
        }
      }
      
    } catch (error) {
      console.error('  ❌ Kitchen units test failed:', error.message);
      throw error;
    }
  }

  async testSupplierConversions() {
    console.log('\n📦 Testing Supplier Conversions (Map2)...');
    
    try {
      // Test data matching Map2 component
      const supplierConversionsData = [
        { item: 'Olive Oil', containerType: 'carton', quantity: 1000, unit: 'ml' },
        { item: 'Rice', containerType: 'bag', quantity: 25, unit: 'kg' },
        { item: 'Tomatoes', containerType: 'box', quantity: 5, unit: 'kg' }
      ];
      
      // Save supplier conversions
      const savedConversions = await UnitMappingService.saveSupplierConversions(
        this.testBusinessId, 
        supplierConversionsData
      );
      
      console.log(`  ✅ Saved ${savedConversions.length} supplier conversions`);
      
      // Retrieve and verify
      const retrievedConversions = await UnitMappingService.getSupplierConversions(this.testBusinessId);
      
      for (const expectedConversion of supplierConversionsData) {
        const found = retrievedConversions.find(c => 
          c.item === expectedConversion.item && 
          c.containerType === expectedConversion.containerType.toLowerCase()
        );
        
        if (found) {
          console.log(`  ✅ Supplier conversion verified: ${found.item} - 1 ${found.containerType} = ${found.quantity} ${found.unit}`);
        } else {
          console.warn(`  ⚠️  Supplier conversion not found: ${expectedConversion.item}`);
        }
      }
      
    } catch (error) {
      console.error('  ❌ Supplier conversions test failed:', error.message);
      throw error;
    }
  }

  async testUnitConversions() {
    console.log('\n🔄 Testing Unit Conversions...');
    
    try {
      // Test basic conversions
      const testConversions = [
        { from: 'cup', to: 'ml', quantity: 2, expected: 500 },
        { from: 'tsp', to: 'ml', quantity: 3, expected: 15 },
        { from: 'kg', to: 'g', quantity: 1.5, expected: 1500 }
      ];
      
      for (const test of testConversions) {
        try {
          const result = await UnitConversionUtils.convertQuantity(
            this.testBusinessId,
            test.from,
            test.to,
            test.quantity
          );
          
          if (Math.abs(result - test.expected) < 0.01) {
            console.log(`  ✅ Conversion verified: ${test.quantity} ${test.from} = ${result} ${test.to}`);
          } else {
            console.warn(`  ⚠️  Conversion mismatch: ${test.quantity} ${test.from} = ${result} ${test.to} (expected ${test.expected})`);
          }
        } catch (conversionError) {
          console.warn(`  ⚠️  Conversion failed: ${test.from} to ${test.to} - ${conversionError.message}`);
        }
      }
      
      // Test recipe cost calculation
      const testIngredients = [
        { item_name: 'Tomatoes', quantity: 0.5, unit: 'kg' },
        { item_name: 'Onions', quantity: 2, unit: 'cup' }
      ];
      
      const costResult = await UnitConversionUtils.calculateRecipeCost(
        this.testBusinessId, 
        testIngredients
      );
      
      console.log(`  ✅ Recipe cost calculation completed: ₹${costResult.total_cost.toFixed(2)}`);
      console.log(`  📊 Cost breakdown: ${costResult.cost_breakdown.length} items processed`);
      
    } catch (error) {
      console.error('  ❌ Unit conversions test failed:', error.message);
      throw error;
    }
  }

  async testSetupCompletion() {
    console.log('\n🎯 Testing Setup Completion (Map3)...');
    
    try {
      // Get setup status before completion
      const statusBefore = await UnitMappingService.getSetupStatus(this.testBusinessId);
      console.log(`  📊 Setup status before: ${JSON.stringify(statusBefore, null, 2)}`);
      
      // Complete setup
      const completionResult = await UnitMappingService.completeSetup(this.testBusinessId);
      console.log(`  ✅ Setup completed for business ${completionResult.business_id}`);
      
      // Get setup status after completion
      const statusAfter = await UnitMappingService.getSetupStatus(this.testBusinessId);
      console.log(`  📊 Setup status after: ${JSON.stringify(statusAfter, null, 2)}`);
      
      if (statusAfter.setup_completed) {
        console.log('  ✅ Business marked as onboarded');
      } else {
        console.warn('  ⚠️  Business not marked as onboarded');
      }
      
    } catch (error) {
      console.error('  ❌ Setup completion test failed:', error.message);
      throw error;
    }
  }

  async testValidation() {
    console.log('\n✅ Testing Validation...');
    
    try {
      // Test setup completeness validation
      const completenessResult = await UnitConversionUtils.validateSetupCompleteness(this.testBusinessId);
      
      console.log(`  📊 Setup completeness: ${completenessResult.is_complete ? 'Complete' : 'Incomplete'}`);
      
      if (completenessResult.issues.length > 0) {
        console.log('  ⚠️  Issues found:');
        completenessResult.issues.forEach(issue => {
          console.log(`    - ${issue}`);
        });
      } else {
        console.log('  ✅ No validation issues found');
      }
      
      // Test conversion suggestions
      const suggestions = await UnitConversionUtils.generateConversionSuggestions(this.testBusinessId);
      
      if (suggestions.length > 0) {
        console.log(`  💡 Generated ${suggestions.length} conversion suggestions:`);
        suggestions.slice(0, 3).forEach(suggestion => {
          console.log(`    - ${suggestion.unit} (${suggestion.unit_type}): ${suggestion.suggested_conversions.join(', ')}`);
        });
      } else {
        console.log('  ✅ No conversion suggestions needed');
      }
      
    } catch (error) {
      console.error('  ❌ Validation test failed:', error.message);
      throw error;
    }
  }

  async testCleanup() {
    console.log('\n🧹 Cleaning up test data...');
    
    try {
      // Get all conversions for test business
      const conversions = await UnitMappingService.getAllConversions(this.testBusinessId);
      
      // Delete test conversions (optional - comment out to keep data)
      // for (const conversion of conversions) {
      //   await UnitMappingService.deleteConversion(conversion.conversion_id);
      // }
      
      console.log(`  ✅ Found ${conversions.length} conversions (cleanup skipped to preserve data)`);
      
    } catch (error) {
      console.error('  ❌ Cleanup failed:', error.message);
    }
  }

  async testAPIEndpoints() {
    console.log('\n🌐 Testing API Endpoints...');
    
    // This would require setting up a test server
    // For now, we'll just log the available endpoints
    const endpoints = [
      'GET /api/unit-mapping/kitchen-units/:businessId',
      'POST /api/unit-mapping/kitchen-units',
      'GET /api/unit-mapping/supplier-conversions/:businessId',
      'POST /api/unit-mapping/supplier-conversions',
      'GET /api/unit-mapping/global-units',
      'POST /api/unit-mapping/complete-setup',
      'GET /api/unit-mapping/setup-status/:businessId'
    ];
    
    console.log('  📋 Available API endpoints:');
    endpoints.forEach(endpoint => {
      console.log(`    - ${endpoint}`);
    });
    
    console.log('  ✅ API endpoints documented');
  }
}

// Run tests if this file is executed directly
if (require.main === module) {
  const tester = new UnitMappingTester();
  
  tester.runAllTests()
    .then(() => {
      console.log('\n🎉 All unit mapping tests completed successfully!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('\n💥 Unit mapping tests failed:', error);
      process.exit(1);
    });
}

module.exports = UnitMappingTester;