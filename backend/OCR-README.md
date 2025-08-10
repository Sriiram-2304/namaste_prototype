# OCR Integration for Invexis Inventory Management

This document describes the OCR (Optical Character Recognition) functionality integrated into the Invexis inventory management system using OCR.space API.

## Overview

The OCR integration allows users to:
- Scan grocery receipts and bills using their camera
- Automatically extract item names, quantities, prices, and categories
- Auto-populate the stock-in form with extracted data
- Create inventory records directly from scanned images

## API Key Configuration

Your OCR.space API key is configured in the `.env` file:
```
OCR_API_KEY=K83802004988957
```

## Files Structure

```
backend/
├── utils/OCR.js              # Main OCR service class
├── routes/ocr.js             # OCR API endpoints
├── test-ocr.js              # Comprehensive test suite
├── OCR-README.md            # This documentation
└── .env                     # Contains OCR_API_KEY
```

## OCR Service Features

### 1. Image Processing
- **Multiple input formats**: File upload, URL, Base64
- **Image formats**: JPG, JPEG, PNG, GIF, BMP, TIFF, WEBP
- **OCR engines**: Engine 1 (fast), Engine 2 (accurate), Engine 3 (latest)
- **Languages**: 25+ languages (default: English)
- **Table detection**: Optimized for receipt parsing

### 2. Receipt Parsing
- **Smart text extraction**: Identifies items, quantities, prices
- **Pattern matching**: Multiple regex patterns for different receipt formats
- **Item categorization**: Auto-categorizes items (Meat, Vegetables, Dairy, etc.)
- **Unit standardization**: Converts units to system standards
- **Batch number generation**: Auto-generates unique batch numbers
- **Expiry date calculation**: Sets default expiry based on category

### 3. Data Processing
- **Confidence scoring**: Tracks extraction accuracy
- **Duplicate detection**: Prevents duplicate batch numbers
- **Error handling**: Comprehensive error handling with retries
- **Audit trail**: Logs all processing activities

## API Endpoints

### 1. Process Image Upload
```http
POST /api/ocr/process-image
Content-Type: multipart/form-data

Parameters:
- image: File (required)
- language: string (default: 'eng')
- engine: number (default: 2)
- detectOrientation: boolean (default: true)
- isTable: boolean (default: true)
```

**Response:**
```json
{
  "success": true,
  "message": "Successfully extracted 5 items from image",
  "data": {
    "extractedItems": [
      {
        "item_name": "Fresh Tomatoes",
        "quantity": 2.5,
        "unit": "kilogram",
        "unit_price": 15.75,
        "category": "Vegetables",
        "batch_number": "FRES-3007-0001",
        "expiry_date": "2025-08-06",
        "time": "14:30",
        "confidence": 0.9
      }
    ],
    "rawText": "GROCERY STORE...",
    "confidence": true,
    "filename": "receipt.jpg",
    "fileSize": 245760
  }
}
```

### 2. Process Image from URL
```http
POST /api/ocr/process-url
Content-Type: application/json

{
  "imageUrl": "https://example.com/receipt.jpg",
  "language": "eng",
  "engine": 2
}
```

### 3. Process Base64 Image
```http
POST /api/ocr/process-base64
Content-Type: application/json

{
  "imageData": "data:image/jpeg;base64,/9j/4AAQSkZJRgABA...",
  "language": "eng",
  "engine": 2
}
```

### 4. Process and Create Stock Record
```http
POST /api/ocr/process-and-create-stock
Content-Type: multipart/form-data

Parameters:
- image: File (required)
- shift: string (default: 'Morning')
- autoSubmit: boolean (default: false)
```

This endpoint processes the image AND creates a stock-in record with inventory items.

### 5. Validate API Key
```http
GET /api/ocr/validate-api
```

### 6. Get Usage Statistics
```http
GET /api/ocr/usage-stats
```

## Database Schema

### ScannedImages Table
```sql
CREATE TABLE ScannedImages (
  image_id SERIAL PRIMARY KEY,
  original_filename VARCHAR(255) NOT NULL,
  file_size INTEGER NOT NULL,
  mime_type VARCHAR(100),
  ocr_raw_text TEXT,
  items_extracted_count INTEGER DEFAULT 0,
  processing_status VARCHAR(20) DEFAULT 'completed',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### OCRProcessingLogs Table
```sql
CREATE TABLE OCRProcessingLogs (
  log_id SERIAL PRIMARY KEY,
  original_filename VARCHAR(255),
  file_size INTEGER,
  processing_options JSONB,
  raw_text TEXT,
  extracted_items_count INTEGER DEFAULT 0,
  confidence_score DECIMAL(3,2),
  processing_time_ms INTEGER,
  error_message TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

## Usage Examples

### 1. Basic OCR Processing
```javascript
const OCRService = require('./utils/OCR');
const ocrService = new OCRService();

// Process an image file
const result = await ocrService.processImage(imageBuffer, {
  language: 'eng',
  engine: 2,
  isTable: true
});

if (result.success) {
  console.log(`Extracted ${result.extractedItems.length} items`);
  result.extractedItems.forEach(item => {
    console.log(`${item.item_name}: ${item.quantity} ${item.unit} @ $${item.unit_price}`);
  });
}
```

### 2. Frontend Integration
```javascript
// Upload image for OCR processing
const formData = new FormData();
formData.append('image', imageFile);
formData.append('language', 'eng');
formData.append('engine', '2');

const response = await fetch('/api/ocr/process-image', {
  method: 'POST',
  body: formData
});

const result = await response.json();
if (result.success) {
  // Auto-populate form with extracted items
  setFormItems(result.data.extractedItems);
}
```

## Testing

### Run OCR Tests
```bash
# Test OCR service only
node test-ocr.js

# Test OCR service + API endpoints (requires server running)
node test-ocr.js --endpoints
```

### Test Coverage
- ✅ API key validation
- ✅ Receipt text parsing
- ✅ Image processing (Base64)
- ✅ Item categorization
- ✅ Unit standardization
- ✅ Expiry date calculation
- ✅ API endpoint testing

## Supported Receipt Formats

The OCR system can handle various receipt formats:

### Format 1: Item Quantity Unit Price
```
Fresh Tomatoes    2.5kg    $15.75
Chicken Breast    1.2kg    $18.60
```

### Format 2: Quantity Unit Item Price
```
2.5kg Fresh Tomatoes    $15.75
1.2kg Chicken Breast    $18.60
```

### Format 3: Simple Item Price
```
Fresh Tomatoes    $15.75
Chicken Breast    $18.60
```

## Item Categories

The system automatically categorizes items into:
- **Meat**: chicken, beef, pork, lamb, fish, etc.
- **Vegetables**: tomato, onion, potato, carrot, etc.
- **Dairy**: milk, cheese, butter, yogurt, eggs
- **Grains**: rice, wheat, flour, bread, pasta
- **Spices**: salt, pepper, cumin, turmeric, etc.
- **Beverages**: juice, soda, water, tea, coffee
- **Oils**: oil, olive oil, coconut oil, ghee
- **Uncategorized**: items that don't match known categories

## Error Handling

The OCR service includes comprehensive error handling:
- **Network errors**: Automatic retry with exponential backoff
- **API errors**: Detailed error messages and status codes
- **Processing errors**: Graceful fallback and error reporting
- **Validation errors**: Input validation with helpful messages

## Performance Considerations

- **File size limit**: 10MB maximum
- **Processing time**: 5-30 seconds depending on image complexity
- **Rate limiting**: Respects OCR.space API limits
- **Batch processing**: Supports multiple images with rate limiting
- **Caching**: Results are logged for audit and potential caching

## Troubleshooting

### Common Issues

1. **API Key Invalid**
   - Check `.env` file has correct `OCR_API_KEY`
   - Verify key is active on OCR.space dashboard

2. **No Items Extracted**
   - Ensure image is clear and readable
   - Try different OCR engine (1, 2, or 3)
   - Check if receipt format is supported

3. **Low Accuracy**
   - Use higher resolution images
   - Ensure good lighting when taking photos
   - Try Engine 2 for better accuracy

4. **File Upload Errors**
   - Check file size (max 10MB)
   - Verify file format is supported
   - Ensure proper Content-Type headers

### Debug Mode
Enable debug logging by setting:
```javascript
console.log('OCR Debug:', result);
```

## Integration with Frontend

The OCR functionality integrates with your existing "Scan Bill" feature:

1. User takes photo or uploads image
2. Frontend sends to `/api/ocr/process-image`
3. Backend processes with OCR.space
4. Extracted items returned to frontend
5. User reviews and edits items
6. Submit to create stock-in record

## API Limits

OCR.space Free Tier:
- **25,000 requests/month**
- **Rate limit**: ~1 request/second
- **File size**: Up to 1MB per image
- **Languages**: All supported

For higher limits, consider upgrading to a paid plan.

## Security

- API key stored securely in environment variables
- File uploads validated for type and size
- No permanent storage of uploaded images
- Audit trail for all processing activities
- Error messages don't expose sensitive information

## Future Enhancements

Potential improvements:
- **Machine learning**: Train custom models for better accuracy
- **Multi-language**: Support for local language receipts
- **Template matching**: Pre-defined templates for common stores
- **Barcode scanning**: Extract product info from barcodes
- **Real-time processing**: WebSocket-based real-time updates