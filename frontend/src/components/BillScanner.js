import React, { useState, useRef, useCallback } from 'react';
import './BillScanner-module.css';
import { autoCompressImage } from '../utils/imageCompression';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const BillScanner = ({ onItemsExtracted, onError }) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [previewImage, setPreviewImage] = useState(null);
  const [processingProgress, setProcessingProgress] = useState(0);
  const [extractedItems, setExtractedItems] = useState([]);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  
  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);

  // Handle file selection
  const handleFileSelect = useCallback((event) => {
    const file = event.target.files[0];
    if (file) {
      setSelectedFile(file);
      setError(null);
      setSuccess(null);
      
      // Create preview
      const reader = new FileReader();
      reader.onload = (e) => {
        console.log('🖼️ Preview image created, length:', e.target.result.length);
        setPreviewImage(e.target.result);
      };
      reader.readAsDataURL(file);
    }
  }, []);

  // Handle camera capture
  const handleCameraCapture = useCallback(() => {
    if (cameraInputRef.current) {
      cameraInputRef.current.click();
    }
  }, []);

  // Handle file upload
  const handleFileUpload = useCallback(() => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  }, []);

  // Cancel processing
  const cancelProcessing = useCallback(() => {
    setIsProcessing(false);
    setProcessingProgress(0);
    setError('Processing cancelled by user');
  }, []);

  // Process image with OCR
  const processImage = useCallback(async () => {
    if (!selectedFile) {
      setError('Please select an image first');
      return;
    }

    // Validate file size (max 50MB)
    if (selectedFile.size > 50 * 1024 * 1024) {
      setError('Image file is too large. Please select an image smaller than 50MB.');
      return;
    }

    // Validate file type
    if (!selectedFile.type.startsWith('image/')) {
      setError('Please select a valid image file (JPG, PNG, etc.)');
      return;
    }

    setIsProcessing(true);
    setError(null);
    setSuccess(null);
    setProcessingProgress(0);

    let progressInterval;
    let controller;

    try {
      // Simulate progress updates
      progressInterval = setInterval(() => {
        setProcessingProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return 90;
          }
          return prev + 10;
        });
      }, 500);
      
      // Compress image before uploading
      setProcessingProgress(10);
      const compressedFile = await autoCompressImage(selectedFile);
      setProcessingProgress(30);
      
      console.log('📏 Image compression results:', {
        originalSize: `${(selectedFile.size / 1024 / 1024).toFixed(2)} MB`,
        compressedSize: `${(compressedFile.size / 1024 / 1024).toFixed(2)} MB`,
        compressionRatio: `${(selectedFile.size / compressedFile.size).toFixed(2)}x`
      });

      const formData = new FormData();
      formData.append('image', compressedFile, selectedFile.name);
      formData.append('language', 'eng');
      formData.append('engine', '2');
      formData.append('detectOrientation', 'true');
      formData.append('isTable', 'true');

      console.log('📤 Sending OCR request to:', `${API_BASE_URL}/api/ocr/process-image`);
      console.log('📁 File details:', {
        name: selectedFile.name,
        size: `${(compressedFile.size / 1024 / 1024).toFixed(2)} MB`,
        type: compressedFile.type,
        originalSize: `${(selectedFile.size / 1024 / 1024).toFixed(2)} MB`
      });

      controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 60000); // 60 second timeout

      const response = await fetch(`${API_BASE_URL}/api/ocr/process-image`, {
        method: 'POST',
        body: formData,
        signal: controller.signal
      });

      clearTimeout(timeoutId);
      if (progressInterval) clearInterval(progressInterval);
      setProcessingProgress(100);

      console.log('📥 OCR Response status:', response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('❌ OCR API Error Response:', errorText);
        
        let errorMessage = `Server error (${response.status})`;
        try {
          const errorJson = JSON.parse(errorText);
          errorMessage = errorJson.error || errorJson.message || errorMessage;
        } catch (e) {
          // Use default error message if JSON parsing fails
        }
        
        throw new Error(errorMessage);
      }

      const result = await response.json();
      console.log('✅ OCR Response:', result);

      if (result.success) {
        setExtractedItems(result.data.extractedItems);
        setSuccess(`Successfully extracted ${result.data.extractedItems.length} items from the image!`);
        
        // Call parent callback if provided
        if (onItemsExtracted) {
          // Create preview image from selectedFile if previewImage state is null
          const createPreviewAndCallback = () => {
            if (previewImage) {
              console.log('🖼️ Using existing previewImage state');
              onItemsExtracted({
                items: result.data.extractedItems,
                rawText: result.data.rawText,
                filename: result.data.filename,
                previewImage: previewImage
              });
            } else if (selectedFile) {
              console.log('🖼️ Creating preview image from selectedFile');
              const reader = new FileReader();
              reader.onload = (e) => {
                console.log('🖼️ Preview image created for callback, length:', e.target.result.length);
                onItemsExtracted({
                  items: result.data.extractedItems,
                  rawText: result.data.rawText,
                  filename: result.data.filename,
                  previewImage: e.target.result
                });
              };
              reader.readAsDataURL(selectedFile);
            } else {
              console.log('🖼️ No image data available');
              onItemsExtracted({
                items: result.data.extractedItems,
                rawText: result.data.rawText,
                filename: result.data.filename,
                previewImage: null
              });
            }
          };
          
          createPreviewAndCallback();
        }
      } else {
        throw new Error(result.error || 'OCR processing failed');
      }

    } catch (error) {
      console.error('❌ OCR processing error:', error);
      
      let errorMessage = 'Failed to process image';
      
      if (error.name === 'AbortError') {
        errorMessage = 'Request timed out. Please try again with a smaller image.';
      } else if (error.message.includes('fetch') || error.message.includes('NetworkError')) {
        errorMessage = `Cannot connect to server at ${API_BASE_URL}. Please check:
        1. Your phone and computer are on the same WiFi network
        2. Backend server is running on your computer
        3. Use your computer's IP address instead of localhost`;
      } else {
        errorMessage = error.message;
      }
      
      setError(errorMessage);
      
      if (onError) {
        onError(error);
      }
    } finally {
      if (progressInterval) clearInterval(progressInterval);
      setIsProcessing(false);
      setTimeout(() => setProcessingProgress(0), 2000);
    }
  }, [selectedFile, onItemsExtracted, onError]);

  // Reset scanner
  const resetScanner = useCallback(() => {
    console.log('🔄 Resetting scanner - clearing preview image');
    setSelectedFile(null);
    setPreviewImage(null);
    setExtractedItems([]);
    setError(null);
    setSuccess(null);
    setProcessingProgress(0);
    setIsProcessing(false); // Also reset processing state
    
    // Clear file inputs
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (cameraInputRef.current) cameraInputRef.current.value = '';
  }, []);

  return (
    <div className="bill-scanner-container">
      {!previewImage && (
        <div className="scanner-options">
          <div 
            className="scan-bill-section" 
            onClick={handleCameraCapture}
          >
            <div className="camera-icon">📷</div>
            <div className="scan-title">Scan Bill</div>
            <div className="scan-subtitle">Take a photo of your bill</div>
          </div>

          <div 
            className="upload-section" 
            onClick={handleFileUpload}
          >
            <div className="upload-icon">⬆️</div>
            <div className="upload-title">Upload Image</div>
            <div className="upload-subtitle">Choose from gallery</div>
          </div>
        </div>
      )}

      {/* Hidden file inputs */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileSelect}
        className="file-input"
      />
      
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileSelect}
        className="file-input"
      />

      {/* Image Preview */}
      {previewImage && (
        <div className="image-preview">
          <img 
            src={previewImage} 
            alt="Receipt preview" 
            className="preview-image"
          />
          
          <div className="preview-actions">
            <button 
              onClick={resetScanner}
              className="reset-button"
              disabled={isProcessing}
            >
              📷 Take Another Photo
            </button>
            
            <button 
              onClick={processImage}
              className="process-button"
              disabled={isProcessing}
            >
              {isProcessing ? 'Processing...' : '🔍 Extract Items'}
            </button>
          </div>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="error-message">
          ❌ {error}
        </div>
      )}

      {/* Success Message */}
      {success && (
        <div className="success-message">
          ✅ {success}
        </div>
      )}

      {/* Processing Overlay */}
      {isProcessing && (
        <div className="processing-overlay">
          <div className="processing-content">
            <div className="processing-spinner"></div>
            <h3>Processing Your Receipt...</h3>
            <p>Extracting items and prices using OCR technology</p>
            
            <div className="processing-progress">
              <div 
                className="progress-bar" 
                style={{ width: `${processingProgress}%` }}
              ></div>
            </div>
            
            <p>{processingProgress}% Complete</p>
            
            <button 
              onClick={cancelProcessing}
              className="cancel-processing-btn"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Extracted Items Preview */}
      {extractedItems.length > 0 && (
        <div className="extracted-items-preview">
          <h3>📋 Extracted Items ({extractedItems.length})</h3>
          
          {extractedItems.map((item, index) => (
            <div key={index} className="extracted-item">
              <div className="item-info">
                <div className="item-name">{item.item_name}</div>
                <div className="item-details">
                  {item.quantity} {item.unit} • {item.category}
                </div>
              </div>
              <div className="item-price">
                ₹{item.unit_price}
              </div>
            </div>
          ))}
          
          <button 
            onClick={() => {
              if (onItemsExtracted) {
                // Create preview image from selectedFile for manual entry
                const createPreviewAndCallback = () => {
                  if (previewImage) {
                    console.log('🖼️ Using existing previewImage for manual entry');
                    onItemsExtracted({
                      items: extractedItems,
                      rawText: '',
                      filename: selectedFile?.name || 'scanned-receipt',
                      previewImage: previewImage
                    });
                  } else if (selectedFile) {
                    console.log('🖼️ Creating preview image for manual entry');
                    const reader = new FileReader();
                    reader.onload = (e) => {
                      console.log('🖼️ Manual entry preview image created, length:', e.target.result.length);
                      onItemsExtracted({
                        items: extractedItems,
                        rawText: '',
                        filename: selectedFile?.name || 'scanned-receipt',
                        previewImage: e.target.result
                      });
                    };
                    reader.readAsDataURL(selectedFile);
                  } else {
                    console.log('🖼️ No image data available for manual entry');
                    onItemsExtracted({
                      items: extractedItems,
                      rawText: '',
                      filename: selectedFile?.name || 'scanned-receipt',
                      previewImage: null
                    });
                  }
                };
                
                createPreviewAndCallback();
              }
            }}
            className="continue-button"
          >
            ✅ Continue with These Items
          </button>
        </div>
      )}
    </div>
  );
};

export default BillScanner;