import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { FiPlus, FiCalendar, FiSearch, FiUser, FiX } from 'react-icons/fi';
import './Usage.css';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

// --- Data for the shift dropdown ---
const shiftOptions = [
    { name: 'Morning Shift', time: '6:00 AM - 12:00 PM', startHour: 6, endHour: 12 },
    { name: 'Afternoon Shift', time: '12:00 PM - 6:00 PM', startHour: 12, endHour: 18 },
    { name: 'Night Shift', time: '6:00 PM - 12:00 AM', startHour: 18, endHour: 24 },
];

// Helper function to determine current shift based on time
const getCurrentShift = () => {
    const now = new Date();
    const currentHour = now.getHours();

    // Find the appropriate shift based on current time
    for (const shift of shiftOptions) {
        if (currentHour >= shift.startHour && currentHour < shift.endHour) {
            return shift;
        }
    }

    // If it's between 12 AM - 6 AM, consider it as Night Shift (previous day)
    if (currentHour >= 0 && currentHour < 6) {
        return shiftOptions[2]; // Night Shift
    }

    // Default to Morning Shift if no match
    return shiftOptions[0];
};

// Reusable Modal Component (from StockOutForm)
const Modal = ({ children, onClose }) => (
    <div className="modal-overlay" onClick={onClose}>
        <div className="modal-content" onClick={e => e.stopPropagation()}>
            {children}
        </div>
    </div>
);

// Success Modal with animation (from StockOutForm)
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

// Image component with multiple fallback handling (from StockOutForm)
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

// --- Helper Component 1: The pop-up modal for adding items ---
const AddItemModal = ({ onClose, onAddItem, allItems, categories, activeCategory, setActiveCategory }) => {
    const [searchTerm, setSearchTerm] = useState('');

    // Filter items based on search and category
    const filteredItems = useMemo(() => {
        let items = allItems;

        // Filter by category
        if (activeCategory !== 'All') {
            items = items.filter(item => item.category === activeCategory);
        }

        // Filter by search term
        if (searchTerm) {
            items = items.filter(item =>
                item.name.toLowerCase().includes(searchTerm.toLowerCase())
            );
        }

        return items;
    }, [allItems, activeCategory, searchTerm]);

    return (
        <Modal onClose={onClose}>
            <div className="usage-modal-content">
                <div className="modal-header">
                    <h2>Select Dish to Produce</h2>
                    <button className="close-btn" onClick={onClose}>×</button>
                </div>
                <div className="modal-body">
                    <div className="search-bar">
                        <FiSearch />
                        <input
                            type="text"
                            placeholder="Search dishes..."
                            className="search-input"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>

                    {/* Category Pills */}
                    <div className="category-pills">
                        {categories.map(cat => (
                            <button
                                key={cat}
                                className={activeCategory === cat ? 'active' : ''}
                                onClick={() => setActiveCategory(cat)}
                            >
                                {cat}
                            </button>
                        ))}
                    </div>

                    <div className="dishes-grid">
                        {filteredItems.map(item => (
                            <div key={item.id} className="dish-card" onClick={() => onAddItem(item)}>
                                <ImageWithFallback
                                    src={item.img}
                                    alt={item.name}
                                    fallback={item.fallback_img}
                                    placeholder={item.placeholder_img}
                                />
                                <p className="dish-name">{item.name}</p>
                                <p className="dish-price">₹{item.price}</p>
                            </div>
                        ))}
                    </div>

                    {filteredItems.length === 0 && (
                        <div style={{ textAlign: 'center', padding: '20px', color: '#6c757d' }}>
                            No dishes found matching your search.
                        </div>
                    )}
                </div>
            </div>
        </Modal>
    );
};

// --- Helper Component 2: The card for each selected item ---
const UsageItemCard = ({ item, onUpdateQuantity, onRemove }) => {
    const handleQuantityInputChange = (e) => {
        const value = e.target.value;
        onUpdateQuantity(item.id, value === '' ? 0 : parseInt(value, 10));
    };
    const increment = () => onUpdateQuantity(item.id, item.quantity + 1);
    const decrement = () => onUpdateQuantity(item.id, Math.max(0, item.quantity - 1));

    return (
        <div className="usage-item-card">
            <div className="card-top">
                <ImageWithFallback
                    src={item.img}
                    alt={item.name}
                    fallback={item.fallback_img}
                    placeholder={item.placeholder_img}
                    className="item-img"
                />
                <p className="item-name">{item.name}</p>
                <button className="remove-btn" onClick={() => onRemove(item.id)}>
                    <FiX />
                </button>
            </div>
            <div className="card-bottom">
                <div className="quantity-control">
                    <label>Quantity</label>
                    <div className="selector">
                        <button onClick={decrement}>-</button>
                        <input
                            type="number"
                            value={item.quantity}
                            onChange={handleQuantityInputChange}
                            min="0"
                        />
                        <button onClick={increment}>+</button>
                    </div>
                </div>
                <div className="unit-control">
                    <label>Unit</label>
                    <div className="unit-selector">
                        <span style={{ fontWeight: 'bold' }}>{item.unit}</span>
                    </div>
                </div>
            </div>
        </div>
    );
};


// --- Main Usage Component ---
const Usage = () => {
    // UI State
    const [selectedItems, setSelectedItems] = useState([]);
    const [notes, setNotes] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedShift, setSelectedShift] = useState(getCurrentShift()); // Auto-select current shift
    const [isShiftDropdownOpen, setShiftDropdownOpen] = useState(false);
    const [activeCategory, setActiveCategory] = useState('All');
    const [recordedBy, setRecordedBy] = useState(null);
    const [isStaffModalOpen, setStaffModalOpen] = useState(false);

    // API Data State
    const [menuItems, setMenuItems] = useState([]);
    const [staffMembers, setStaffMembers] = useState([]);
    const [categories, setCategories] = useState(['All']);

    // Loading and Error State
    const [isLoading, setIsLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState(null);
    const [showSuccessModal, setShowSuccessModal] = useState(false);
    const [successMessage, setSuccessMessage] = useState('');

    const today = new Date();
    const dateOptions = { weekday: 'short', year: 'numeric', month: 'short', day: '2-digit' };
    const formattedDate = today.toLocaleDateString('en-IN', dateOptions);

    // API fetch helper function (reused from StockOutForm)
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
                let data = json.data || [];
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
        console.log('🚀 Usage component mounted, starting data load...');
        console.log('🔗 API_BASE_URL:', API_BASE_URL);

        const loadData = async () => {
            setIsLoading(true);
            setError(null);

            // Simplified health check
            try {
                console.log('🔍 Testing API connection to:', `${API_BASE_URL}/api/health`);
                const response = await fetch(`${API_BASE_URL}/api/health`, {
                    method: 'GET',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                });

                console.log('📡 Health response status:', response.status);
                console.log('📡 Health response ok:', response.ok);

                if (!response.ok) {
                    throw new Error(`Health check failed: ${response.status} ${response.statusText}`);
                }

                const healthData = await response.json();
                console.log('✅ Health check data:', healthData);

            } catch (healthError) {
                console.error('❌ API connection test failed:', healthError);
                setError(`Cannot connect to server at ${API_BASE_URL}. Error: ${healthError.message}`);
                setIsLoading(false);
                return;
            }

            // Load menu items
            try {
                console.log('📡 Fetching menu items...');
                await fetchData('/api/menu/items', setMenuItems, 'Failed to load menu items');
                console.log('✅ Menu items loaded');
            } catch (error) {
                console.error('❌ Menu items failed:', error);
            }

            // Load staff members
            try {
                console.log('📡 Fetching staff members...');
                await fetchData('/api/users/staff', setStaffMembers, 'Failed to load staff members');
                console.log('✅ Staff members loaded');
            } catch (error) {
                console.error('❌ Staff members failed:', error);
            }

            console.log('✅ Data loading completed');
            setIsLoading(false);
        };

        loadData();
    }, [fetchData]);

    // Set categories when menu items are loaded
    useEffect(() => {
        if (menuItems.length > 0) {
            const uniqueCategories = ['All', ...new Set(menuItems.map(item => item.category).filter(Boolean))];
            setCategories(uniqueCategories);
        }
    }, [menuItems]);

    // Helper function to get shift-specific draft key
    const getDraftKey = (shift) => {
        const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD format
        return `usageDraft_${today}_${shift.name.replace(/\s+/g, '_')}`;
    };

    // Load shift-specific draft when shift changes (works for same day and any day)
    useEffect(() => {
        const draftKey = getDraftKey(selectedShift);
        const savedDraftString = localStorage.getItem(draftKey);

        console.log(`🔄 Shift changed to: ${selectedShift.name}`);
        console.log(`🔍 Looking for draft with key: ${draftKey}`);

        if (savedDraftString) {
            try {
                const draftData = JSON.parse(savedDraftString);
                console.log(`📋 Found and loading draft for ${selectedShift.name}:`, {
                    items: draftData.selectedItems?.length || 0,
                    notes: draftData.notes ? 'Yes' : 'No',
                    recordedBy: draftData.recordedBy?.name || 'None',
                    savedAt: draftData.savedAt
                });

                // Auto-load draft data immediately (no confirmation needed)
                setSelectedItems(draftData.selectedItems || []);
                setNotes(draftData.notes || '');
                if (draftData.recordedBy) setRecordedBy(draftData.recordedBy);

                // Show brief success message
                if (draftData.selectedItems?.length > 0) {
                    console.log(`✅ Auto-loaded ${selectedShift.name} draft: ${draftData.selectedItems.length} items, saved at ${new Date(draftData.savedAt).toLocaleTimeString()}`);
                }
            } catch (e) {
                console.error('Error loading shift-specific draft:', e);
                // Clear form if draft is corrupted
                setSelectedItems([]);
                setNotes('');
            }
        } else {
            // Clear form when switching to a shift with no draft
            console.log(`📝 No draft found for ${selectedShift.name}, clearing form`);
            setSelectedItems([]);
            setNotes('');
            // Don't clear recordedBy as it should persist across shifts
        }
    }, [selectedShift]);

    const totalEstimatedCost = useMemo(() => {
        return selectedItems.reduce((total, item) => total + (item.price * item.quantity), 0);
    }, [selectedItems]);

    const handleUpdateQuantity = useCallback((itemId, newQuantity) => {
        setSelectedItems(currentItems =>
            currentItems.map(item =>
                item.id === itemId ? { ...item, quantity: Math.max(0, newQuantity) } : item
            )
        );
    }, []);

    const handleRemoveItem = useCallback((itemId) => {
        setSelectedItems(currentItems => currentItems.filter(item => item.id !== itemId));
    }, []);

    const handleAddItem = useCallback((itemToAdd) => {
        if (selectedItems.find(item => item.id === itemToAdd.id)) return;
        setSelectedItems(currentItems => [...currentItems, {
            ...itemToAdd,
            quantity: 1,
            unit: 'Servings'
        }]);
        setIsModalOpen(false);
    }, [selectedItems]);

    const handleShiftSelect = (shift) => {
        console.log(`🔄 User clicked ${shift.name} shift`);

        // Auto-save current work before switching shifts (if any)
        if (selectedItems.length > 0 || notes.trim()) {
            const currentDraftData = {
                selectedItems,
                notes,
                recordedBy,
                selectedShift,
                savedAt: new Date().toISOString()
            };

            const currentDraftKey = getDraftKey(selectedShift);
            localStorage.setItem(currentDraftKey, JSON.stringify(currentDraftData));
            console.log(`💾 Auto-saved current work for ${selectedShift.name}: ${selectedItems.length} items`);
        }

        // Switch to new shift (useEffect will immediately load the new shift's draft)
        setSelectedShift(shift);
        setShiftDropdownOpen(false);

        // Check if the new shift has a draft
        const newDraftKey = getDraftKey(shift);
        const hasDraft = localStorage.getItem(newDraftKey);

        if (hasDraft) {
            console.log(`📋 ${shift.name} has existing draft - will auto-load immediately`);
        } else {
            console.log(`📝 ${shift.name} has no draft - will start fresh`);
        }
    };

    // Draft functionality - shift-specific
    const handleSaveDraft = () => {
        const draftData = {
            selectedItems,
            notes,
            recordedBy,
            selectedShift,
            savedAt: new Date().toISOString()
        };

        const draftKey = getDraftKey(selectedShift);
        localStorage.setItem(draftKey, JSON.stringify(draftData));

        console.log(`💾 Saved draft for ${selectedShift.name}:`, draftData);
        setSuccessMessage(`Draft saved for ${selectedShift.name}!`);
        setShowSuccessModal(true);
    };

    const handleSubmit = async () => {
        if (selectedItems.length === 0) {
            setError('Please add at least one item before submitting.');
            return;
        }

        if (!recordedBy) {
            setError('Please select a staff member who recorded this usage.');
            return;
        }

        setIsSubmitting(true);
        setError(null);

        try {
            // Prepare usage data for backend
            const usageData = {
                production_date: new Date().toISOString().split('T')[0], // YYYY-MM-DD format
                shift: selectedShift.name,
                shift_time: selectedShift.time,
                items: selectedItems.map(item => ({
                    menu_item_id: item.id,
                    quantity: item.quantity,
                    unit: item.unit || 'Servings'
                })),
                total_estimated_cost: totalEstimatedCost,
                notes: notes || `Usage recorded via mobile app - ${new Date().toLocaleString()}`,
                recorded_by_user_id: recordedBy.id
            };

            console.log('Submitting usage record:', usageData);

            const response = await fetch(`${API_BASE_URL}/api/usage/record`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(usageData)
            });

            let result;
            try {
                result = await response.json();
            } catch (parseError) {
                console.error('Failed to parse response as JSON:', parseError);
                throw new Error(`Server returned invalid JSON. Status: ${response.status}`);
            }

            console.log('Usage record response:', result);

            if (response.ok && result.success) {
                const successMsg = `Successfully recorded usage for ${selectedItems.length} items (${selectedShift.name}). Total estimated cost: ₹${totalEstimatedCost.toFixed(2)}`;
                setSuccessMessage(successMsg);
                setShowSuccessModal(true);

                // Clear current shift's draft after successful submission
                const draftKey = getDraftKey(selectedShift);
                localStorage.removeItem(draftKey);
                console.log(`🗑️ Cleared draft for ${selectedShift.name} after successful submission`);

                // Reset form
                setSelectedItems([]);
                setNotes('');
            } else {
                throw new Error(result.error || result.details || `HTTP ${response.status}: Failed to record usage`);
            }
        } catch (error) {
            console.error('Error submitting usage record:', error);
            if (error.name === 'TypeError' && error.message.includes('fetch')) {
                setError('Network error: Unable to connect to server. Please check if the backend is running.');
            } else {
                setError(`Failed to record usage: ${error.message}`);
            }
        } finally {
            setIsSubmitting(false);
        }
    };



    return (
        <div className="usage-page-container">


            {/* Loading State */}
            {isLoading && (
                <div style={{ textAlign: 'center', padding: '20px' }}>
                    <p>Loading menu items and staff data...</p>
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
                    <strong>Error:</strong> {error}
                </div>
            )}

            {!isLoading && (
                <>
                    {/* Add Item Modal */}
                    {isModalOpen && (
                        <AddItemModal
                            onClose={() => setIsModalOpen(false)}
                            onAddItem={handleAddItem}
                            allItems={menuItems}
                            categories={categories}
                            activeCategory={activeCategory}
                            setActiveCategory={setActiveCategory}
                        />
                    )}

                    {/* Staff Selection Modal */}
                    {isStaffModalOpen && (
                        <Modal onClose={() => setStaffModalOpen(false)}>
                            <div className="modal-list">
                                <h3>Select Staff Member</h3>
                                <div>
                                    {staffMembers.map(s => (
                                        <button
                                            key={s.id}
                                            onClick={() => {
                                                setRecordedBy(s);
                                                setStaffModalOpen(false);
                                            }}
                                        >
                                            <h4>{s.name}</h4>
                                            <p>{s.role}</p>
                                        </button>
                                    ))}
                                </div>
                                <button className="cancel-btn" onClick={() => setStaffModalOpen(false)}>
                                    Cancel
                                </button>
                            </div>
                        </Modal>
                    )}

                    <div className="usage-form">
                        <div className="form-group">
                            <div className="date-input">
                                <FiCalendar className="input-icon" />
                                <div className="input-text-wrapper">
                                    <label>Production Date</label>
                                    <span>{formattedDate}</span>
                                </div>
                            </div>
                        </div>

                        <div className="form-group relative">
                            <div className="shift-select" onClick={() => setShiftDropdownOpen(!isShiftDropdownOpen)}>
                                <div className="input-text-wrapper">
                                    <span className="shift-details">
                                        {selectedShift.name}
                                        <span className="shift-time">{selectedShift.time}</span>
                                        {/* Show draft indicator */}
                                        {localStorage.getItem(getDraftKey(selectedShift)) && (
                                            <span style={{
                                                marginLeft: '8px',
                                                fontSize: '12px',
                                                color: '#28a745',
                                                fontWeight: 'bold'
                                            }}>
                                                📋 Draft
                                            </span>
                                        )}
                                        {/* Show current shift indicator */}
                                        {selectedShift.name === getCurrentShift().name && (
                                            <span style={{
                                                marginLeft: '8px',
                                                fontSize: '12px',
                                                color: '#007bff',
                                                fontWeight: 'bold'
                                            }}>
                                                🕐 Current
                                            </span>
                                        )}
                                    </span>
                                </div>
                                <span className="dropdown-icon">▼</span>
                            </div>
                            {isShiftDropdownOpen && (
                                <div className="shift-dropdown-options">
                                    {shiftOptions.map((option) => {
                                        const optionDraftKey = getDraftKey(option);
                                        const hasDraft = localStorage.getItem(optionDraftKey);
                                        const draftData = hasDraft ? JSON.parse(hasDraft) : null;
                                        const isCurrentShift = option.name === getCurrentShift().name;

                                        return (
                                            <div key={option.name} className="shift-option" onClick={() => handleShiftSelect(option)}>
                                                <span className="shift-name">
                                                    {option.name}
                                                    {hasDraft && (
                                                        <span style={{
                                                            marginLeft: '8px',
                                                            fontSize: '11px',
                                                            color: '#28a745',
                                                            fontWeight: 'bold'
                                                        }}>
                                                            📋 {draftData?.selectedItems?.length || 0} items
                                                        </span>
                                                    )}
                                                    {isCurrentShift && (
                                                        <span style={{
                                                            marginLeft: '8px',
                                                            fontSize: '11px',
                                                            color: '#007bff',
                                                            fontWeight: 'bold'
                                                        }}>
                                                            🕐 Current
                                                        </span>
                                                    )}
                                                </span>
                                                <span className="shift-time">{option.time}</span>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        {/* Staff Selection */}
                        <div className="form-group reason-group">
                            <label className="form-label-main">
                                Recorded by: {recordedBy?.name || 'Select staff member'}
                            </label>
                            <button
                                className="change-reason-btn"
                                onClick={() => setStaffModalOpen(true)}
                            >
                                <FiUser style={{ marginRight: '4px' }} />
                                Change
                            </button>
                        </div>
                    </div>

                    <div className="items-section">
                        <h3>Items ({selectedItems.length})</h3>
                        {selectedItems.length === 0 ? (
                            <button className="add-more-items-btn" onClick={() => setIsModalOpen(true)}>
                                <FiPlus /> Add Items to Produce
                            </button>
                        ) : (
                            <>
                                <div className="total-cost-summary">
                                    <p>💰 Estimated Production Cost: ₹{totalEstimatedCost.toFixed(2)}</p>
                                </div>
                                <div className="items-list">
                                    {selectedItems.map(item => (
                                        <UsageItemCard
                                            key={item.id}
                                            item={item}
                                            onUpdateQuantity={handleUpdateQuantity}
                                            onRemove={handleRemoveItem}
                                        />
                                    ))}
                                </div>
                                <button className="add-more-items-btn" onClick={() => setIsModalOpen(true)}>
                                    <FiPlus /> Add More Items
                                </button>
                            </>
                        )}
                    </div>

                    <div className="notes-section">
                        <h3>Production Notes</h3>
                        <textarea
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            placeholder="Add production notes, special instructions, or observations..."
                        />
                    </div>

                    <div className="form-actions">
                        <button
                            className="draft-btn"
                            onClick={handleSaveDraft}
                            disabled={selectedItems.length === 0}
                        >
                            Save as Draft
                        </button>
                        <button
                            className="submit-btn"
                            onClick={handleSubmit}
                            disabled={isSubmitting || selectedItems.length === 0 || !recordedBy}
                        >
                            {isSubmitting ? 'Recording...' : 'Record Usage'}
                        </button>
                    </div>

                    {/* Success Modal */}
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

export default Usage;