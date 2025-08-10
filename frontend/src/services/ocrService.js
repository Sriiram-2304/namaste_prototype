import { autoCompressImage } from '../utils/imageCompression';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

class OCRService {
  static async processImage(imageFile, options = {}) {
    // Compress image before uploading if not disabled
    let fileToUpload = imageFile;
    if (options.skipCompression !== true) {
      try {
        console.log('📏 Compressing image before upload...');
        fileToUpload = await autoCompressImage(imageFile);

        console.log('📏 Image compression results:', {
          originalSize: `${(imageFile.size / 1024 / 1024).toFixed(2)} MB`,
          compressedSize: `${(fileToUpload.size / 1024 / 1024).toFixed(2)} MB`,
          compressionRatio: `${(imageFile.size / fileToUpload.size).toFixed(2)}x`
        });
      } catch (error) {
        console.warn('⚠️ Image compression failed, using original image:', error);
        // Continue with original file if compression fails
      }
    }

    const formData = new FormData();
    formData.append('image', fileToUpload);
    formData.append('language', options.language || 'eng');
    formData.append('engine', options.engine || '2');
    formData.append('detectOrientation', options.detectOrientation !== false);
    formData.append('isTable', options.isTable !== false);

    console.log('📤 Sending OCR request to:', `${API_BASE_URL}/api/ocr/process-image`);
    console.log('📁 File details:', {
      name: imageFile.name,
      size: imageFile.size,
      type: imageFile.type
    });

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 60000); // 60 second timeout

      const response = await fetch(`${API_BASE_URL}/api/ocr/process-image`, {
        method: 'POST',
        body: formData,
        signal: controller.signal,
        // Don't set Content-Type header - let browser set it with boundary for FormData
      });

      clearTimeout(timeoutId);

      console.log('📥 OCR Response status:', response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('❌ OCR API Error:', errorText);
        throw new Error(`HTTP error! status: ${response.status} - ${errorText}`);
      }

      const result = await response.json();
      console.log('✅ OCR Success:', result);
      return result;
    } catch (error) {
      if (error.name === 'AbortError') {
        throw new Error('Request timed out. Please try again with a smaller image.');
      }

      if (error.message.includes('fetch')) {
        throw new Error(`Cannot connect to server at ${API_BASE_URL}. Please check your network connection and ensure the backend is running.`);
      }

      console.error('❌ OCR Service Error:', error);
      throw error;
    }
  }

  static async processImageFromURL(imageUrl, options = {}) {
    try {
      const response = await fetch(`${API_BASE_URL}/api/ocr/process-url`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          imageUrl,
          language: options.language || 'eng',
          engine: options.engine || 2
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      return result;
    } catch (error) {
      console.error('OCR Service Error:', error);
      throw error;
    }
  }

  static async processBase64Image(base64Data, options = {}) {
    try {
      const response = await fetch(`${API_BASE_URL}/api/ocr/process-base64`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          imageData: base64Data,
          language: options.language || 'eng',
          engine: options.engine || 2
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      return result;
    } catch (error) {
      console.error('OCR Service Error:', error);
      throw error;
    }
  }

  static async processAndCreateStock(imageFile, options = {}) {
    const formData = new FormData();
    formData.append('image', imageFile);
    formData.append('shift', options.shift || 'Morning');
    formData.append('autoSubmit', options.autoSubmit || false);

    try {
      const response = await fetch(`${API_BASE_URL}/api/ocr/process-and-create-stock`, {
        method: 'POST',
        body: formData
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      return result;
    } catch (error) {
      console.error('OCR Service Error:', error);
      throw error;
    }
  }

  static async validateAPIKey() {
    try {
      const response = await fetch(`${API_BASE_URL}/api/ocr/validate-api`);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      return result;
    } catch (error) {
      console.error('OCR Service Error:', error);
      throw error;
    }
  }

  static async getUsageStats() {
    try {
      const response = await fetch(`${API_BASE_URL}/api/ocr/usage-stats`);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      return result;
    } catch (error) {
      console.error('OCR Service Error:', error);
      throw error;
    }
  }
}

export default OCRService;