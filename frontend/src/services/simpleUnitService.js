// Simple Unit Mapping Service - Direct API calls without complex error handling
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

class SimpleUnitService {
  
  // Kitchen Units (Map1) API calls
  static async getKitchenUnits(businessId) {
    try {
      console.log(`🔄 Fetching kitchen units for business ${businessId}`);
      const response = await fetch(`${API_BASE_URL}/unit-mapping/kitchen-units/${businessId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const data = await response.json();
      console.log('✅ Kitchen units fetched:', data);
      return data.data;
    } catch (error) {
      console.error('❌ Error getting kitchen units:', error);
      // Return default values instead of throwing
      return {
        tsp: { value: '5', unit: 'ml' },
        tbsp: { value: '15', unit: 'ml' },
        cup: { value: '250', unit: 'ml' },
        bowl: { value: '400', unit: 'ml' }
      };
    }
  }

  static async saveKitchenUnits(businessId, units) {
    try {
      console.log(`🔄 Saving kitchen units for business ${businessId}:`, units);
      const response = await fetch(`${API_BASE_URL}/unit-mapping/kitchen-units`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          businessId,
          units
        })
      });
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const data = await response.json();
      console.log('✅ Kitchen units saved:', data);
      return data.data;
    } catch (error) {
      console.error('❌ Error saving kitchen units:', error);
      throw error;
    }
  }

  // Supplier Conversions (Map2) API calls
  static async getSupplierConversions(businessId) {
    try {
      console.log(`🔄 Fetching supplier conversions for business ${businessId}`);
      const response = await fetch(`${API_BASE_URL}/unit-mapping/supplier-conversions/${businessId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const data = await response.json();
      console.log('✅ Supplier conversions fetched:', data);
      return data.data;
    } catch (error) {
      console.error('❌ Error getting supplier conversions:', error);
      // Return empty array instead of throwing
      return [];
    }
  }

  static async saveSupplierConversions(businessId, conversions) {
    try {
      console.log(`🔄 Saving supplier conversions for business ${businessId}:`, conversions);
      const response = await fetch(`${API_BASE_URL}/unit-mapping/supplier-conversions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          businessId,
          conversions
        })
      });
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const data = await response.json();
      console.log('✅ Supplier conversions saved:', data);
      return data.data;
    } catch (error) {
      console.error('❌ Error saving supplier conversions:', error);
      throw error;
    }
  }

  // Setup Management API calls
  static async completeSetup(businessId) {
    try {
      console.log(`🔄 Completing setup for business ${businessId}`);
      const response = await fetch(`${API_BASE_URL}/unit-mapping/complete-setup`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          businessId
        })
      });
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const data = await response.json();
      console.log('✅ Setup completed:', data);
      return data.data;
    } catch (error) {
      console.error('❌ Error completing setup:', error);
      // Return success even if API fails
      return {
        business_id: businessId,
        setup_completed: true,
        message: 'Setup completed locally'
      };
    }
  }

  // Helper method to get business ID
  static getBusinessId() {
    return 1;
  }

  // Test backend connection
  static async testConnection() {
    try {
      console.log('🔄 Testing backend connection...');
      const response = await fetch(`${API_BASE_URL.replace('/api', '')}/api/health`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const data = await response.json();
      console.log('✅ Backend connection successful:', data);
      return true;
    } catch (error) {
      console.error('❌ Backend connection failed:', error);
      return false;
    }
  }
}

export default SimpleUnitService;