import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiArrowLeft, FiStar, FiPhone, FiMail, FiPlus, FiSearch, FiX } from 'react-icons/fi';
import './CreateReorder.css';

// This list contains items that are available to be ADDED to the order
const ALL_AVAILABLE_ITEMS = [
    { id: 101, name: 'Chocolate Powder', currentStock: 55, price: 350 },
    { id: 102, name: 'Paper Cups (12oz)', currentStock: 300, price: 5 },
    { id: 103, name: 'Caramel Drizzle', currentStock: 22, price: 250 },
    { id: 104, name: 'Stir Sticks (Box of 500)', currentStock: 15, price: 100 },
    { id: 105, name: 'Muffins', currentStock: 24, price: 90 },
    { id: 106, name: 'Sourdough Bread', currentStock: 15, price: 180 },
];

// --- Inline Component for Adding Items ---
const InlineAddItem = ({ onAddItem, onClose, allItems, currentOrderItems }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const availableItems = allItems.filter(item =>
        !currentOrderItems.some(orderItem => orderItem.id === item.id)
    ).filter(item =>
        item.name.toLowerCase().includes(searchTerm.toLowerCase())
    );
    return (
        <div className="cr-inline-add-container">
            <div className="cr-inline-add-header">
                <div className="cr-inline-add-search-wrapper">
                    <FiSearch />
                    <input type="text" placeholder="Search items to add..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
                </div>
                <button onClick={onClose} className="cr-inline-add-close-btn"><FiX /></button>
            </div>
            <div className="cr-inline-add-list">
                {availableItems.length > 0 ? availableItems.map(item => (
                    <div key={item.id} className="cr-inline-add-item" onClick={() => onAddItem(item)}>
                        <span>{item.name}</span>
                        <button className="cr-inline-add-plus-btn">+</button>
                    </div>
                )) : <p className="cr-inline-add-no-items">No more items to add.</p>}
            </div>
        </div>
    );
};

// --- Main CreateReorder Component ---
const CreateReorder = () => {
    const navigate = useNavigate();
    
    // This is the initial list of 6 items that will always be displayed on load
    const initialOrderItems = [
        { id: 1, name: 'Premium Coffee Beans', currentStock: 5, price: 1500, orderQuantity: 20 },
        { id: 2, name: 'Organic Tea Leaves', currentStock: 12, price: 800, orderQuantity: 15 },
        { id: 3, name: 'Whole Milk', currentStock: 25, price: 50, orderQuantity: 40 },
        { id: 4, name: 'Almond Milk', currentStock: 18, price: 120, orderQuantity: 25 },
        { id: 5, name: 'Croissants', currentStock: 30, price: 70, orderQuantity: 50 },
        { id: 6, name: 'Sugar Syrup', currentStock: 40, price: 200, orderQuantity: 10 },
    ];
    
    const [orderItems, setOrderItems] = useState(initialOrderItems);
    const [isAddingItem, setIsAddingItem] = useState(false);

    const handleUpdateQuantity = useCallback((itemId, amount) => {
        setOrderItems(currentItems =>
            currentItems.map(item =>
                item.id === itemId ? { ...item, orderQuantity: Math.max(0, item.orderQuantity + amount) } : item
            )
        );
    }, []);

    const handleQuantityInputChange = useCallback((itemId, value) => {
        const newQuantity = value === '' ? 0 : parseInt(value, 10);
        if (!isNaN(newQuantity) && newQuantity >= 0) {
            setOrderItems(currentItems =>
                currentItems.map(item =>
                    item.id === itemId ? { ...item, orderQuantity: newQuantity } : item
                )
            );
        }
    }, []);

    const handleAddItem = useCallback((itemToAdd) => {
        setOrderItems(currentItems => [
            ...currentItems, { ...itemToAdd, orderQuantity: 1 }
        ]);
        setIsAddingItem(false);
    }, []);

    const orderSummary = useMemo(() => {
        const totalUnits = orderItems.reduce((sum, item) => sum + item.orderQuantity, 0);
        const totalAmount = orderItems.reduce((sum, item) => sum + (item.orderQuantity * item.price), 0);
        return {
            itemCount: orderItems.length,
            unitCount: totalUnits,
            totalAmount: totalAmount.toLocaleString('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 2 }),
        };
    }, [orderItems]);

    const handleReviewOrder = () => {
        if (orderItems.length === 0) {
            alert('Please add items to your order before reviewing.');
            return;
        }
        const finalOrderData = {
            preferredVendor: "Global Food Supplies Ltd.",
            orderItems,
            orderSummary,
        };
        console.log('--- FINAL ORDER DATA ---', finalOrderData);
        alert('Order submitted for review! Check the console for the complete data.');
    };

    return (
        <div className="cr-page-container">
            <header className="cr-header">
                <button className="cr-back-btn" onClick={() => navigate(-1)}><FiArrowLeft /></button>
                <h1>Create Reorder</h1>
            </header>

            <div className="cr-section">
                <h2 className="cr-section-title">Critical Low Stock Items</h2>
                <div className="cr-low-stock-card">
                    <div className="cr-low-stock-item cr-critical-bg">
                        <div className="cr-item-name-wrapper">
                            <span className="cr-dot cr-critical-dot"></span>
                            <p>Premium Coffee Beans</p>
                        </div>
                        <span className="cr-item-quantity cr-critical-text">5 units left</span>
                    </div>
                    <div className="cr-low-stock-item cr-warning-bg">
                        <div className="cr-item-name-wrapper">
                            <span className="cr-dot cr-warning-dot"></span>
                            <p>Organic Tea Leaves</p>
                        </div>
                        <span className="cr-item-quantity cr-warning-text">12 units left</span>
                    </div>
                    <div className="cr-low-stock-item cr-warning-bg">
                        <div className="cr-item-name-wrapper">
                            <span className="cr-dot cr-warning-dot"></span>
                            <p>Almond Milk</p>
                        </div>
                        <span className="cr-item-quantity cr-warning-text">18 units left</span>
                    </div>
                </div>
            </div>

            <div className="cr-section">
                <h2 className="cr-section-title">Preferred Vendor</h2>
                <div className="cr-vendor-card">
                    <div className="cr-vendor-info">
                        <h3>Global Food Supplies Ltd.</h3>
                        <div className="cr-vendor-rating">
                            <FiStar /><FiStar /><FiStar /><FiStar /><FiStar className="half" />
                            <span>4.5 (253 orders)</span>
                        </div>
                        <p className="cr-vendor-contact"><FiPhone /> +1 (555) 123-4567</p>
                        <p className="cr-vendor-contact"><FiMail /> orders@globalfood.com</p>
                    </div>
                    <button className="cr-change-btn" onClick={() => navigate('/vendors')}>Change</button>
                </div>
            </div>

            <div className="cr-section">
                <h2 className="cr-section-title">Order Items</h2>
                <div className="cr-order-list-container">
                    {orderItems.map(item => (
                        <div key={item.id} className="cr-order-item-card">
                            <p className="cr-item-name">{item.name}</p>
                            <p className="cr-item-stock">Current stock: {item.currentStock} units</p>
                            <div className="cr-quantity-selector">
                                <button onClick={() => handleUpdateQuantity(item.id, -1)}>-</button>
                                <input type="number" value={item.orderQuantity} onChange={(e) => handleQuantityInputChange(item.id, e.target.value)} />
                                <button onClick={() => handleUpdateQuantity(item.id, 1)}>+</button>
                            </div>
                        </div>
                    ))}
                </div>
                
                {isAddingItem ? (
                    <InlineAddItem 
                        onAddItem={handleAddItem}
                        onClose={() => setIsAddingItem(false)}
                        allItems={ALL_AVAILABLE_ITEMS}
                        currentOrderItems={orderItems}
                    />
                ) : (
                    <button className="cr-add-more-btn" onClick={() => setIsAddingItem(true)}>
                        <FiPlus /> Add More Items
                    </button>
                )}
            </div>
            
            {/* --- DELIVERY DETAILS SECTION HAS BEEN REMOVED --- */}

            <div className="cr-section">
                <h2 className="cr-section-title">Order Summary</h2>
                <div className="cr-summary-card">
                    <div className="cr-summary-item">
                        <span>Total Items</span>
                        <span>{orderSummary.itemCount} items ({orderSummary.unitCount} units)</span>
                    </div>
                    
                    <div className="cr-summary-item">
                        <span>Estimated Delivery</span>
                        <span>3-5 business days</span>
                    </div>
                </div>
            </div>
            
            <div className="cr-actions">
                <button className="cr-draft-btn" onClick={() => alert('Save Draft functionality has been simplified.')}>Save Draft</button>
                <button className="cr-review-btn" onClick={handleReviewOrder}>Review Order</button>
            </div>
        </div>
    );
};

export default CreateReorder;