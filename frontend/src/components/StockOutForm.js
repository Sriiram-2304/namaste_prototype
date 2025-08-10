import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { FiSearch, FiPlus, FiMinus, FiX, FiUser, FiCamera } from 'react-icons/fi';
import './StockOutForm-module.css';
import { uploadWastagePhotos } from '../services/wastageService';
import Usage from './Usage';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

// Regular Modal for selection lists
const Modal = ({ children, onClose }) => (
    <div className="modal-overlay" onClick={onClose}>
        <div className="modal-content" onClick={e => e.stopPropagation()}>
            {children}
        </div>
    </div>
);

// Success Modal with animation
const SuccessModal = ({ show, message, onClose }) => {
    if (!show) return null;
    
    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="success-modal-box" onClick={e => e.stopPropagation()}>
                <div className="checkmark green">✓</div>
                <p>{message}</p>
                <button onClick={onClose} className="ok-btn">OK</button>
            </div>
        </div>
    );
};

// Image component with multiple fallback handling
const ImageWithFallback = ({ src, alt, fallback, placeholder, ...props }) => {
    const [imgSrc, setImgSrc] = useState(src);
    const [errorCount, setErrorCount] = useState(0);
    const [isLoading, setIsLoading] = useState(true);

    const handleError = (e) => {
        console.log(`🚫 Image error for ${alt}:`, {
            currentSrc: imgSrc,
            errorCount,
            naturalWidth: e.target.naturalWidth,
            naturalHeight: e.target.naturalHeight
        });
        
        if (errorCount === 0 && fallback && fallback !== imgSrc) {
            console.log(`🔄 Trying fallback for ${alt}: ${fallback}`);
            setImgSrc(fallback);
            setErrorCount(1);
        } else if (errorCount === 1 && placeholder && placeholder !== imgSrc) {
            console.log(`🔄 Trying placeholder for ${alt}: ${placeholder}`);
            setImgSrc(placeholder);
            setErrorCount(2);
        } else {
            console.log(`❌ All fallbacks failed for ${alt}, creating canvas placeholder`);
            // Create a simple colored placeholder if all else fails
            const canvas = document.createElement('canvas');
            canvas.width = 300;
            canvas.height = 200;
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = '#ff6b35';
            ctx.fillRect(0, 0, 300, 200);
            ctx.fillStyle = 'white';
            ctx.font = 'bold 16px Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            const text = alt.length > 12 ? alt.substring(0, 10) + '..' : alt;
            ctx.fillText(text, 150, 100);
            setImgSrc(canvas.toDataURL());
            setErrorCount(3);
        }
        setIsLoading(false);
    };

    const handleLoad = (e) => {
        setIsLoading(false);
        console.log(`✅ Image loaded successfully for ${alt}:`, {
            src: imgSrc,
            naturalWidth: e.target.naturalWidth,
            naturalHeight: e.target.naturalHeight
        });
    };

    useEffect(() => {
        console.log(`🔄 ImageWithFallback useEffect for ${alt}:`, { src, fallback, placeholder });
        setImgSrc(src);
        setErrorCount(0);
        setIsLoading(true);
    }, [src, alt]);

    return (
        <img 
            src={imgSrc} 
            alt={alt} 
            onError={handleError}
            onLoad={handleLoad}
            {...props}
            style={{ 
                ...props.style,
                backgroundColor: isLoading ? '#f8f9fa' : 'transparent',
                opacity: isLoading ? 0.7 : 1,
                transition: 'opacity 0.3s ease'
            }}
        />
    );
};

const StockOutForm = () => {
    // State for UI
    const [activeSubTab, setActiveSubTab] = useState('Waste');
    const [searchTerm, setSearchTerm] = useState('');
    const [activeCategory, setActiveCategory] = useState('All');
    const [wastedItems, setWastedItems] = useState({});
    const [notes, setNotes] = useState('');
    const [photos, setPhotos] = useState([]);
    const fileInputRef = useRef(null);

    // State for API data
    const [menuItems, setMenuItems] = useState([]);
    const [wasteReasons, setWasteReasons] = useState([]);
    const [staffMembers, setStaffMembers] = useState([]);
    const [categories, setCategories] = useState(['All']);
    const [rawItems, setRawItems] = useState([]);

    // State for selections
    const [wasteReason, setWasteReason] = useState(null);
    const [recordedBy, setRecordedBy] = useState(null);

    // State for modals
    const [isReasonModalOpen, setReasonModalOpen] = useState(false);
    const [isStaffModalOpen, setStaffModalOpen] = useState(false);
    const [isConfirmModalOpen, setConfirmModalOpen] = useState(false);

    // State for loading and errors
    const [isLoading, setIsLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState(null);
    const [success, setSuccess] = useState(null);
    const [showSuccessModal, setShowSuccessModal] = useState(false);
    const [successMessage, setSuccessMessage] = useState('');

    // API fetch helper function
    const fetchData = useCallback(async (path, setter, errorMessage) => {
        try {
            console.log(`Fetching data from: ${API_BASE_URL}${path}`);
            const res = await fetch(`${API_BASE_URL}${path}`);

            if (!res.ok) {
                throw new Error(`HTTP ${res.status}: ${res.statusText}`);
            }

            const json = await res.json();
            console.log(`Response from ${path}:`, json);

            if (json.success) {
                // Remove duplicates based on id for waste reasons
                let data = json.data || [];
                if (path === '/api/wastage/reasons') {
                    data = data.filter((item, index, self) => 
                        index === self.findIndex(t => t.id === item.id)
                    );
                }
                
                // Debug image URLs for menu items
                if (path === '/api/menu/items' && data.length > 0) {
                    console.log('=== IMAGE DEBUG INFO ===');
                    console.log('API_BASE_URL:', API_BASE_URL);
                    console.log('Sample menu item:', data[0]);
                    console.log('All menu items with image URLs:');
                    data.forEach(item => {
                        console.log(`${item.name}:`);
                        console.log(`  - Main: ${item.img}`);
                        console.log(`  - Fallback: ${item.fallback_img}`);
                        console.log(`  - Placeholder: ${item.placeholder_img}`);
                    });
                    
                    // Test the actual image URLs being generated
                    const testUrls = [
                        data[0]?.img,
                        data[0]?.fallback_img,
                        `${API_BASE_URL}/uploads/menu-items/original/chicken_tikka.jpg`,
                        `${API_BASE_URL}/images/chicken_tikka.jpg`
                    ].filter(Boolean);
                    
                    console.log('Testing image accessibility:');
                    testUrls.forEach(url => {
                        fetch(url, { method: 'HEAD' })
                            .then(response => {
                                console.log(`${url}: ${response.status} ${response.ok ? '✅' : '❌'}`);
                                if (!response.ok) {
                                    console.log(`  Response headers:`, [...response.headers.entries()]);
                                }
                            })
                            .catch(error => {
                                console.log(`${url}: ERROR ❌`, error.message);
                            });
                    });
                    console.log('========================');
                }
                
                setter(data);
            } else {
                console.error(`Failed to fetch ${path}:`, json.error || 'Unknown error');
                setError(`${errorMessage}: ${json.error || 'Unknown error'}`);
            }
        } catch (e) {
            console.error(`Error fetching ${path}:`, e);
            if (e.name === 'TypeError' && e.message.includes('fetch')) {
                setError(`${errorMessage}: Network connection failed`);
            } else {
                setError(`${errorMessage}: ${e.message}`);
            }
        }
    }, []);

    // Load all data on component mount
    useEffect(() => {
        const loadData = async () => {
            setIsLoading(true);
            setError(null);

            // First test API connection
            try {
                console.log('Testing API connection to:', `${API_BASE_URL}/api/health`);
                const healthResponse = await fetch(`${API_BASE_URL}/api/health`);
                console.log('Health check response:', healthResponse.status);

                if (!healthResponse.ok) {
                    throw new Error(`Health check failed: ${healthResponse.status}`);
                }
            } catch (healthError) {
                console.error('API connection test failed:', healthError);
                setError(`Cannot connect to server at ${API_BASE_URL}. Please check if the backend is running.`);
                setIsLoading(false);
                return;
            }

            await Promise.all([
                fetchData('/api/menu/items', setMenuItems, 'Failed to load menu items'),
                fetchData('/api/wastage/reasons', setWasteReasons, 'Failed to load waste reasons'),
                fetchData('/api/users/staff', setStaffMembers, 'Failed to load staff members')
            ]);

            setIsLoading(false);
        };

        loadData();
    }, [fetchData]);

    // Set categories when menu items are loaded
    useEffect(() => {
        if (menuItems.length > 0) {
            const uniqueCategories = ['All', ...new Set(menuItems.map(item => item.category).filter(Boolean)), 'Raw Items'];
            setCategories(uniqueCategories);
        }
    }, [menuItems]);

    const fetchRawItems = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/wastage/raw-items`);
            const result = await response.json();
            
            if (result.success && result.data) {
                console.log('Raw items API response:', result.data.slice(0, 2));
                
                const processedRawItems = result.data.map(item => {
                    console.log(`Processing item ${item.name}:`, {
                        unit_price: item.unit_price,
                        quantity: item.quantity,
                        unit: item.unit,
                        stock_level: item.stock_level
                    });
                    
                    return {
                        id: `raw_${item.item_id}`,
                        name: item.name,
                        category: 'Raw Items',
                        price: parseFloat(item.unit_price) || 0,
                        quantity: parseFloat(item.quantity) || 0,
                        unit: item.unit || 'units',
                        stockLevel: item.stock_level || 'adequate',
                        daysToExpiry: parseInt(item.days_to_expiry) || 999,
                        nearestExpiry: item.nearest_expiry,
                        reorderPoint: item.reorder_point || 0,
                        safetyStock: item.safety_stock || 0,
                        batchNumber: item.batch_number || 'N/A'
                    };
                });
                
                console.log('Processed raw items:', processedRawItems.slice(0, 2));
                setRawItems(processedRawItems);
            }
        } catch (error) {
            console.error('Error fetching raw items:', error);
        }
    }, []);

    useEffect(() => {
        fetchRawItems();
    }, [fetchRawItems]);

    // Set default waste reason when reasons are loaded
    useEffect(() => {
        if (wasteReasons.length > 0 && !wasteReason) {
            // Find "Excess Preparation" or use the first one
            const defaultReason = wasteReasons.find(r => r.title && r.title.includes('Excess')) || wasteReasons[0];
            setWasteReason(defaultReason);
        }
    }, [wasteReasons, wasteReason]);

    // Draft functionality
    const handleSaveDraft = () => {
        const draftData = {
            wasteReason,
            wastedItems,
            notes,
            recordedBy,
        };

        localStorage.setItem('stockOutDraft', JSON.stringify(draftData));
        // Show success in modal instead of green banner
        setSuccessMessage('Draft saved successfully!');
        setShowSuccessModal(true);
    };

    // Load draft on component mount
    useEffect(() => {
        const savedDraftString = localStorage.getItem('stockOutDraft');
        if (savedDraftString) {
            const userChoice = window.confirm('You have a saved draft. Would you like to load it?');
            if (userChoice) {
                try {
                    const draftData = JSON.parse(savedDraftString);
                    setWastedItems(draftData.wastedItems || {});
                    setNotes(draftData.notes || '');
                    if (draftData.recordedBy) setRecordedBy(draftData.recordedBy);
                    if (draftData.wasteReason) setWasteReason(draftData.wasteReason);
                    localStorage.removeItem('stockOutDraft');
                } catch (e) {
                    console.error('Error loading draft:', e);
                }
            }
        }
    }, []);

    const handleQuantityChange = (itemId, amount) => {
        setWastedItems(prev => {
            const newCount = (prev[itemId] || 0) + amount;
            if (newCount <= 0) {
                const { [itemId]: _, ...rest } = prev;
                return rest;
            }
            return { ...prev, [itemId]: newCount };
        });
    };

    // Calculate totals
    const { totalItems, totalCost } = useMemo(() => {
        return Object.entries(wastedItems).reduce((acc, [id, count]) => {
            // Check both menu items and raw items
            let item = menuItems.find(i => i.id.toString() === id);
            if (!item) {
                item = rawItems.find(i => i.id.toString() === id);
            }
            
            if (item) {
                acc.totalItems += count;
                acc.totalCost += (item.price * count);
            }
            return acc;
        }, { totalItems: 0, totalCost: 0 });
    }, [wastedItems, menuItems, rawItems]);

    // Filter displayed items
    const displayedItems = useMemo(() => {
        let items = [];
        
        if (activeCategory === 'Raw Items') {
            items = rawItems;
        } else if (activeCategory === 'All') {
            items = menuItems; // Only show menu items, exclude raw items
        } else {
            items = menuItems.filter(item => item.category === activeCategory);
        }
        
        if (searchTerm) {
            items = items.filter(item =>
                item.name.toLowerCase().includes(searchTerm.toLowerCase())
            );
        }
        return items;
    }, [menuItems, rawItems, activeCategory, searchTerm]);

    const handleCameraClick = () => {
        fileInputRef.current.click();
    };

    const handleFileSelect = async (event) => {
        const files = Array.from(event.target.files);
        if (files.length > 0) {
            try {
                // Import the image compression utility
                const { autoCompressImage } = await import('../utils/imageCompression');
                
                // Process each file with compression
                const processedPhotos = await Promise.all(files.map(async file => {
                    try {
                        // Compress the image
                        const compressedFile = await autoCompressImage(file);
                        
                        // Log compression results
                        console.log(`Image compression results for ${file.name}:`, {
                            originalSize: (file.size / 1024 / 1024).toFixed(2) + ' MB',
                            compressedSize: (compressedFile.size / 1024 / 1024).toFixed(2) + ' MB',
                            compressionRatio: ((1 - compressedFile.size / file.size) * 100).toFixed(2) + '%'
                        });
                        
                        return {
                            file: compressedFile,
                            url: URL.createObjectURL(compressedFile),
                            originalFile: file
                        };
                    } catch (error) {
                        console.error(`Error compressing image ${file.name}:`, error);
                        // Fallback to original file if compression fails
                        return {
                            file: file,
                            url: URL.createObjectURL(file),
                            compressionFailed: true
                        };
                    }
                }));
                
                setPhotos(prev => [...prev, ...processedPhotos]);
            } catch (error) {
                console.error('Error in image compression module:', error);
                // Fallback to original files if module fails to load
                const newPhotos = files.map(file => ({
                    file: file,
                    url: URL.createObjectURL(file)
                }));
                setPhotos(prev => [...prev, ...newPhotos]);
            }
        }
        event.target.value = null;
    };

    const handleRemovePhoto = (index) => {
        setPhotos(photos.filter((_, i) => i !== index));
    };

    // Handle form submission
    const handleSubmit = async () => {
        if (!wasteReason || !recordedBy || (totalItems === 0 && wasteReason?.title !== "No wastage recorded")) {
            setError('Please select a reason, staff member, and at least one item (unless "No wastage recorded")');
            return;
        }

        setIsSubmitting(true);
        setError(null);

        try {
            // Validate and prepare items data
            const items = Object.entries(wastedItems)
                .filter(([menu_item_id, quantity]) => {
                    const qty = parseFloat(quantity);

                    // Log validation details
                    console.log(`Validating item: id=${menu_item_id}, quantity=${quantity} (parsed: ${qty})`);

                    // For raw items (like "raw_2"), keep the string format
                    // For regular menu items, check if it's a valid number
                    let isValidId = false;
                    if (menu_item_id.toString().startsWith('raw_')) {
                        // Raw item - check if the numeric part is valid
                        const rawId = menu_item_id.toString().replace('raw_', '');
                        isValidId = !isNaN(parseInt(rawId)) && parseInt(rawId) > 0;
                    } else {
                        // Regular menu item - check if it's a valid number
                        const id = parseInt(menu_item_id);
                        isValidId = !isNaN(id) && id > 0;
                    }

                    // Check if ID is valid and quantity is positive
                    const isValid = isValidId && !isNaN(qty) && qty > 0;
                    if (!isValid) {
                        console.warn(`Invalid item filtered out: id=${menu_item_id}, quantity=${qty}, isValidId=${isValidId}`);
                    }
                    return isValid;
                })
                .map(([menu_item_id, quantity]) => ({
                    menu_item_id: menu_item_id, // Keep original format (string for raw items, can be parsed in backend)
                    quantity: parseFloat(quantity)
                }));

            console.log('Filtered valid items:', items);

            // Check if we have any valid items
            if (items.length === 0) {
                throw new Error('No valid items to record. Please add items with positive quantities.');
            }

            const payload = {
                items,
                reason_id: wasteReason.id,
                recorded_by_user_id: recordedBy.id,
                notes: notes || `Waste recorded via mobile app - ${new Date().toLocaleString()}`
            };

            console.log('Current wastedItems state:', wastedItems);
            console.log('Submitting waste record:', payload);
            console.log('API URL:', `${API_BASE_URL}/api/wastage/record`);
            
            // First submit the waste record data
            const response = await fetch(`${API_BASE_URL}/api/wastage/record`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(payload)
            });

            console.log('Response status:', response.status);
            console.log('Response headers:', response.headers);

            let result;
            try {
                result = await response.json();
            } catch (parseError) {
                console.error('Failed to parse response as JSON:', parseError);
                throw new Error(`Server returned invalid JSON. Status: ${response.status}`);
            }

            console.log('Waste record response:', result);

            if (response.ok && result.success) {
                // If we have photos to upload and a successful waste record submission
                if (photos.length > 0 && result.data.stock_out_id) {
                    try {
                        console.log(`Uploading ${photos.length} photos for waste record ID: ${result.data.stock_out_id}`);
                        const photoUploadResult = await uploadWastagePhotos(photos, result.data.stock_out_id);
                        console.log('Photo upload result:', photoUploadResult);
                        
                        // Add photo info to success message if upload was successful
                        const photoMsg = photoUploadResult.success 
                            ? `\nUploaded ${photoUploadResult.data.length} photos.` 
                            : '\nPhoto upload failed.';
                            
                        const successMsg = `Successfully recorded waste for ${result.data.total_items} items. Estimated cost: ₹${result.data.total_estimated_cost}${photoMsg}`;
                        setSuccessMessage(successMsg);
                    } catch (photoError) {
                        console.error('Error uploading photos:', photoError);
                        const successMsg = `Successfully recorded waste for ${result.data.total_items} items. Estimated cost: ₹${result.data.total_estimated_cost}\nNote: Photo upload failed.`;
                        setSuccessMessage(successMsg);
                    }
                } else {
                    const successMsg = `Successfully recorded waste for ${result.data.total_items} items. Estimated cost: ₹${result.data.total_estimated_cost}`;
                    setSuccessMessage(successMsg);
                }
                
                setShowSuccessModal(true);

                // Reset form
                setWastedItems({});
                setNotes('');
                setPhotos([]);
                localStorage.removeItem('stockOutDraft');
                
                setConfirmModalOpen(false);
            } else {
                throw new Error(result.error || result.details || `HTTP ${response.status}: Failed to record waste`);
            }
        } catch (error) {
            console.error('Error submitting waste record:', error);
            if (error.name === 'TypeError' && error.message.includes('fetch')) {
                setError('Network error: Unable to connect to server. Please check if the backend is running.');
            } else {
                setError(`Failed to record waste: ${error.message}`);
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    const isConfirmDisabled = !wasteReason || !recordedBy || (totalItems === 0 && wasteReason?.title !== "No wastage recorded");

    return (
        <div className="stock-out-page">
            <input
                type="file"
                accept="image/*"
                ref={fileInputRef}
                onChange={handleFileSelect}
                style={{ display: 'none' }}
                multiple
            />

            {/* Loading State */}
            {isLoading && (
                <div style={{ textAlign: 'center', padding: '20px' }}>
                    <p>Loading data...</p>
                </div>
            )}

            {/* Error Message */}
            {error && (
                <div style={{
                    backgroundColor: '#f8d7da',
                    color: '#721c24',
                    padding: '12px',
                    borderRadius: '8px',
                    marginBottom: '16px',
                    border: '1px solid #f5c6cb'
                }}>
                    {error}
                </div>
            )}

            {/* Success Message is now shown only in the modal */}

            {!isLoading && (
                <>
                    <div className="waste-subheader">
                        <button className={activeSubTab === 'Usage' ? 'active' : ''} onClick={() => setActiveSubTab('Usage')}>Usage</button>
                        <button className={activeSubTab === 'Waste' ? 'active' : ''} onClick={() => setActiveSubTab('Waste')}>Waste</button>
                    </div>

                    {/* Render Usage component when Usage tab is active */}
                    {activeSubTab === 'Usage' && <Usage />}

                    {/* Render Waste form when Waste tab is active */}
                    {activeSubTab === 'Waste' && (
                        <>
                            <div className="form-group reason-group">
                                <label className="form-label-main">Reason: {wasteReason?.title || 'Select reason'}</label>
                                <button className="change-reason-btn" onClick={() => setReasonModalOpen(true)}>Change</button>
                            </div>

                    {wasteReason?.title !== "No wastage recorded" && (
                        <>
                            <div className="search-bar">
                                <FiSearch />
                                <input
                                    type="text"
                                    placeholder="Search dishes..."
                                    className="search-input"
                                    value={searchTerm}
                                    onChange={e => setSearchTerm(e.target.value)}
                                />
                            </div>
                            <div className="category-pills">
                                {categories.map(cat => <button key={cat} className={activeCategory === cat ? 'active' : ''} onClick={() => setActiveCategory(cat)}>{cat}</button>)}
                            </div>
                            <div className="form-group">
                                <label className="form-label-main">Items ({displayedItems.length})</label>
                                <div className="item-grid">
                                    {displayedItems.map(item => (
                                        <div className="dish-card" key={item.id}>
                                            <button className="delete-dish-btn"><FiX /></button>
                                            {item.category === 'Raw Items' ? (
                                                <div className="raw-item-placeholder">
                                                    <span className="raw-item-icon">📦</span>
                                                    <div className="raw-item-info">
                                                        <small>{item.quantity} {item.unit} available</small>
                                                        <small className={`stock-level ${item.stockLevel}`}>
                                                            {item.stockLevel === 'low' ? '⚠️ Low Stock' : 
                                                             item.stockLevel === 'out-of-stock' ? '❌ Out of Stock' :
                                                             item.stockLevel === 'overstocked' ? '📈 Overstocked' : 
                                                             '✅ Adequate'}
                                                        </small>
                                                        {item.daysToExpiry < 999 && (
                                                            <small className={`expiry-info ${item.daysToExpiry <= 3 ? 'urgent' : item.daysToExpiry <= 7 ? 'warning' : 'normal'}`}>
                                                                {item.daysToExpiry <= 0 ? '🔴 Expired' :
                                                                 item.daysToExpiry === 1 ? '🟡 Expires Tomorrow' :
                                                                 item.daysToExpiry <= 3 ? `🟡 ${item.daysToExpiry} days left` :
                                                                 item.daysToExpiry <= 7 ? `🟢 ${item.daysToExpiry} days left` :
                                                                 '🟢 Fresh'}
                                                            </small>
                                                        )}
                                                    </div>
                                                </div>
                                            ) : (
                                                <ImageWithFallback 
                                                    src={item.img} 
                                                    alt={item.name}
                                                    fallback={item.fallback_img}
                                                    placeholder={item.placeholder_img}
                                                />
                                            )}
                                            <p className="dish-name">{item.name}</p>
                                            <p className="dish-price">
                                                {item.category === 'Raw Items' ? 
                                                    `₹${item.price}/${item.unit}` : 
                                                    `₹${item.price}/item`
                                                }
                                            </p>
                                            <div className="quantity-stepper">
                                                <button onClick={() => handleQuantityChange(item.id, -1)}><FiMinus /></button>
                                                <span>{wastedItems[item.id] || 0}</span>
                                                <button onClick={() => handleQuantityChange(item.id, 1)}><FiPlus /></button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                            <div className="waste-summary">
                                <span>Total Items:</span>
                                <span>{totalItems}</span>
                                <span>Estimated Waste Cost:</span>
                                <span className="total-cost-amount">₹{totalCost.toFixed(2)}</span>
                            </div>
                            <div className="form-group">
                                <label className="form-label-main">Additional Notes (Optional)</label>
                                <textarea placeholder="Add specific context about the waste..." value={notes} onChange={e => setNotes(e.target.value)}></textarea>
                            </div>
                        </>
                    )}

                    <div className="recorder-and-photo-section">
                        <div className="recorder-group">
                            <div className="form-group">
                                <label className="form-label-main">Recorded by: {recordedBy?.name || ' '}</label>
                                <button className="recorder-select-btn" onClick={() => setStaffModalOpen(true)}>
                                    <FiUser /> {recordedBy ? 'Change Staff' : 'Select Staff'}
                                </button>
                            </div>
                        </div>
                        <div className="photo-upload-group">
                            <button className="photo-upload-box" onClick={handleCameraClick}>
                                <FiCamera />
                            </button>
                        </div>
                    </div>
                    {photos.length > 0 && (
                        <div className="photo-previews">
                            {photos.map((photo, index) => (
                                <div key={index} className="preview-image-container">
                                    <img src={photo.url} alt={`Waste preview ${index + 1}`} />
                                    <button onClick={() => handleRemovePhoto(index)} className="remove-photo-btn"><FiX /></button>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* --- UPDATED: Added onClick handler to the Draft button --- */}
                    <div className="form-actions">
                        <button className="draft-btn" onClick={handleSaveDraft}>Save as Draft</button>
                        <button className="submit-btn waste-confirm" disabled={isConfirmDisabled} onClick={() => setConfirmModalOpen(true)}>Confirm Waste</button>
                    </div>
                        </>
                    )}

                    {/* Modals - shown for both Usage and Waste tabs */}
                    {isReasonModalOpen && (
                        <Modal onClose={() => setReasonModalOpen(false)}>
                            <div className="modal-list">
                                <h3>Select Waste Reason</h3>
                                <div>
                                    {wasteReasons
                                        .filter((reason, index, self) => 
                                            index === self.findIndex(r => r.title === reason.title)
                                        )
                                        .map(r => (
                                            <button 
                                                key={r.id} 
                                                className={wasteReason?.id === r.id ? 'active' : ''} 
                                                onClick={() => { 
                                                    setWasteReason(r); 
                                                    setReasonModalOpen(false); 
                                                }}
                                            >
                                                <h4>{r.title}</h4>
                                                <p>{r.category || 'General Waste'}</p>
                                            </button>
                                        ))
                                    }
                                </div>
                                <button className="cancel-btn" onClick={() => setReasonModalOpen(false)}>
                                    Cancel
                                </button>
                            </div>
                        </Modal>
                    )}
                    {isStaffModalOpen && <Modal onClose={() => setStaffModalOpen(false)}><div className="modal-list"><h3>Select Staff Member</h3>{staffMembers.map(s => <button key={s.id} onClick={() => { setRecordedBy(s); setStaffModalOpen(false) }}><h4>{s.name}</h4><p>{s.role}</p></button>)}<button className="cancel-btn" onClick={() => setStaffModalOpen(false)}>Cancel</button></div></Modal>}
                    {isConfirmModalOpen && (
                        <Modal onClose={() => setConfirmModalOpen(false)}>
                            <div className="confirm-modal">
                                <h3>Confirm Waste Record</h3>
                                <div className="confirm-details">
                                    <p><span>Items:</span><span>{totalItems}</span></p>
                                    <p><span>Estimated Waste Cost:</span><span>₹{totalCost.toFixed(2)}</span></p>
                                    <p><span>Reason:</span><span>{wasteReason?.title || 'N/A'}</span></p>
                                    <p><span>Recorded by:</span><span>{recordedBy?.name || 'N/A'}</span></p>
                                </div>
                                <div className="confirm-actions">
                                    <button className="cancel-btn" onClick={() => setConfirmModalOpen(false)}>Cancel</button>
                                    <button 
                                        className="confirm-btn-final" 
                                        onClick={handleSubmit} 
                                        disabled={isSubmitting}
                                    >
                                        {isSubmitting ? 'Processing...' : 'Confirm'}
                                    </button>
                                </div>
                            </div>
                        </Modal>
                    )}
                    
                    {/* Success Modal with green animation tick */}
                    <SuccessModal 
                        show={showSuccessModal} 
                        message={successMessage} 
                        onClose={() => setShowSuccessModal(false)} 
                    />
                </>
            )}
        </div>
    );
};

export default StockOutForm;