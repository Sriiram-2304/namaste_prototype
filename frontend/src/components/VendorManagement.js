import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiSearch, FiStar, FiTruck, FiCheckCircle, FiCalendar, FiPlus, FiPhone, FiX, FiSave, FiArrowLeft } from 'react-icons/fi';
import './VendorManagement.css';

const initialVendors = [
    { id: 1, name: 'Fresh Fields Produce', description: 'Premium Organic Vegetables & Fruits', category: 'Produce', rating: 4.9, onTime: 99, quality: 97, lastOrder: '2025-06-12', phone: '+1 234 567 8901', email: 'contact@freshfields.com', address: '123 Farm Road, Green Valley, CA 90210', creditBalance: 5000 },
    { id: 2, name: 'Premium Meats Co.', description: 'Quality Fresh & Frozen Meats', category: 'Meat', rating: 4.7, onTime: 98, quality: 96, lastOrder: '2025-06-12', phone: '+1 345 678 9012', email: 'orders@premiummeats.com', address: '456 Butcher Block, Carnivore City, TX 75001', creditBalance: 0 },
    { id: 3, name: 'Dairy Fresh Inc.', description: 'Premium Dairy Products', category: 'Dairy', rating: 4.8, onTime: 97, quality: 98, lastOrder: '2025-06-12', phone: '+1 456 789 0123', email: 'support@dairyfresh.com', address: '789 Milky Way, Cheese Town, WI 53001', creditBalance: 2500 },
    { id: 4, name: 'Beverage Solutions', description: 'Premium Beverages & Refreshments', category: 'Beverages', rating: 4.6, onTime: 95, quality: 94, lastOrder: '2025-06-11', phone: '+1 567 890 1234', email: 'sales@bevsolutions.com', address: '101 Refreshment Rd, Soda Springs, CO 80801', creditBalance: 10000 }
];

// --- MODAL 1: Select Vendor for Credit ---
const VendorSelectModal = ({ vendors, onSelect, onCancel }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const filtered = vendors.filter(v => v.name.toLowerCase().includes(searchTerm.toLowerCase()));

    return (
        <div className="vm-modal-overlay">
            <div className="vm-modal-content">
                <div className="vm-modal-header">
                    <h2>Select Vendor</h2>
                    <button onClick={onCancel} className="vm-modal-close-btn"><FiX /></button>
                </div>
                <div className="vm-search-bar">
                    <FiSearch className="vm-search-icon" />
                    <input type="text" placeholder="Search vendors..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
                </div>
                <div className="vm-modal-list">
                    {filtered.map(vendor => (
                        <div key={vendor.id} className="vm-modal-list-item" onClick={() => onSelect(vendor)}>
                            {vendor.name}
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

// --- MODAL 2: Add Credit Amount ---
const AddCreditModal = ({ vendor, onAdd, onCancel }) => {
    const [amount, setAmount] = useState('');
    const handleAddClick = () => {
        const numericAmount = parseFloat(amount);
        if (!isNaN(numericAmount) && numericAmount > 0) {
            onAdd(vendor.id, numericAmount);
        } else {
            alert('Please enter a valid amount.');
        }
    };

    return (
        <div className="vm-modal-overlay">
            <div className="vm-modal-content">
                <div className="vm-modal-header">
                    <h2>Add Credit for {vendor.name}</h2>
                    <button onClick={onCancel} className="vm-modal-close-btn"><FiX/></button>
                </div>
                <p>Current Balance: ₹{vendor.creditBalance.toLocaleString()}</p>
                <div className="ev-input-group">
                    <label>Amount to Add</label>
                    <input type="number" placeholder="e.g., 5000" value={amount} onChange={(e) => setAmount(e.target.value)} />
                </div>
                <div className="vm-modal-actions">
                    <button className="vm-modal-btn-secondary" onClick={onCancel}>Cancel</button>
                    <button className="vm-modal-btn-primary" onClick={handleAddClick}>Add Credit</button>
                </div>
            </div>
        </div>
    );
};

// --- Star Rating Sub-component ---
const StarRating = ({ rating, onRatingChange }) => {
    const [hover, setHover] = useState(0);
    return (
        <div className="ev-star-rating">
            {[...Array(5)].map((star, index) => {
                const ratingValue = index + 1;
                return (
                    <label key={index}>
                        <input type="radio" name="rating" value={ratingValue} onClick={() => onRatingChange(ratingValue)} />
                        <FiStar className="ev-star" color={ratingValue <= (hover || rating) ? "#ffc107" : "#e4e5e9"} onMouseEnter={() => setHover(ratingValue)} onMouseLeave={() => setHover(0)} />
                    </label>
                );
            })}
             <span className="ev-star-rating-text">{rating.toFixed(1)} stars</span>
        </div>
    );
};

// --- Edit Vendor Page Sub-component ---
const EditVendor = ({ vendor, onSave, onCancel }) => {
    const [formData, setFormData] = useState(vendor);

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };
    const handleRatingChange = (newRating) => {
        setFormData(prev => ({ ...prev, rating: newRating }));
    };

    return (
        <div className="ev-page-container">
            <header className="ev-header">
                <button className="ev-back-btn" onClick={onCancel}><FiX /></button>
                <h1>{vendor.id ? 'Edit Vendor' : 'Add Vendor'}</h1>
                <button className="ev-save-btn" onClick={() => onSave(formData)}><FiSave /> Save</button>
            </header>
            <div className="ev-content">
                <div className="ev-section"><h2 className="ev-section-title">Basic Information</h2><div className="ev-input-group"><label>Vendor Name</label><input type="text" name="name" value={formData.name} onChange={handleInputChange} /></div><div className="ev-input-group"><label>Description</label><textarea name="description" value={formData.description} onChange={handleInputChange}></textarea></div></div>
                <div className="ev-section"><h2 className="ev-section-title">Category</h2><div className="vm-filters">{['Dairy', 'Meat', 'Produce', 'Beverages'].map(cat => (<button key={cat} className={`vm-filter-pill ${formData.category === cat ? 'active' : ''}`} onClick={() => setFormData(prev => ({ ...prev, category: cat}))}>{cat}</button>))}</div></div>
                <div className="ev-section"><h2 className="ev-section-title">Your Rating</h2><p className="ev-rating-prompt">Rate this vendor based on your experience:</p><StarRating rating={formData.rating} onRatingChange={handleRatingChange} /></div>
                <div className="ev-section"><h2 className="ev-section-title">Performance Metrics</h2><div className="ev-input-group"><label>On-Time Delivery (%)</label><input type="number" name="onTime" value={formData.onTime} onChange={handleInputChange} /></div><div className="ev-input-group"><label>Quality Score (%)</label><input type="number" name="quality" value={formData.quality} onChange={handleInputChange} /></div><div className="ev-input-group"><label>Last Delivery Date</label><input type="date" name="lastOrder" value={formData.lastOrder} onChange={handleInputChange} /></div></div>
                <div className="ev-section"><h2 className="ev-section-title">Contact Information</h2><div className="ev-input-group"><label>Phone Number</label><input type="tel" name="phone" value={formData.phone} onChange={handleInputChange} /></div><div className="ev-input-group"><label>Email</label><input type="email" name="email" value={formData.email} onChange={handleInputChange} /></div><div className="ev-input-group"><label>Address</label><textarea name="address" value={formData.address} onChange={handleInputChange}></textarea></div></div>
            </div>
        </div>
    );
};

const VendorManagement = () => {
    const navigate = useNavigate();
    const [vendors, setVendors] = useState(initialVendors);
    const [searchTerm, setSearchTerm] = useState('');
    const [activeFilter, setActiveFilter] = useState('All');
    const [editingVendor, setEditingVendor] = useState(null);
    const [vendorForCredit, setVendorForCredit] = useState(null);
    const [isVendorSelectOpen, setIsVendorSelectOpen] = useState(false);

    const filteredVendors = useMemo(() => {
        return vendors.filter(v => (activeFilter === 'All' || v.category === activeFilter) && v.name.toLowerCase().includes(searchTerm.toLowerCase()));
    }, [vendors, searchTerm, activeFilter]);

    // --- MODIFICATION: Calculate total credit ---
    const totalCredit = useMemo(() => {
        return vendors.reduce((sum, vendor) => sum + vendor.creditBalance, 0);
    }, [vendors]);

    const handleSaveVendor = (vendorToSave) => {
        const vendorExists = vendors.some(v => v.id === vendorToSave.id);
        if (vendorExists) {
            setVendors(prev => prev.map(v => v.id === vendorToSave.id ? vendorToSave : v));
        } else {
            setVendors(prev => [...prev, vendorToSave]);
        }
        setEditingVendor(null);
    };

    const handleAddVendorClick = () => {
        const newVendorTemplate = {
            id: Date.now(),
            name: '',
            description: '',
            category: 'Produce',
            rating: 0,
            onTime: 0,
            quality: 0,
            lastOrder: new Date().toISOString().split('T')[0],
            phone: '',
            email: '',
            address: '',
            creditBalance: 0
        };
        setEditingVendor(newVendorTemplate);
    };

    const handleSelectVendorForCredit = (vendor) => {
        setVendorForCredit(vendor);
        setIsVendorSelectOpen(false);
    };
    
    const handleAddCredit = (vendorId, amount) => {
        setVendors(prev =>
            prev.map(v => v.id === vendorId ? { ...v, creditBalance: v.creditBalance + amount } : v)
        );
        setVendorForCredit(null);
    };
    
    const closeModals = () => {
        setIsVendorSelectOpen(false);
        setVendorForCredit(null);
    };

    if (editingVendor) {
        return <EditVendor vendor={editingVendor} onSave={handleSaveVendor} onCancel={() => setEditingVendor(null)} />;
    }

    return (
        <>
            <div className="vm-page-container">
                <div className="vm-content">
                    <header className="vm-header">
                        <button className="vm-back-btn" onClick={() => navigate(-1)}>
                            <FiArrowLeft />
                        </button>
                        <h1>Vendor Management</h1>
                    </header>
                    <div className="vm-search-bar">
                        <FiSearch className="vm-search-icon" />
                        <input type="text" placeholder="Search vendors..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
                    </div>
                    <div className="vm-filters">
                        {['All', 'Dairy', 'Meat', 'Produce', 'Beverages'].map(filter => (
                            <button key={filter} className={`vm-filter-pill ${activeFilter === filter ? 'active' : ''}`} onClick={() => setActiveFilter(filter)}>{filter}</button>
                        ))}
                    </div>
                    <>
                        <div className="vm-kpi-grid">
                            <div className="vm-kpi-card"><span className="vm-kpi-value">4.8</span><span className="vm-kpi-label">Avg. Rating</span></div>
                            <div className="vm-kpi-card"><span className="vm-kpi-value">98%</span><span className="vm-kpi-label">On-time Delivery</span></div>
                            <div className="vm-kpi-card"><span className="vm-kpi-value">95%</span><span className="vm-kpi-label">Quality Score</span></div>
                            <div className="vm-kpi-card"><span className="vm-kpi-value">{vendors.length}</span><span className="vm-kpi-label">Active Vendors</span></div>
                        </div>
                        <div className="vm-total-spend-card-modified">
                            <div className="vm-total-spend-info">
                                <span className="vm-total-spend-label">Total Spend</span>
                                <div className="vm-total-spend-amount">
                                    ₹ 18,200
                                    <span className="vm-total-spend-period">(This Period)</span>
                                </div>
                            </div>
                            
                            {/* --- MODIFICATION: Added Total Credit Display --- */}
                            <div className="vm-total-credit-info">
                                <span className="vm-total-credit-label">Total Credit Extended</span>
                                <span className="vm-total-credit-amount">
                                    ₹{totalCredit.toLocaleString()}
                                </span>
                            </div>

                            <button className="vm-add-credit-btn" onClick={() => setIsVendorSelectOpen(true)}>
                                <FiPlus /> Add Credit
                            </button>
                        </div>
                    </>
                    <div className="vm-vendor-list">
                        {filteredVendors.length > 0 ? (
                            filteredVendors.map(vendor => (
                                <div key={vendor.id} className="vm-vendor-card" onClick={() => setEditingVendor(vendor)}>
                                    <div className="vm-vendor-header"><div className="vm-vendor-title"><h2>{vendor.name}</h2><p>{vendor.description}</p></div><div className="vm-vendor-rating"><FiStar className="vm-star-icon" /><span>{vendor.rating}</span></div></div>
                                    <div className="vm-vendor-stats"><span className="vm-stat-item"><FiTruck /> {vendor.onTime}% On-time</span><span className="vm-stat-item"><FiCheckCircle /> {vendor.quality}% Quality</span><span className="vm-stat-item"><FiCalendar /> {new Date(vendor.lastOrder).toLocaleDateString('en-GB')}</span></div>
                                    <div className="vm-vendor-actions"><button className="vm-contact-btn" onClick={(e) => e.stopPropagation()}><FiPhone /> Contact</button><button className="vm-details-btn" onClick={(e) => { e.stopPropagation(); setEditingVendor(vendor);}}>View Details</button></div>
                                </div>
                            ))
                        ) : (
                            <p className="vm-no-vendors-message">No vendors found.</p>
                        )}
                    </div>
                    <button className="vm-add-vendor-btn" onClick={handleAddVendorClick}><FiPlus /> Add a Vendor</button>
                </div>
            </div>
            {isVendorSelectOpen && <VendorSelectModal vendors={vendors} onSelect={handleSelectVendorForCredit} onCancel={closeModals} />}
            {vendorForCredit && !isVendorSelectOpen && <AddCreditModal vendor={vendorForCredit} onAdd={handleAddCredit} onCancel={closeModals} />}
        </>
    );
};

export default VendorManagement;