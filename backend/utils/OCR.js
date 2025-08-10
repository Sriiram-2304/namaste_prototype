const FormData = require('form-data');
const fetch = require('node-fetch');
const fs = require('fs');
const path = require('path');

class OCRService {
  constructor() {
    this.apiKey = process.env.OCR_API_KEY || 'K83802004988957';
    this.baseUrl = 'https://api.ocr.space/parse/image';
    this.maxRetries = 3;
    this.retryDelay = 1000; // 1 second
  }

  /**
   * Process image using OCR.space API
   * @param {Buffer|string} imageInput - Image buffer or file path
   * @param {Object} options - OCR processing options
   * @returns {Promise<Object>} OCR result with extracted text
   */
  async processImage(imageInput, options = {}) {
    const defaultOptions = {
      language: 'eng',
      engine: 2, // Engine 2 for better accuracy
      detectOrientation: true,
      isTable: true, // Enable table detection for receipts
      scale: true,
      isOverlayRequired: false,
      filetype: 'auto'
    };

    const ocrOptions = { ...defaultOptions, ...options };

    try {
      console.log('🔍 Starting OCR processing...');
      
      const formData = new FormData();
      
      // Handle different input types
      if (Buffer.isBuffer(imageInput)) {
        formData.append('file', imageInput, {
          filename: 'receipt.jpg',
          contentType: 'image/jpeg'
        });
      } else if (typeof imageInput === 'string') {
        if (imageInput.startsWith('http')) {
          // URL input
          formData.append('url', imageInput);
        } else if (imageInput.startsWith('data:')) {
          // Base64 input
          formData.append('base64Image', imageInput);
        } else {
          // File path
          if (!fs.existsSync(imageInput)) {
            throw new Error(`Image file not found: ${imageInput}`);
          }
          formData.append('file', fs.createReadStream(imageInput));
        }
      } else {
        throw new Error('Invalid image input type');
      }

      // Add OCR options
      formData.append('apikey', this.apiKey);
      formData.append('language', ocrOptions.language);
      formData.append('OCREngine', ocrOptions.engine.toString());
      formData.append('detectOrientation', ocrOptions.detectOrientation.toString());
      formData.append('isTable', ocrOptions.isTable.toString());
      formData.append('scale', ocrOptions.scale.toString());
      formData.append('isOverlayRequired', ocrOptions.isOverlayRequired.toString());
      formData.append('filetype', ocrOptions.filetype);

      const result = await this.makeOCRRequest(formData);
      
      if (!result.IsErroredOnProcessing && result.ParsedResults && result.ParsedResults.length > 0) {
        console.log('✅ OCR processing completed successfully');
        return {
          success: true,
          rawText: result.ParsedResults[0].ParsedText,
          confidence: result.ParsedResults[0].TextOverlay?.HasOverlay || false,
          processedData: result,
          extractedItems: await this.parseReceiptText(result.ParsedResults[0].ParsedText)
        };
      } else {
        throw new Error(result.ErrorMessage || 'OCR processing failed');
      }

    } catch (error) {
      console.error('❌ OCR processing error:', error);
      return {
        success: false,
        error: error.message,
        rawText: null,
        extractedItems: []
      };
    }
  }

  /**
   * Make OCR API request with retry logic
   * @param {FormData} formData - Form data for the request
   * @returns {Promise<Object>} API response
   */
  async makeOCRRequest(formData, attempt = 1) {
    try {
      const response = await fetch(this.baseUrl, {
        method: 'POST',
        body: formData,
        headers: formData.getHeaders(),
        timeout: 30000 // 30 second timeout
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      
      if (result.IsErroredOnProcessing && attempt < this.maxRetries) {
        console.log(`⚠️ OCR attempt ${attempt} failed, retrying...`);
        await this.delay(this.retryDelay * attempt);
        return this.makeOCRRequest(formData, attempt + 1);
      }

      return result;

    } catch (error) {
      if (attempt < this.maxRetries) {
        console.log(`⚠️ OCR request attempt ${attempt} failed, retrying...`);
        await this.delay(this.retryDelay * attempt);
        return this.makeOCRRequest(formData, attempt + 1);
      }
      throw error;
    }
  }

  /**
   * Parse receipt text to extract inventory items
   * @param {string} rawText - Raw OCR text
   * @returns {Promise<Array>} Array of extracted items
   */
  async parseReceiptText(rawText) {
    try {
      console.log('📝 Parsing receipt text for inventory items...');
      
      const lines = rawText.split('\n').filter(line => line.trim().length > 0);
      const extractedItems = [];
      
      // Common patterns for receipt parsing
      const patterns = {
        // Pattern for items with quantity and price: "Item Name 2kg $15.50"
        itemWithQtyPrice: /^(.+?)\s+(\d+(?:\.\d+)?)\s*(kg|g|lbs?|oz|pcs?|units?|liters?|ml|dozen)\s*[\$₹€£]?(\d+(?:\.\d+)?)/i,
        
        // Pattern for simple item with price: "Item Name $15.50"
        itemWithPrice: /^(.+?)\s+[\$₹€£](\d+(?:\.\d+)?)$/i,
        
        // Pattern for quantity and item: "2kg Tomatoes $15.50"
        qtyAndItem: /^(\d+(?:\.\d+)?)\s*(kg|g|lbs?|oz|pcs?|units?|liters?|ml|dozen)\s+(.+?)\s+[\$₹€£]?(\d+(?:\.\d+)?)/i,
        
        // Date pattern for expiry detection
        datePattern: /(\d{1,2}[-\/]\d{1,2}[-\/]\d{2,4})/,
        
        // Total pattern to stop parsing
        totalPattern: /^(total|subtotal|amount|sum)[\s:]*[\$₹€£]?(\d+(?:\.\d+)?)/i
      };

      let currentItem = null;
      let itemCounter = 1;

      for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        
        // Skip empty lines and common receipt headers/footers
        if (this.isSkippableLine(line)) {
          continue;
        }

        // Stop parsing at total
        if (patterns.totalPattern.test(line)) {
          break;
        }

        // Try different patterns
        let match = null;
        let itemData = null;

        // Pattern 1: Item with quantity and price
        match = line.match(patterns.itemWithQtyPrice);
        if (match) {
          itemData = {
            item_name: this.cleanItemName(match[1]),
            quantity: parseFloat(match[2]),
            unit: this.standardizeUnit(match[3]),
            unit_price: parseFloat(match[4]),
            category: this.categorizeItem(match[1]),
            confidence: 0.9
          };
        }

        // Pattern 2: Quantity and item
        if (!itemData) {
          match = line.match(patterns.qtyAndItem);
          if (match) {
            itemData = {
              item_name: this.cleanItemName(match[3]),
              quantity: parseFloat(match[1]),
              unit: this.standardizeUnit(match[2]),
              unit_price: parseFloat(match[4]),
              category: this.categorizeItem(match[3]),
              confidence: 0.85
            };
          }
        }

        // Pattern 3: Simple item with price (assume 1 unit)
        if (!itemData) {
          match = line.match(patterns.itemWithPrice);
          if (match && this.isLikelyFoodItem(match[1])) {
            itemData = {
              item_name: this.cleanItemName(match[1]),
              quantity: 1,
              unit: 'piece',
              unit_price: parseFloat(match[2]),
              category: this.categorizeItem(match[1]),
              confidence: 0.7
            };
          }
        }

        // If we found item data, process it
        if (itemData && itemData.item_name && itemData.quantity > 0 && itemData.unit_price >= 0) {
          // Generate batch number
          const today = new Date();
          const dateStr = today.getDate().toString().padStart(2, '0') + 
                         (today.getMonth() + 1).toString().padStart(2, '0');
          const itemPrefix = itemData.item_name.replace(/[^A-Za-z]/g, '').toUpperCase().substring(0, 4).padEnd(4, 'X');
          
          itemData.batch_number = `${itemPrefix}-${dateStr}-${itemCounter.toString().padStart(4, '0')}`;
          
          // Set default expiry date based on category
          itemData.expiry_date = this.getDefaultExpiryDate(itemData.category);
          
          // Set current time
          itemData.time = new Date().toTimeString().slice(0, 5);
          
          extractedItems.push(itemData);
          itemCounter++;
          
          console.log(`📦 Extracted item: ${itemData.item_name} (${itemData.quantity} ${itemData.unit})`);
        }
      }

      console.log(`✅ Extracted ${extractedItems.length} items from receipt`);
      return extractedItems;

    } catch (error) {
      console.error('❌ Error parsing receipt text:', error);
      return [];
    }
  }

  /**
   * Check if a line should be skipped during parsing
   * @param {string} line - Text line to check
   * @returns {boolean} True if line should be skipped
   */
  isSkippableLine(line) {
    const skipPatterns = [
      /^(receipt|invoice|bill|store|shop|market)/i,
      /^(date|time|cashier|clerk)/i,
      /^(thank you|thanks|visit again)/i,
      /^(phone|tel|address|email)/i,
      /^[\-=\*]{3,}$/,
      /^[0-9\-\/\s:]+$/,
      /^(tax|vat|gst|discount)/i,
      /^(cash|card|change|paid)/i
    ];

    return skipPatterns.some(pattern => pattern.test(line)) || line.length < 3;
  }

  /**
   * Clean and normalize item names
   * @param {string} itemName - Raw item name
   * @returns {string} Cleaned item name
   */
  cleanItemName(itemName) {
    return itemName
      .replace(/[^\w\s]/g, ' ') // Remove special characters
      .replace(/\s+/g, ' ') // Normalize spaces
      .trim()
      .toLowerCase()
      .replace(/\b\w/g, l => l.toUpperCase()); // Title case
  }

  /**
   * Standardize units to match your system
   * @param {string} unit - Raw unit
   * @returns {string} Standardized unit
   */
  standardizeUnit(unit) {
    const unitMap = {
      'kg': 'kilogram',
      'g': 'gram',
      'lbs': 'pound',
      'lb': 'pound',
      'oz': 'ounce',
      'pcs': 'piece',
      'pc': 'piece',
      'units': 'piece',
      'unit': 'piece',
      'liters': 'liter',
      'liter': 'liter',
      'l': 'liter',
      'ml': 'milliliter',
      'dozen': 'dozen'
    };

    const normalizedUnit = unit.toLowerCase().replace(/s$/, ''); // Remove plural 's'
    return unitMap[normalizedUnit] || unit.toLowerCase();
  }

  /**
   * Categorize items based on name
   * @param {string} itemName - Item name
   * @returns {string} Category
   */
  categorizeItem(itemName) {
    const name = itemName.toLowerCase();
    
    const categories = {
      'Meat': ['chicken', 'beef', 'pork', 'lamb', 'fish', 'salmon', 'tuna', 'meat', 'bacon', 'ham'],
      'Vegetables': ['tomato', 'onion', 'potato', 'carrot', 'lettuce', 'spinach', 'broccoli', 'pepper', 'cucumber', 'cabbage'],
      'Dairy': ['milk', 'cheese', 'butter', 'yogurt', 'cream', 'eggs'],
      'Grains': ['rice', 'wheat', 'flour', 'bread', 'pasta', 'noodles', 'cereal'],
      'Spices': ['salt', 'pepper', 'cumin', 'turmeric', 'chili', 'garlic', 'ginger', 'herbs'],
      'Beverages': ['juice', 'soda', 'water', 'tea', 'coffee', 'wine', 'beer'],
      'Oils': ['oil', 'olive oil', 'coconut oil', 'ghee']
    };

    for (const [category, keywords] of Object.entries(categories)) {
      if (keywords.some(keyword => name.includes(keyword))) {
        return category;
      }
    }

    return 'Uncategorized';
  }

  /**
   * Check if text is likely a food item
   * @param {string} text - Text to check
   * @returns {boolean} True if likely a food item
   */
  isLikelyFoodItem(text) {
    const foodKeywords = [
      'fresh', 'organic', 'frozen', 'dried', 'canned', 'bottled',
      'chicken', 'beef', 'pork', 'fish', 'meat', 'vegetable', 'fruit',
      'milk', 'cheese', 'bread', 'rice', 'oil', 'spice', 'sauce'
    ];

    const name = text.toLowerCase();
    return foodKeywords.some(keyword => name.includes(keyword)) || 
           text.length > 3 && text.length < 30; // Reasonable length for food items
  }

  /**
   * Get default expiry date based on category
   * @param {string} category - Item category
   * @returns {string} Default expiry date (YYYY-MM-DD)
   */
  getDefaultExpiryDate(category) {
    const today = new Date();
    let daysToAdd = 30; // Default 30 days

    const expiryMap = {
      'Meat': 3,
      'Dairy': 7,
      'Vegetables': 7,
      'Beverages': 30,
      'Grains': 365,
      'Spices': 730,
      'Oils': 365
    };

    daysToAdd = expiryMap[category] || 30;
    
    const expiryDate = new Date(today);
    expiryDate.setDate(today.getDate() + daysToAdd);
    
    return expiryDate.toISOString().split('T')[0];
  }

  /**
   * Utility function to add delay
   * @param {number} ms - Milliseconds to delay
   * @returns {Promise} Promise that resolves after delay
   */
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Process multiple images in batch
   * @param {Array} images - Array of image inputs
   * @param {Object} options - OCR options
   * @returns {Promise<Array>} Array of OCR results
   */
  async processBatch(images, options = {}) {
    console.log(`🔄 Processing batch of ${images.length} images...`);
    
    const results = [];
    const batchSize = 3; // Process 3 images at a time to avoid rate limits
    
    for (let i = 0; i < images.length; i += batchSize) {
      const batch = images.slice(i, i + batchSize);
      const batchPromises = batch.map(image => this.processImage(image, options));
      
      try {
        const batchResults = await Promise.all(batchPromises);
        results.push(...batchResults);
        
        // Add delay between batches to respect rate limits
        if (i + batchSize < images.length) {
          await this.delay(2000); // 2 second delay between batches
        }
      } catch (error) {
        console.error(`❌ Error processing batch starting at index ${i}:`, error);
        // Continue with next batch even if current batch fails
      }
    }
    
    console.log(`✅ Batch processing completed. ${results.length} results.`);
    return results;
  }

  /**
   * Validate API key
   * @returns {Promise<boolean>} True if API key is valid
   */
  async validateApiKey() {
    try {
      // Create a simple test image (1x1 pixel base64)
      const testImage = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
      
      const result = await this.processImage(testImage, { engine: 1 });
      return result.success;
    } catch (error) {
      console.error('❌ API key validation failed:', error);
      return false;
    }
  }

  /**
   * Get API usage statistics (if available)
   * @returns {Promise<Object>} Usage statistics
   */
  async getUsageStats() {
    // OCR.space doesn't provide a direct usage endpoint
    // This is a placeholder for potential future implementation
    return {
      message: 'Usage statistics not available through OCR.space API',
      apiKey: this.apiKey.substring(0, 8) + '...',
      timestamp: new Date().toISOString()
    };
  }
}

module.exports = OCRService;