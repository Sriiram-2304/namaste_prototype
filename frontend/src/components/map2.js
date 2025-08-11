import React, { useState, useEffect } from 'react';
import { FaChevronDown } from 'react-icons/fa';
import UnitMappingService from '../services/unitMappingService';

const unitOptions = ['ml', 'gm', 'ltr', 'kg'];
const containerOptions = ['cartons', 'packets', 'boxes'];
const itemOptions = ['Olive Oil', 'Chicken Breast', 'Tomatoes', 'Rice', 'Onions', 'Curry Leaves'];

const SupplierConversions = ({ goTo }) => {
  const [conversions, setConversions] = useState([
    { item: '', containerType: '', quantity: 0, unit: '' },
  ]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [dropdowns, setDropdowns] = useState({});
  const [searchTerms, setSearchTerms] = useState({});

  // Load existing supplier conversions on component mount
  useEffect(() => {
    loadSupplierConversions();
  }, []);

  const loadSupplierConversions = async () => {
    try {
      setLoading(true);
      setError(null);
      const businessId = UnitMappingService.getBusinessId();
      const savedConversions = await UnitMappingService.getSupplierConversions(businessId);
      
      if (savedConversions && savedConversions.length > 0) {
        setConversions(savedConversions);
      } else {
        // Keep default empty conversion if no saved data
        setConversions([{ item: '', containerType: '', quantity: 0, unit: '' }]);
      }
    } catch (error) {
      console.error('Failed to load supplier conversions:', error);
      setError('Failed to load saved conversions. You can still create new ones.');
    } finally {
      setLoading(false);
    }
  };

  const saveSupplierConversions = async () => {
    try {
      setSaving(true);
      setError(null);
      
      // Filter out incomplete conversions
      const validConversions = conversions.filter(conv => 
        conv.item && conv.containerType && conv.quantity > 0 && conv.unit
      );
      
      if (validConversions.length === 0) {
        setError('Please add at least one complete conversion before proceeding.');
        return false;
      }
      
      const businessId = UnitMappingService.getBusinessId();
      await UnitMappingService.saveSupplierConversions(businessId, validConversions);
      console.log('Supplier conversions saved successfully');
      return true;
    } catch (error) {
      console.error('Failed to save supplier conversions:', error);
      setError('Failed to save conversions. Please try again.');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const toggleDropdown = (index, type) => {
    setDropdowns(prev => ({
      ...prev,
      [index]: prev[index] === type ? null : type,
    }));
  };

  const handleChange = (index, field, value) => {
    const newConversions = [...conversions];
    newConversions[index][field] = value;
    setConversions(newConversions);
  };

  const handleSelect = (index, field, value) => {
    handleChange(index, field, value);
    setDropdowns({ ...dropdowns, [index]: null });
  };

  const handleSearchChange = (index, value) => {
    setSearchTerms(prev => ({ ...prev, [index]: value }));
  };

  const filteredOptions = (type, search) => {
    const source = type === 'item' ? itemOptions : type === 'containerType' ? containerOptions : unitOptions;
    return source.filter(opt => opt.toLowerCase().includes((search || '').toLowerCase()));
  };

  const addConversion = () => {
    setConversions([...conversions, { item: '', containerType: '', quantity: 0, unit: '' }]);
  };

  const deleteConversion = (index) => {
    const newConversions = [...conversions];
    newConversions.splice(index, 1);
    setConversions(newConversions);
  };

  const hoverStyle = {
    border: '1px solid #ddd',
    cursor: 'pointer',
    backgroundColor: '#fff',
    color: 'black',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '10px',
    borderRadius: '8px',
    transition: 'border 0.2s ease-in-out',
    marginBottom: '10px',
    width: '100%',
    height: '44px',
    boxSizing: 'border-box',
    boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
  };

  return (
    <div style={{
      fontFamily: 'Arial, sans-serif',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      minHeight: '100vh',
      backgroundColor: '#f7f7f7',
      padding: '10px'
    }}>
      <div style={{ textAlign: 'center', marginTop: '20px' }}>
        <h2 style={{ marginBottom: '5px' }}>Supplier Conversions</h2>
        <p style={{ color: '#777' }}>Step 3 of 3</p>
      </div>

      <div style={{
        width: '90%',
        maxWidth: '500px',
        backgroundColor: 'white',
        padding: '20px',
        borderRadius: '16px',
        boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
        marginTop: '20px'
      }}>
        <div style={{ textAlign: 'center', marginBottom: '20px' }}>
          <h3 style={{ fontSize: '20px', fontWeight: 'bold', margin: '0 0 10px' }}>
            How do you buy from suppliers?
          </h3>
          <p style={{ fontSize: '14px', color: '#6B7280' }}>
            For each item, tell us how a vendor's unit (like a carton) converts to your base unit (like packets).
          </p>
          {error && (
            <div style={{
              backgroundColor: '#ffebee',
              color: '#c62828',
              padding: '10px',
              borderRadius: '8px',
              marginTop: '10px',
              fontSize: '14px'
            }}>
              {error}
            </div>
          )}
        </div>

        {loading ? (
          <div style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            height: '200px',
            color: '#666'
          }}>
            <div>Loading supplier conversions...</div>
          </div>
        ) : (
        <>
        {conversions.map((conversion, index) => (
          <div key={index} style={{ marginBottom: '40px', position: 'relative' }}>
            {/* Item */}
            <label style={{ fontWeight: 'bold', display: 'block', marginBottom: '8px' }}>Item:</label>
            <div
              onClick={() => toggleDropdown(index, 'item')}
              style={{ ...hoverStyle }}
              onMouseEnter={e => e.currentTarget.style.border = '1px solid black'}
              onMouseLeave={e => e.currentTarget.style.border = '1px solid #ddd'}
            >
              <span>{conversion.item || 'Select item'}</span>
              <FaChevronDown />
            </div>

            {dropdowns[index] === 'item' && (
              <div style={{
                position: 'absolute',
                top: '60px',
                left: '0',
                right: '0',
                zIndex: 10,
                backgroundColor: '#fff',
                borderRadius: '12px',
                boxShadow: '0 4px 16px rgba(0,0,0,0.2)',
                padding: '10px',
                maxHeight: '240px',
                overflow: 'hidden'
              }}>
                <input
                  type="text"
                  placeholder="Search item..."
                  value={searchTerms[`${index}-item`] || ''}
                  onChange={(e) => handleSearchChange(`${index}-item`, e.target.value)}
                  style={{
                    width: '100%',
                    padding: '10px',
                    borderRadius: '8px',
                    border: '1px solid #ddd',
                    marginBottom: '8px'
                  }}
                />
                <div style={{ maxHeight: '150px', overflowY: 'auto' }}>
                  {filteredOptions('item', searchTerms[`${index}-item`]).map((option, i) => (
                    <div
                      key={i}
                      onClick={() => handleSelect(index, 'item', option)}
                      style={{
                        padding: '10px',
                        borderRadius: '8px',
                        cursor: 'pointer'
                      }}
                    >
                      {option}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Row: Container, Quantity, Unit */}
            <div style={{ display: 'flex', gap: '10px', marginTop: '10px', marginBottom: '10px' }}>
              {/* Container */}
              <div style={{ flex: 1, position: 'relative' }}>
                <div
                  onClick={() => toggleDropdown(index, 'containerType')}
                  style={{ ...hoverStyle }}
                  onMouseEnter={e => e.currentTarget.style.border = '1px solid black'}
                  onMouseLeave={e => e.currentTarget.style.border = '1px solid #ddd'}
                >
                  <span>{conversion.containerType || 'Select Type'}</span>
                  <FaChevronDown />
                </div>
                {dropdowns[index] === 'containerType' && (
                  <div style={{
                    position: 'absolute',
                    top: '52px',
                    left: '0',
                    right: '0',
                    zIndex: 10,
                    backgroundColor: '#fff',
                    borderRadius: '12px',
                    boxShadow: '0 4px 16px rgba(0,0,0,0.2)',
                    padding: '10px',
                    maxHeight: '240px',
                    overflow: 'hidden'
                  }}>
                    <input
                      type="text"
                      placeholder="Search containerType..."
                      value={searchTerms[`${index}-containerType`] || ''}
                      onChange={(e) => handleSearchChange(`${index}-containerType`, e.target.value)}
                      style={{
                        width: '100%',
                        padding: '10px',
                        borderRadius: '8px',
                        border: '1px solid #ddd',
                        marginBottom: '8px'
                      }}
                    />
                    <div style={{ maxHeight: '150px', overflowY: 'auto' }}>
                      {filteredOptions('containerType', searchTerms[`${index}-containerType`]).map((option, i) => (
                        <div
                          key={i}
                          onClick={() => handleSelect(index, 'containerType', option)}
                          style={{
                            padding: '10px',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            backgroundColor: conversion.containerType === option ? 'whitesmoke' : 'white',
                            color: conversion.containerType === option ? 'black' : '#000'
                          }}
                        >
                          {option}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Quantity */}
              <div style={{
                flex: 1,
                height: '44px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                border: '1px solid #ddd',
                borderRadius: '8px',
                padding: '0 6px',
                boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                boxSizing: 'border-box',
                fontWeight: 'bold',
                fontSize: '16px'
              }}>
                <button
                  onClick={() => handleChange(index, 'quantity', Math.max(0, (conversion.quantity || 0) - 1))}
                  style={{
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: '18px',
                    color: 'black',
                    width: '24px',
                    height: '100%',
                  }}
                >−</button>
                <input
                  type="text"
                  inputMode="numeric"
                  value={conversion.quantity === 0 ? '' : conversion.quantity}
                  onChange={(e) => {
                    const val = parseInt(e.target.value, 10);
                    const bounded = Math.max(0, Math.min(10000, isNaN(val) ? 0 : val));
                    handleChange(index, 'quantity', bounded);
                  }}
                  style={{
                    width: '50px',
                    border: 'none',
                    outline: 'none',
                    fontSize: '16px',
                    textAlign: 'center',
                    background: 'transparent',
                    height: '100%',
                  }}
                />
                <button
                  onClick={() => handleChange(index, 'quantity', Math.min(10000, (conversion.quantity || 0) + 1))}
                  style={{
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: '18px',
                    color: 'black',
                    width: '24px',
                    height: '100%',
                  }}
                >+</button>
              </div>

              {/* Unit */}
              <div style={{ flex: 1, position: 'relative' }}>
                <div
                  onClick={() => toggleDropdown(index, 'unit')}
                  style={{ ...hoverStyle }}
                  onMouseEnter={e => e.currentTarget.style.border = '1px solid black'}
                  onMouseLeave={e => e.currentTarget.style.border = '1px solid #ddd'}
                >
                  <span>{conversion.unit || 'Select unit'}</span>
                  <FaChevronDown />
                </div>
                {dropdowns[index] === 'unit' && (
                  <div style={{
                    position: 'absolute',
                    top: '52px',
                    left: '0',
                    right: '0',
                    zIndex: 10,
                    backgroundColor: '#fff',
                    borderRadius: '12px',
                    boxShadow: '0 4px 16px rgba(0,0,0,0.2)',
                    padding: '10px',
                    maxHeight: '240px',
                    overflow: 'hidden'
                  }}>
                    <input
                      type="text"
                      placeholder="Search unit..."
                      value={searchTerms[`${index}-unit`] || ''}
                      onChange={(e) => handleSearchChange(`${index}-unit`, e.target.value)}
                      style={{
                        width: '100%',
                        padding: '10px',
                        borderRadius: '8px',
                        border: '1px solid #ddd',
                        marginBottom: '8px'
                      }}
                    />
                    <div style={{ maxHeight: '150px', overflowY: 'auto' }}>
                      {filteredOptions('unit', searchTerms[`${index}-unit`]).map((option, i) => (
                        <div
                          key={i}
                          onClick={() => handleSelect(index, 'unit', option)}
                          style={{
                            padding: '10px',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            backgroundColor: conversion.unit === option ? 'whitesmoke' : 'white',
                            color: conversion.unit === option ? 'black' : '#000'
                          }}
                        >
                          {option}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <button
              onClick={() => deleteConversion(index)}
              style={{
                marginTop: '5px',
                background: '#ffdddd',
                border: 'none',
                borderRadius: '8px',
                padding: '10px',
                cursor: 'pointer',
                color: '#d00',
                fontWeight: 'bold',
                width: '100%',
                transition: 'transform 0.2s',
              }}
              onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.03)'}
              onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1.0)'}
            >
              Remove Conversion
            </button>
          </div>
        ))}

        <button
          onClick={addConversion}
          style={{
            width: '100%',
            padding: '12px',
            color: 'black',
            fontWeight: 'bold',
            border: '2px dashed black',
            borderRadius: '12px',
            backgroundColor: 'transparent',
            cursor: 'pointer',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            gap: '8px',
            fontSize: '16px',
            marginTop: '10px',
            transition: 'transform 0.2s',
          }}
          onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.03)'}
          onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1.0)'}
        >
          <span style={{ fontSize: '20px' }}>+</span> Add Conversion
        </button>
        </>
        )}
      </div>

      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        width: '90%',
        maxWidth: '500px',
        padding: '20px 0'
      }}>
        <button
          style={{
            flex: 1,
            margin: '0 10px 0 0',
            padding: '12px',
            backgroundColor: 'white',
            color: 'black',
            fontWeight: 'bold',
            border: '2px solid black',
            borderRadius: '10px',
            cursor: 'pointer',
            transition: 'transform 0.2s',
          }}
          onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.03)'}
          onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1.0)'}
          onClick={() => goTo && goTo('map1')}
        >
          ← Back
        </button>

        <button
          style={{
            flex: 1,
            margin: '0 0 0 10px',
            padding: '12px',
            backgroundColor: saving ? '#666' : 'black',
            color: 'white',
            fontWeight: 'bold',
            border: 'none',
            borderRadius: '10px',
            cursor: saving ? 'not-allowed' : 'pointer',
            transition: 'transform 0.2s',
          }}
          onMouseEnter={(e) => !saving && (e.currentTarget.style.transform = 'scale(1.03)')}
          onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1.0)'}
          onClick={async () => {
            if (saving) return;
            const success = await saveSupplierConversions();
            if (success) {
              goTo && goTo('map3');
            }
          }}
          disabled={saving}
        >
          {saving ? 'Saving...' : 'Finish Setup →'}
        </button>
      </div>
    </div>
  );
};

export default SupplierConversions;