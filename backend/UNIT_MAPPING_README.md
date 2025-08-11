# Unit Mapping System - Backend Documentation

## 🎯 Overview

The Unit Mapping System provides a comprehensive backend solution for managing unit conversions in the inventory management system. It supports the frontend Map1, Map2, and Map3 components for kitchen unit standardization, supplier conversions, and setup completion.

## 📁 File Structure

```
backend/
├── routes/unitMapping.js           # API routes
├── controllers/unitMappingController.js  # Request handlers
├── services/unitMappingService.js  # Business logic
├── models/UnitMapping.js          # Database operations
├── middleware/unitConversion.js   # Validation & conversion middleware
├── utils/unitConversionUtils.js   # Utility functions
├── scripts/initializeUnits.js    # Setup script
└── testingtools/
    ├── test-unit-mapping.js       # Comprehensive tests
    ├── simple-unit-test.js        # Basic functionality tests
    └── test-api-endpoints.js      # API endpoint tests
```

## 🚀 API Endpoints

### Kitchen Units (Map1)
- `GET /api/unit-mapping/kitchen-units/:businessId` - Get kitchen unit conversions
- `POST /api/unit-mapping/kitchen-units` - Save kitchen unit conversions

### Supplier Conversions (Map2)
- `GET /api/unit-mapping/supplier-conversions/:businessId` - Get supplier conversions
- `POST /api/unit-mapping/supplier-conversions` - Save supplier conversions

### Global Units
- `GET /api/unit-mapping/global-units` - Get all available units
- `POST /api/unit-mapping/global-units` - Create new unit

### Setup Management
- `POST /api/unit-mapping/complete-setup` - Mark setup as complete
- `GET /api/unit-mapping/setup-status/:businessId` - Get setup status

### Utility Endpoints
- `GET /api/unit-mapping/conversions/:businessId` - Get all conversions
- `DELETE /api/unit-mapping/conversions/:conversionId` - Delete conversion

## 📊 Database Schema

### GlobalUnits Table
```sql
CREATE TABLE GlobalUnits (
  unit_id SERIAL PRIMARY KEY,
  unit_name VARCHAR(50) NOT NULL UNIQUE,
  unit_symbol VARCHAR(10),
  unit_type VARCHAR(50),
  is_active BOOLEAN DEFAULT TRUE,
  is_system_defined BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### BusinessUnitConversions Table
```sql
CREATE TABLE BusinessUnitConversions (
  conversion_id SERIAL PRIMARY KEY,
  business_id INTEGER REFERENCES Businesses(business_id),
  from_unit_id INTEGER REFERENCES GlobalUnits(unit_id),
  to_unit_id INTEGER REFERENCES GlobalUnits(unit_id),
  conversion_factor DECIMAL(10, 6) NOT NULL,
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(business_id, from_unit_id, to_unit_id)
);
```

## 🔧 Setup & Initialization

### 1. Install Dependencies
```bash
cd backend
npm install
```

### 2. Initialize Unit System
```bash
node scripts/initializeUnits.js
```

This creates:
- **16 default global units** (ml, kg, cup, tsp, carton, etc.)
- **Standard conversions** for all businesses
- **Validation** of setup

### 3. Run Tests
```bash
# Simple functionality test
node testingtools/simple-unit-test.js

# Comprehensive test suite
node testingtools/test-unit-mapping.js

# API endpoint tests (requires server running)
node testingtools/test-api-endpoints.js
```

## 💡 Usage Examples

### Frontend Integration

#### Map1 Component (Kitchen Units)
```javascript
// Save kitchen units
const response = await fetch('/api/unit-mapping/kitchen-units', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    businessId: 1,
    units: {
      tsp: { value: '5', unit: 'ml' },
      tbsp: { value: '15', unit: 'ml' },
      cup: { value: '250', unit: 'ml' },
      bowl: { value: '400', unit: 'ml' }
    }
  })
});

// Get kitchen units
const units = await fetch('/api/unit-mapping/kitchen-units/1');
```

#### Map2 Component (Supplier Conversions)
```javascript
// Save supplier conversions
const response = await fetch('/api/unit-mapping/supplier-conversions', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    businessId: 1,
    conversions: [
      { item: 'Olive Oil', containerType: 'carton', quantity: 1000, unit: 'ml' },
      { item: 'Rice', containerType: 'bag', quantity: 25, unit: 'kg' }
    ]
  })
});
```

#### Map3 Component (Setup Completion)
```javascript
// Complete setup
const response = await fetch('/api/unit-mapping/complete-setup', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ businessId: 1 })
});
```

### Backend Service Usage

```javascript
const UnitMappingService = require('./services/unitMappingService');
const UnitConversionUtils = require('./utils/unitConversionUtils');

// Convert units
const convertedQuantity = await UnitConversionUtils.convertQuantity(
  businessId, 'cup', 'ml', 2
); // Returns 500

// Calculate recipe cost with unit conversions
const cost = await UnitConversionUtils.calculateRecipeCost(businessId, [
  { item_name: 'Tomatoes', quantity: 0.5, unit: 'kg' }
]);
```

## 🔄 Unit Conversion Flow

### 1. Kitchen Units (Map1)
- User defines: 1 cup = 250ml, 1 tsp = 5ml
- System creates: BusinessUnitConversions entries
- Used for: Recipe standardization

### 2. Supplier Conversions (Map2)
- User defines: 1 carton Olive Oil = 1000ml
- System creates: Container-to-unit mappings
- Used for: Purchase order processing

### 3. Automatic Conversions
- Recipe costing: Converts recipe units to inventory units
- Stock management: Converts supplier units to standard units
- Reporting: Standardizes all measurements

## 🛡️ Validation & Error Handling

### Input Validation
- Business ID validation
- Unit existence checks
- Conversion factor validation (must be positive)
- Duplicate conversion prevention

### Error Responses
```javascript
{
  "success": false,
  "message": "Validation failed",
  "error": "Invalid unit reference"
}
```

### Middleware Protection
- `validateBusinessAccess`: Ensures business exists
- `validateConversionData`: Validates input data
- `ensureDefaultUnits`: Initializes units if needed

## 📈 Performance Features

### Caching Strategy
- Global units cached in memory
- Conversion factors cached per business
- Fallback to standard conversions

### Database Optimization
- Indexed foreign keys
- Unique constraints prevent duplicates
- Efficient queries with JOINs

### Scalability
- Business-specific conversions
- Extensible unit types
- Modular service architecture

## 🧪 Testing Strategy

### Unit Tests
- Service layer functionality
- Database operations
- Conversion calculations

### Integration Tests
- API endpoint testing
- Database integration
- Error handling

### End-to-End Tests
- Complete workflow testing
- Frontend integration
- Setup completion flow

## 🔍 Monitoring & Debugging

### Logging
- Unit mapping operations logged
- Conversion errors tracked
- Setup completion events

### Health Checks
- Database connectivity
- Unit system integrity
- Conversion availability

### Debug Tools
- Setup validation utility
- Conversion suggestions
- Usage statistics

## 🚀 Deployment Checklist

- [ ] Database schema created
- [ ] Default units initialized
- [ ] Environment variables set
- [ ] Dependencies installed
- [ ] Tests passing
- [ ] API endpoints accessible
- [ ] Frontend integration tested

## 📝 API Response Examples

### Kitchen Units Response
```json
{
  "success": true,
  "data": {
    "tsp": { "value": "5", "unit": "ml" },
    "tbsp": { "value": "15", "unit": "ml" },
    "cup": { "value": "250", "unit": "ml" },
    "bowl": { "value": "400", "unit": "ml" }
  }
}
```

### Supplier Conversions Response
```json
{
  "success": true,
  "data": [
    {
      "conversion_id": 70,
      "item": "Olive Oil",
      "containerType": "carton",
      "quantity": 1000,
      "unit": "ml"
    }
  ]
}
```

### Setup Status Response
```json
{
  "success": true,
  "data": {
    "setup_completed": true,
    "kitchen_units_configured": true,
    "supplier_units_configured": true,
    "total_conversions": 29
  }
}
```

## 🎯 Next Steps

1. **Frontend Integration**: Connect Map1, Map2, Map3 components
2. **Advanced Features**: Multi-step conversions, unit suggestions
3. **Analytics**: Usage tracking, conversion optimization
4. **Mobile Support**: Responsive API design
5. **Internationalization**: Multi-language unit support

---

## 📞 Support

For issues or questions about the Unit Mapping System:
1. Check the test files for usage examples
2. Review the API documentation above
3. Run the validation utilities
4. Check server logs for detailed error information

The system is designed to be robust, scalable, and easy to integrate with your frontend components!