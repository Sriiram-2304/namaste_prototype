const express = require('express');
const router = express.Router();
const UnitMappingController = require('../controllers/unitMappingController');

// Kitchen Units (Map1) routes
router.get('/kitchen-units/:businessId', UnitMappingController.getKitchenUnits);
router.post('/kitchen-units', UnitMappingController.saveKitchenUnits);

// Supplier Conversions (Map2) routes
router.get('/supplier-conversions/:businessId', UnitMappingController.getSupplierConversions);
router.post('/supplier-conversions', UnitMappingController.saveSupplierConversions);

// Global Units routes
router.get('/global-units', UnitMappingController.getGlobalUnits);
router.post('/global-units', UnitMappingController.createGlobalUnit);

// Business Unit Conversions routes
router.get('/conversions/:businessId', UnitMappingController.getAllConversions);
router.delete('/conversions/:conversionId', UnitMappingController.deleteConversion);

// Setup completion
router.post('/complete-setup', UnitMappingController.completeSetup);
router.get('/setup-status/:businessId', UnitMappingController.getSetupStatus);

module.exports = router;