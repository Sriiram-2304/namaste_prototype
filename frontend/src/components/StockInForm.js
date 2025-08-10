import React, { useState, useEffect } from 'react';
import './StockInForm-module.css';
import { matchItem } from '../utils/matchHelpers.js';
import { itemCatalogue } from '../data/itemCatalogue.js';

// API Configuration
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const StockInForm = ({ ocrData = null, onBack = null, onSuccess = null }) => {
  const [currentShift, setCurrentShift] = useState('');
  const [productionDate, setProductionDate] = useState('');
  const [isImageModalOpen, setIsImageModalOpen] = useState(false);
  const [items, setItems] = useState([{
    item_name: '',
    category: '',
    quantity: '',
    unit: '',
    unit_price: '',
    batch_number: '',
    expiry_date: '',
    time: '',
    matchStatus: 'none'   // ⬅️ new field for tracking match status
  }]);
  const [totalCost, setTotalCost] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [modalMessage, setModalMessage] = useState('');
  const [modalType, setModalType] = useState('success');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Available options for dropdowns
  const categories = [
    'Meat', 'Vegetables', 'Dairy', 'Spices', 'Grains', 'Beverages', 'Oils'
  ];

  const units = [
    'gram', 'kilogram', 'liter', 'milliliter', 'piece', 'dozen', 'box', 'packet'
  ];

  const shifts = ['Morning', 'Afternoon', 'Evening', 'Night'];

  // Initialize shift and batch numbers on component mount
  useEffect(() => {
    const now = new Date();
    const hour = now.getHours();
    
    // Auto-detect shift based on current time
    let detectedShift;
    if (hour >= 6 && hour < 12) detectedShift = 'Morning';
    else if (hour >= 12 && hour < 17) detectedShift = 'Afternoon';
    else if (hour >= 17 && hour < 22) detectedShift = 'Evening';
    else detectedShift = 'Night';
    
    setCurrentShift(detectedShift);
    
    // Set current date
    const currentDate = now.toISOString().split('T')[0];
    setProductionDate(currentDate);
    
    // Initialize first item with empty batch number (will be generated when item name is entered)
    const currentTime = now.toTimeString().slice(0, 5);
    
    setItems(prevItems => 
      prevItems.map(item => ({
        ...item,
        batch_number: '', // Will be generated when item name is entered
        time: currentTime
      }))
    );
  }, []);

  // Calculate total cost whenever items change
  useEffect(() => {
    const total = items.reduce((sum, item) => {
      const quantity = parseFloat(item.quantity) || 0;
      const price = parseFloat(item.unit_price) || 0;
      return sum + (quantity * price);
    }, 0);
    setTotalCost(total);
  }, [items]);

  // State for batch counter
  const [batchCounter, setBatchCounter] = useState(1);

  // Add useEffect to populate form with OCR data
  useEffect(() => {
    console.log('🔍 OCR Data received in StockInForm:', ocrData);
    if (ocrData && ocrData.items && ocrData.items.length > 0) {
      // Generate batch numbers and apply fuzzy matching for OCR items
      const itemsWithBatchNumbers = ocrData.items.map((item, index) => {
        const batchNumber = generateBatchNumber(item.item_name);
        setBatchCounter(prev => prev + 1); // Increment counter for each item
        
        // Apply fuzzy matching to OCR item
        const { status, catalogueItem } = matchItem(item.item_name);
        
        let processedItem = {
          ...item,
          batch_number: batchNumber,
          time: new Date().toTimeString().slice(0, 5),
          matchStatus: status
        };
        
        // Auto-fill based on match status
        if (status === 'exact') {
          processedItem.category = catalogueItem.category;
          processedItem.unit = catalogueItem.unit;
          if (!processedItem.expiry_date) {
            const d = new Date();
            d.setDate(d.getDate() + catalogueItem.expiryDays);
            processedItem.expiry_date = d.toISOString().split('T')[0];
          }
        } else if (status === 'partial') {
          processedItem.category = processedItem.category || catalogueItem.category;
          processedItem.unit = processedItem.unit || catalogueItem.unit;
          if (!processedItem.expiry_date) {
            const d = new Date();
            d.setDate(d.getDate() + catalogueItem.expiryDays);
            processedItem.expiry_date = d.toISOString().split('T')[0];
          }
        } else {
          // For unmatched items, use OCR data or defaults
          processedItem.category = processedItem.category || '';
          processedItem.expiry_date = processedItem.expiry_date || '';
        }
        
        return processedItem;
      });
      
      setItems(itemsWithBatchNumbers);
      
      // Enhanced success message with match statistics
      const exactMatches = itemsWithBatchNumbers.filter(item => item.matchStatus === 'exact').length;
      const partialMatches = itemsWithBatchNumbers.filter(item => item.matchStatus === 'partial').length;
      const newItems = itemsWithBatchNumbers.filter(item => item.matchStatus === 'none').length;
      
      let message = `OCR scan completed! Found ${ocrData.items.length} items. `;
      if (exactMatches > 0) message += `${exactMatches} exact matches, `;
      if (partialMatches > 0) message += `${partialMatches} similar items, `;
      if (newItems > 0) message += `${newItems} new items. `;
      message += 'Review and edit if needed.';
      
      showModalMessage(message, 'success');
    }
  }, [ocrData]);

  // Generate batch number with format: First 4 letters - DDMM - incrementing number
  const generateBatchNumber = (itemName = '') => {
    const now = new Date();
    const day = now.getDate().toString().padStart(2, '0');
    const month = (now.getMonth() + 1).toString().padStart(2, '0');
    
    // Get first 4 letters from item name, fallback to 'ITEM' if not enough letters
    const firstFourLetters = itemName
      .replace(/[^A-Za-z]/g, '') // Remove non-alphabetic characters
      .toUpperCase()
      .substring(0, 4)
      .padEnd(4, 'X'); // Pad with 'X' if less than 4 letters
    
    // Format: ABCD-DDMM-0001, ABCD-DDMM-0002, etc.
    const formattedNumber = batchCounter.toString().padStart(4, '0');
    
    return `${firstFourLetters}-${day}${month}-${formattedNumber}`;
  };

  // Handle input changes with fuzzy matching
  const handleInputChange = (index, field, value) => {
    const updatedItems = [...items];
    updatedItems[index][field] = value;
    
    // Fuzzy matching when item_name changes
    if (field === 'item_name') {
      const { status, catalogueItem } = matchItem(value);
      updatedItems[index].matchStatus = status;
      
      if (status === 'exact') {
        // Auto-fill ALL definitive values for exact matches
        updatedItems[index].category = catalogueItem.category;
        updatedItems[index].unit = catalogueItem.unit;
        
        // Auto-calculate expiry date if not already set
        if (!updatedItems[index].expiry_date) {
          const d = new Date();
          d.setDate(d.getDate() + catalogueItem.expiryDays);
          updatedItems[index].expiry_date = d.toISOString().split('T')[0];
        }
      } else if (status === 'partial') {
        // Suggest but do not overwrite existing user edits
        updatedItems[index].category = updatedItems[index].category || catalogueItem.category;
        updatedItems[index].unit = updatedItems[index].unit || catalogueItem.unit;
        
        // Auto-calculate expiry date if not already set
        if (!updatedItems[index].expiry_date) {
          const d = new Date();
          d.setDate(d.getDate() + catalogueItem.expiryDays);
          updatedItems[index].expiry_date = d.toISOString().split('T')[0];
        }
      }
    }
    
    // Auto-generate batch number when item name is entered
    if (field === 'item_name' && value && value.trim()) {
      const newBatchNumber = generateBatchNumber(value);
      updatedItems[index].batch_number = newBatchNumber;
      updatedItems[index].time = new Date().toTimeString().slice(0, 5);
      
      // Increment batch counter for next item
      setBatchCounter(prev => prev + 1);
    }
    
    setItems(updatedItems);
  };

  // Add new item
  const addItem = () => {
    const newItem = {
      item_name: '',
      category: '',
      quantity: '',
      unit: '',
      unit_price: '',
      batch_number: '', // Will be generated when item name is entered
      expiry_date: '',
      time: new Date().toTimeString().slice(0, 5),
      matchStatus: 'none'
    };
    setItems([...items, newItem]);
  };

  // Remove item
  const removeItem = (index) => {
    if (items.length > 1) {
      const updatedItems = items.filter((_, i) => i !== index);
      setItems(updatedItems);
    }
  };

  // Validate form data
  const validateForm = () => {
    if (!currentShift) {
      throw new Error('Please select a shift');
    }

    if (!items || items.length === 0) {
      throw new Error('At least one item is required');
    }

    const batchNumbers = [];
    const today = new Date().toISOString().split('T')[0];

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const itemNumber = i + 1;
      
      if (!item.item_name || !item.item_name.trim()) {
        throw new Error(`Item ${itemNumber}: Item name is required`);
      }
      
      if (item.item_name.trim().length > 255) {
        throw new Error(`Item ${itemNumber}: Item name cannot exceed 255 characters`);
      }
      
      if (!item.category) {
        throw new Error(`Item ${itemNumber}: Category is required`);
      }
      
      const quantity = parseFloat(item.quantity);
      if (!item.quantity || isNaN(quantity) || quantity <= 0) {
        throw new Error(`Item ${itemNumber}: Valid quantity greater than 0 is required`);
      }
      
      if (quantity > 999999) {
        throw new Error(`Item ${itemNumber}: Quantity cannot exceed 999,999`);
      }
      
      if (!item.unit) {
        throw new Error(`Item ${itemNumber}: Unit is required`);
      }
      
      const unitPrice = parseFloat(item.unit_price);
      if (item.unit_price === '' || isNaN(unitPrice) || unitPrice < 0) {
        throw new Error(`Item ${itemNumber}: Valid unit price (0 or greater) is required`);
      }
      
      if (unitPrice > 999999) {
        throw new Error(`Item ${itemNumber}: Unit price cannot exceed 999,999`);
      }
      
      if (!item.batch_number || !item.batch_number.trim()) {
        throw new Error(`Item ${itemNumber}: Batch number is required`);
      }
      
      if (item.batch_number.trim().length > 100) {
        throw new Error(`Item ${itemNumber}: Batch number cannot exceed 100 characters`);
      }
      
      // Check for duplicate batch numbers
      if (batchNumbers.includes(item.batch_number.trim())) {
        throw new Error(`Item ${itemNumber}: Duplicate batch number "${item.batch_number}"`);
      }
      batchNumbers.push(item.batch_number.trim());
      
      if (!item.expiry_date) {
        throw new Error(`Item ${itemNumber}: Expiry date is required`);
      }
      
      // Validate expiry date is not in the past (allow today)
      if (item.expiry_date < today) {
        throw new Error(`Item ${itemNumber}: Expiry date cannot be in the past`);
      }
      
      // Validate expiry date is not too far in the future (10 years)
      const maxDate = new Date();
      maxDate.setFullYear(maxDate.getFullYear() + 10);
      const maxDateString = maxDate.toISOString().split('T')[0];
      
      if (item.expiry_date > maxDateString) {
        throw new Error(`Item ${itemNumber}: Expiry date cannot be more than 10 years in the future`);
      }
      
      if (!item.time) {
        throw new Error(`Item ${itemNumber}: Time is required`);
      }
      
      // Validate time format
      const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;
      if (!timeRegex.test(item.time)) {
        throw new Error(`Item ${itemNumber}: Invalid time format. Use HH:MM format`);
      }
    }
  };

  // Show modal with message
  const showModalMessage = (message, type = 'success') => {
    setModalMessage(message);
    setModalType(type);
    setShowModal(true);
  };

  // API call function with better error handling
  const makeApiCall = async (endpoint, data) => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout

    try {
      const response = await fetch(`${API_BASE_URL}/api/stock-in${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        let errorMessage = `HTTP error! status: ${response.status}`;
        try {
          const errorResult = await response.json();
          if (errorResult.error) {
            errorMessage = errorResult.error;
          }
          if (errorResult.details && Array.isArray(errorResult.details)) {
            const detailMessages = errorResult.details.map(detail => 
              `${detail.field}: ${detail.message}`
            ).join(', ');
            errorMessage += ` - ${detailMessages}`;
          } else if (errorResult.details && typeof errorResult.details === 'string') {
            errorMessage += ` - ${errorResult.details}`;
          }
        } catch (parseError) {
          console.error('Error parsing error response:', parseError);
        }
        throw new Error(errorMessage);
      }

      const result = await response.json();
      
      if (!result.success) {
        throw new Error(result.error || 'Request failed');
      }

      return result;
    } catch (error) {
      clearTimeout(timeoutId);
      
      if (error.name === 'AbortError') {
        throw new Error('Request timed out. Please try again.');
      }
      
      if (error.name === 'TypeError' && error.message.includes('fetch')) {
        throw new Error('Unable to connect to server. Please ensure the backend is running on http://localhost:5000');
      }
      
      throw error;
    }
  };

  // Handle draft save
  const handleSaveDraft = async () => {
    setIsSubmitting(true);
    showModalMessage('Saving draft...', 'loading');

    try {
      validateForm();

      const formData = {
        shift: currentShift,
        items: items.map(item => ({
          ...item,
          quantity: parseFloat(item.quantity),
          unit_price: parseFloat(item.unit_price)
        }))
      };

      const result = await makeApiCall('/draft', formData);
      
      showModalMessage(`Draft saved successfully! Stock In ID: ${result.data.stock_in_id}`, 'success');
      
    } catch (error) {
      console.error('Error saving draft:', error);
      showModalMessage(`Error saving draft: ${error.message}`, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle final submission
  const handleSubmit = async () => {
    setIsSubmitting(true);
    showModalMessage('Submitting stock in record...', 'loading');

    try {
      validateForm();

      const formData = {
        shift: currentShift,
        items: items.map(item => ({
          ...item,
          quantity: parseFloat(item.quantity),
          unit_price: parseFloat(item.unit_price)
        }))
      };

      const result = await makeApiCall('', formData);
      
      showModalMessage(
        `Stock in record submitted successfully! 
         Stock In ID: ${result.data.stock_in_id}
         Total Amount: ₹${result.data.total_amount}`, 
        'success'
      );

      // Call success callback to refresh inventory
      if (onSuccess) {
        onSuccess();
      }

      // Reset form after successful submission
      setTimeout(() => {
        resetForm();
      }, 2000);
      
    } catch (error) {
      console.error('Error submitting form:', error);
      showModalMessage(`Error submitting: ${error.message}`, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Reset form to initial state
  const resetForm = () => {
    setBatchCounter(1); // Reset batch counter
    setItems([{
      item_name: '',
      category: '',
      quantity: '',
      unit: '',
      unit_price: '',
      batch_number: '', // Will be generated when item name is entered
      expiry_date: '',
      time: new Date().toTimeString().slice(0, 5)
    }]);
    setTotalCost(0);
    setShowModal(false);
  };

  // Modal component
  const Modal = ({ show, message, type, onClose }) => {
    if (!show) return null;

    const getCheckmarkClass = () => {
      switch (type) {
        case 'success': return 'checkmark green';
        case 'error': return 'checkmark red';
        case 'loading': return 'checkmark orange';
        default: return 'checkmark';
      }
    };

    const getCheckmarkSymbol = () => {
      switch (type) {
        case 'success': return '✓';
        case 'error': return '✗';
        case 'loading': return '⟳';
        default: return '!';
      }
    };

    return (
      <div className="modal-overlay" onClick={onClose}>
        <div className="modal-box" onClick={e => e.stopPropagation()}>
          <div className={getCheckmarkClass()}>
            {getCheckmarkSymbol()}
          </div>
          <p style={{ whiteSpace: 'pre-line', marginTop: '10px' }}>{message}</p>
          {type !== 'loading' && (
            <button onClick={onClose} className="ok-btn">OK</button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="container">
      {onBack && (
        <div className="form-header">
          <button className="back-button" onClick={onBack}>
            ← Back to Scanner
          </button>
          {ocrData && (
            <div className="ocr-indicator">
              📄 Data from OCR scan
            </div>
          )}
        </div>
      )}
      
      {/* Add bill image display if available - moved to top */}
      {ocrData && (
        <div className="bill-image-preview">
          <h4 className="bill-image-title">Original Bill Image</h4>
          <div className="bill-image-container">
            {ocrData.previewImage ? (
              <img 
                src={ocrData.previewImage} 
                alt="Original Bill" 
                className="bill-image clickable"
                onClick={() => setIsImageModalOpen(true)}
                title="Click to enlarge"
                onError={(e) => {
                  console.error('Failed to load bill image');
                  e.target.style.display = 'none';
                  e.target.nextSibling.style.display = 'block';
                }}
              />
            ) : (
              <div className="image-error">
                <p>❌ No image data available</p>
                <small>Available OCR data: {JSON.stringify(Object.keys(ocrData))}</small>
                <br />
                <small>Filename: {ocrData.filename || 'No filename'}</small>
              </div>
            )}
            <div className="image-error" style={{ display: 'none' }}>
              <p>❌ Failed to load bill image</p>
              <small>Filename: {ocrData.filename || 'Unknown'}</small>
            </div>
          </div>
        </div>
      )}
      
      {/* Add OCR text display if available */}
      {ocrData && ocrData.rawText && (
        <div className="ocr-text-preview">
          <details>
            <summary>View Original OCR Text</summary>
            <pre>{ocrData.rawText}</pre>
          </details>
        </div>
      )}
      
      <div className="form-box">
        {/* Production Date */}
        <div className="production-date-container">
          <label>Production Date:</label>
          <input
            type="date"
            value={productionDate}
            onChange={(e) => setProductionDate(e.target.value)}
          />
        </div>

        {/* Shift Selector */}
        <div className="form-group">
          <label>Shift</label>
          <select 
            value={currentShift} 
            onChange={(e) => setCurrentShift(e.target.value)}
          >
            <option value="">Select Shift</option>
            {shifts.map(shift => (
              <option key={shift} value={shift}>{shift}</option>
            ))}
          </select>
        </div>

        <h3>Items</h3>

        {items.map((item, index) => (
          <div key={index} className={`item-box ${item.matchStatus === 'exact' ? 'exact-match' : item.matchStatus === 'partial' ? 'partial-match' : item.matchStatus === 'none' && item.item_name.trim() ? 'none-match' : ''}`}>
            {items.length > 1 && (
              <button 
                onClick={() => removeItem(index)}
                className="delete-button"
                type="button"
              >
                ×
              </button>
            )}
            
            {item.matchStatus === 'exact' && (
              <span className="match-indicator exact" title="Exact match found">✓</span>
            )}
            {item.matchStatus === 'partial' && (
              <span className="match-indicator partial" title="Similar item found">⚠</span>
            )}
            {item.matchStatus === 'none' && item.item_name.trim() && (
              <span className="match-indicator none" title="New item">×</span>
            )}
            
            <div className="form-group">
              <label>Item Name</label>
              <div className="input-with-status">
                <input
                  type="text"
                  name="item_name"
                  placeholder="Enter Item Name"
                  value={item.item_name}
                  onChange={(e) => handleInputChange(index, 'item_name', e.target.value)}
                  className={`item-name-input ${item.matchStatus}`}
                />
              </div>
            </div>
            
            <div className="form-group">
              <label>Category</label>
              <select
                value={item.category}
                onChange={(e) => handleInputChange(index, 'category', e.target.value)}
              >
                <option value="">Select Category</option>
                {categories.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
            
            <div className="triple-inline">
              <div className="form-group">
                <label>Quantity</label>
                <input
                  type="number"
                  name="quantity"
                  placeholder="Quantity"
                  value={item.quantity}
                  onChange={(e) => handleInputChange(index, 'quantity', e.target.value)}
                  step="0.001"
                  min="0"
                />
              </div>
              
              <div className="form-group">
                <label>Unit</label>
                <select
                  value={item.unit}
                  onChange={(e) => handleInputChange(index, 'unit', e.target.value)}
                >
                  <option value="">Select Unit</option>
                  {units.map(unit => (
                    <option key={unit} value={unit}>{unit}</option>
                  ))}
                </select>
              </div>
              
              <div className="form-group">
                <label>Unit Price</label>
                <input
                  type="number"
                  name="unit_price"
                  placeholder="Unit Price"
                  value={item.unit_price}
                  onChange={(e) => handleInputChange(index, 'unit_price', e.target.value)}
                  step="0.01"
                  min="0"
                />
              </div>
            </div>
            
            <div className="inline-fields">
              <div className="batch-field">
                <label>Batch Number</label>
                <input
                  type="text"
                  placeholder="Batch Number"
                  value={item.batch_number}
                  onChange={(e) => handleInputChange(index, 'batch_number', e.target.value)}
                />
              </div>
              
              <div className="expiry-field">
                <label>Expiry Date</label>
                <input
                  type="date"
                  name="expiry_date"
                  value={item.expiry_date}
                  onChange={(e) => handleInputChange(index, 'expiry_date', e.target.value)}
                  className="expiry-input"
                />
              </div>
            </div>
            
            <div className="form-group" style={{ display: 'none' }}>
              <label>Time</label>
              <input
                type="time"
                value={item.time}
                onChange={(e) => handleInputChange(index, 'time', e.target.value)}
              />
            </div>

          </div>
        ))}

        <button onClick={addItem} className="add-button">
          + Add More Items
        </button>

        {/* Total Cost */}
        <div className="total-cost-card">
          <span className="label">Total Cost of Raw Materials</span>
          <span className="amount">₹{totalCost.toFixed(2)}</span>
        </div>

        <div className="button-group">
          <button 
            onClick={handleSaveDraft}
            className="draft-btn"
            disabled={isSubmitting}
          >
            💾 {isSubmitting ? 'Saving...' : 'Save as Draft'}
          </button>
          
          <button 
            onClick={handleSubmit}
            className="submit-btn"
            disabled={isSubmitting}
          >
            ➤ {isSubmitting ? 'Submitting...' : 'Submit'}
          </button>
        </div>
      </div>

      {/* Image Enlargement Modal */}
      {isImageModalOpen && ocrData && ocrData.previewImage && (
        <div className="image-modal-overlay" onClick={() => setIsImageModalOpen(false)}>
          <div className="image-modal-content" onClick={(e) => e.stopPropagation()}>
            <button 
              className="image-modal-close"
              onClick={() => setIsImageModalOpen(false)}
              title="Close"
            >
              ×
            </button>
            <img 
              src={ocrData.previewImage} 
              alt="Original Bill - Enlarged" 
              className="image-modal-img"
            />
            <div className="image-modal-info">
              <p>Original Bill Image</p>
              <small>Filename: {ocrData.filename || 'Unknown'}</small>
            </div>
          </div>
        </div>
      )}

      <Modal 
        show={showModal} 
        message={modalMessage} 
        type={modalType}
        onClose={() => setShowModal(false)} 
      />
    </div>
  );
};

export default StockInForm;
