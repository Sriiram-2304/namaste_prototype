import ApiConfig from '../utils/apiConfig';

class UnitMappingService {
  
  // Kitchen Units (Map1) API calls
  static async getKitchenUnits(businessId) {
    try {
      const data = await ApiConfig.makeRequest(`/unit-mapping/kitchen-units/${businessId}`);
      return data.data;
    } catch (error) {
      console.error('Error getting kitchen units:', error);
      throw error;
    }
  }

  static async saveKitchenUnits(businessId, units) {
    try {
      const data = await ApiConfig.makeRequest('/unit-mapping/kitchen-units', {
        method: 'POST',
        body: JSON.stringify({
          businessId,
          units
        })
      });
      
      return data.data;
    } catch (error) {
      console.error('Error saving kitchen units:', error);
      throw error;
    }
  }

  // Supplier Conversions (Map2) API calls
  static async getSupplierConversions(businessId) {
    try {
      const data = await ApiConfig.makeRequest(`/unit-mapping/supplier-conversions/${businessId}`);
      return data.data;
    } catch (error) {
      console.error('Error getting supplier conversions:', error);
      throw error;
    }
  }

  static async saveSupplierConversions(businessId, conversions) {
    try {
      const data = await ApiConfig.makeRequest('/unit-mapping/supplier-conversions', {
        method: 'POST',
        body: JSON.stringify({
          businessId,
          conversions
        })
      });
      
      return data.data;
    } catch (error) {
      console.error('Error saving supplier conversions:', error);
      throw error;
    }
  }

  // Global Units API calls
  static async getGlobalUnits() {
    try {
      const data = await ApiConfig.makeRequest('/unit-mapping/global-units');
      return data.data;
    } catch (error) {
      console.error('Error getting global units:', error);
      throw error;
    }
  }

  // Setup Management API calls
  static async completeSetup(businessId) {
    try {
      const data = await ApiConfig.makeRequest('/unit-mapping/complete-setup', {
        method: 'POST',
        body: JSON.stringify({
          businessId
        })
      });
      
      return data.data;
    } catch (error) {
      console.error('Error completing setup:', error);
      throw error;
    }
  }

  static async getSetupStatus(businessId) {
    try {
      const data = await ApiConfig.makeRequest(`/unit-mapping/setup-status/${businessId}`);
      return data.data;
    } catch (error) {
      console.error('Error getting setup status:', error);
      throw error;
    }
  }

  // Utility methods
  static async getAllConversions(businessId) {
    try {
      const data = await ApiConfig.makeRequest(`/unit-mapping/conversions/${businessId}`);
      return data.data;
    } catch (error) {
      console.error('Error getting conversions:', error);
      throw error;
    }
  }

  static async deleteConversion(conversionId) {
    try {
      const data = await ApiConfig.makeRequest(`/unit-mapping/conversions/${conversionId}`, {
        method: 'DELETE'
      });
      return data;
    } catch (error) {
      console.error('Error deleting conversion:', error);
      throw error;
    }
  }

  // Helper method to get business ID (you might want to get this from context/auth)
  static getBusinessId() {
    // For now, return a default business ID
    // In a real app, this would come from authentication context
    return 1;
  }
}

export default UnitMappingService;