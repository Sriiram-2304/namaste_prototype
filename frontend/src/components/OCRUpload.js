import React, { useRef, useState } from "react";
import "./OCRUpload-module.css";
import { autoCompressImage } from "../utils/imageCompression";

const OCRUpload = ({ onOCRSuccess, onBack }) => {
  const fileInputRef = useRef(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [dragActive, setDragActive] = useState(false);

  const handleFileSelect = (file) => {
    if (!file) return;
    
    // Validate file type
    if (!file.type.startsWith('image/')) {
      setError("Please select a valid image file");
      return;
    }

    setError(null);
    
    // Preview image
    const reader = new FileReader();
    reader.onloadend = () => setImagePreview(reader.result);
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    handleFileSelect(file);
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  };

  const handleScanBill = async () => {
    const file = fileInputRef.current?.files[0];
    if (!file && !imagePreview) {
      setError("Please select an image file to scan.");
      return;
    }

    setLoading(true);
    setError(null);
    
    try {
      // Compress image before uploading
      console.log('📏 Compressing image before upload...');
      const compressedFile = await autoCompressImage(file);
      
      console.log('📏 Image compression results:', {
        originalSize: `${(file.size / 1024 / 1024).toFixed(2)} MB`,
        compressedSize: `${(compressedFile.size / 1024 / 1024).toFixed(2)} MB`,
        compressionRatio: `${(file.size / compressedFile.size).toFixed(2)}x`
      });

      const formData = new FormData();
      formData.append("file", compressedFile);

      // Call your backend OCR endpoint
      const response = await fetch("/api/ocr/process-and-create-stock", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || `Server error: ${response.status}`);
      }

      const result = await response.json();
      
      // Transform OCR result to match StockInForm format
      const transformedItems = result.items?.map((item, index) => ({
        id: Date.now() + index,
        itemName: item.name || '',
        category: item.category || '',
        quantity: item.quantity || '',
        unit: item.unit || '',
        unitPrice: item.price || '',
        batchNumber: generateBatchNumber(item.name || `Item${index + 1}`),
        expiryDate: item.expiryDate || '',
        expiryTime: item.expiryTime || '23:59'
      })) || [];

      // Pass the parsed data back to parent component
      if (onOCRSuccess) {
        onOCRSuccess({
          ...result,
          items: transformedItems,
          ocrText: result.ocrText
        });
      }

    } catch (err) {
      console.error("OCR Error:", err);
      setError(err.message || "Failed to process the image. Please try again.");
      
      // Check for timeout errors and suggest using a smaller image
      if (err.name === 'AbortError' || err.message.includes('timeout')) {
        setError("Request timed out. Please try again with a smaller image.");
      }
    } finally {
      setLoading(false);
    }
  };

  const generateBatchNumber = (itemName) => {
    const now = new Date();
    const date = now.toISOString().slice(0, 10).replace(/-/g, '');
    const time = now.toTimeString().slice(0, 5).replace(':', '');
    const cleanName = itemName.replace(/[^a-zA-Z0-9]/g, '').slice(0, 3).toUpperCase();
    return `${cleanName}${date}${time}`;
  };

  const handleCameraCapture = () => {
    if (fileInputRef.current) {
      fileInputRef.current.setAttribute('capture', 'environment');
      fileInputRef.current.click();
    }
  };

  const handleReset = () => {
    setImagePreview(null);
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <div className="ocr-upload-container">
      <div className="ocr-header">
        <button className="back-button" onClick={onBack}>
          ← Back
        </button>
        <h2>Scan Bill</h2>
      </div>

      <div className="scan-options">
        <div
          className={`upload-area ${dragActive ? 'drag-active' : ''}`}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
        >
          <div className="camera-icon">📷</div>
          <p>Take a photo of your bill</p>
          
          <div className="upload-buttons">
            <button 
              className="camera-btn"
              onClick={handleCameraCapture}
              disabled={loading}
            >
              📱 Camera
            </button>
            
            <button 
              className="gallery-btn"
              onClick={() => fileInputRef.current?.click()}
              disabled={loading}
            >
              📁 Gallery
            </button>
          </div>
          
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            style={{ display: 'none' }}
          />
        </div>

        {imagePreview && (
          <div className="image-preview">
            <img src={imagePreview} alt="Selected bill" />
            <div className="preview-actions">
              <button 
                className="scan-button"
                onClick={handleScanBill}
                disabled={loading}
              >
                {loading ? "Processing..." : "Scan Bill"}
              </button>
              <button 
                className="reset-button"
                onClick={handleReset}
                disabled={loading}
              >
                Choose Different Image
              </button>
            </div>
          </div>
        )}
      </div>

      {loading && (
        <div className="loading-overlay">
          <div className="loading-spinner"></div>
          <p>Scanning your bill...</p>
        </div>
      )}

      {error && (
        <div className="error-message">
          <span className="error-icon">⚠️</span>
          {error}
        </div>
      )}
    </div>
  );
};

export default OCRUpload;
