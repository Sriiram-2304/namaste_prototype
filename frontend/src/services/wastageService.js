const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

/**
 * Upload photos for a waste record
 * @param {Array} photos - Array of photo objects with file property
 * @param {number} stockOutId - ID of the stock out record to associate photos with
 * @returns {Promise} - Promise resolving to the upload result
 */
export const uploadWastagePhotos = async (photos, stockOutId) => {
  try {
    if (!photos || photos.length === 0) {
      return { success: true, message: 'No photos to upload', data: [] };
    }

    const formData = new FormData();
    
    // Add each photo to the form data
    photos.forEach((photo, index) => {
      formData.append('photos', photo.file, photo.file.name);
    });

    // Add stock_out_id if provided
    if (stockOutId) {
      formData.append('stock_out_id', stockOutId);
    }

    const response = await fetch(`${API_BASE_URL}/api/wastage/photos/upload`, {
      method: 'POST',
      body: formData,
      // Don't set Content-Type header when using FormData
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || `HTTP ${response.status}: Failed to upload photos`);
    }

    return await response.json();
  } catch (error) {
    console.error('Error uploading wastage photos:', error);
    throw error;
  }
};

/**
 * Get photos for a specific waste record
 * @param {number} stockOutId - ID of the stock out record
 * @returns {Promise} - Promise resolving to the photos data
 */
export const getWastagePhotos = async (stockOutId) => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/wastage/photos/${stockOutId}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || `HTTP ${response.status}: Failed to get photos`);
    }

    return await response.json();
  } catch (error) {
    console.error(`Error getting photos for waste record ${stockOutId}:`, error);
    throw error;
  }
};