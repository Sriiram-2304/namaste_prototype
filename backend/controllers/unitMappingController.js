const UnitMappingService = require('../services/unitMappingService');

class UnitMappingController {
  
  // Get kitchen units for a business (Map1)
  static async getKitchenUnits(req, res) {
    try {
      const { businessId } = req.params;
      const kitchenUnits = await UnitMappingService.getKitchenUnits(businessId);
      
      res.status(200).json({
        success: true,
        data: kitchenUnits
      });
    } catch (error) {
      console.error('Error getting kitchen units:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get kitchen units',
        error: error.message
      });
    }
  }

  // Save kitchen units (Map1)
  static async saveKitchenUnits(req, res) {
    try {
      const { businessId, units } = req.body;
      
      if (!businessId || !units) {
        return res.status(400).json({
          success: false,
          message: 'Business ID and units are required'
        });
      }

      const result = await UnitMappingService.saveKitchenUnits(businessId, units);
      
      res.status(200).json({
        success: true,
        message: 'Kitchen units saved successfully',
        data: result
      });
    } catch (error) {
      console.error('Error saving kitchen units:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to save kitchen units',
        error: error.message
      });
    }
  }

  // Get supplier conversions for a business (Map2)
  static async getSupplierConversions(req, res) {
    try {
      const { businessId } = req.params;
      const conversions = await UnitMappingService.getSupplierConversions(businessId);
      
      res.status(200).json({
        success: true,
        data: conversions
      });
    } catch (error) {
      console.error('Error getting supplier conversions:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get supplier conversions',
        error: error.message
      });
    }
  }

  // Save supplier conversions (Map2)
  static async saveSupplierConversions(req, res) {
    try {
      const { businessId, conversions } = req.body;
      
      if (!businessId || !conversions || !Array.isArray(conversions)) {
        return res.status(400).json({
          success: false,
          message: 'Business ID and conversions array are required'
        });
      }

      const result = await UnitMappingService.saveSupplierConversions(businessId, conversions);
      
      res.status(200).json({
        success: true,
        message: 'Supplier conversions saved successfully',
        data: result
      });
    } catch (error) {
      console.error('Error saving supplier conversions:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to save supplier conversions',
        error: error.message
      });
    }
  }

  // Get all global units
  static async getGlobalUnits(req, res) {
    try {
      const units = await UnitMappingService.getGlobalUnits();
      
      res.status(200).json({
        success: true,
        data: units
      });
    } catch (error) {
      console.error('Error getting global units:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get global units',
        error: error.message
      });
    }
  }

  // Create a new global unit
  static async createGlobalUnit(req, res) {
    try {
      const { unit_name, unit_symbol, unit_type } = req.body;
      
      if (!unit_name) {
        return res.status(400).json({
          success: false,
          message: 'Unit name is required'
        });
      }

      const unit = await UnitMappingService.createGlobalUnit({
        unit_name,
        unit_symbol,
        unit_type
      });
      
      res.status(201).json({
        success: true,
        message: 'Global unit created successfully',
        data: unit
      });
    } catch (error) {
      console.error('Error creating global unit:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to create global unit',
        error: error.message
      });
    }
  }

  // Get all conversions for a business
  static async getAllConversions(req, res) {
    try {
      const { businessId } = req.params;
      const conversions = await UnitMappingService.getAllConversions(businessId);
      
      res.status(200).json({
        success: true,
        data: conversions
      });
    } catch (error) {
      console.error('Error getting conversions:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get conversions',
        error: error.message
      });
    }
  }

  // Delete a conversion
  static async deleteConversion(req, res) {
    try {
      const { conversionId } = req.params;
      await UnitMappingService.deleteConversion(conversionId);
      
      res.status(200).json({
        success: true,
        message: 'Conversion deleted successfully'
      });
    } catch (error) {
      console.error('Error deleting conversion:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to delete conversion',
        error: error.message
      });
    }
  }

  // Complete setup (Map3)
  static async completeSetup(req, res) {
    try {
      const { businessId } = req.body;
      
      if (!businessId) {
        return res.status(400).json({
          success: false,
          message: 'Business ID is required'
        });
      }

      const result = await UnitMappingService.completeSetup(businessId);
      
      res.status(200).json({
        success: true,
        message: 'Unit mapping setup completed successfully',
        data: result
      });
    } catch (error) {
      console.error('Error completing setup:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to complete setup',
        error: error.message
      });
    }
  }

  // Get setup status
  static async getSetupStatus(req, res) {
    try {
      const { businessId } = req.params;
      const status = await UnitMappingService.getSetupStatus(businessId);
      
      res.status(200).json({
        success: true,
        data: status
      });
    } catch (error) {
      console.error('Error getting setup status:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get setup status',
        error: error.message
      });
    }
  }
}

module.exports = UnitMappingController;