import React, { useState, useEffect } from 'react';
import SimpleUnitService from '../services/simpleUnitService';

const unitOptions = ['ml', 'gm'];

const KitchenUnitsStep = ({ goTo }) => {
  const [units, setUnits] = useState({
    tsp: { value: '5', unit: 'ml' },
    tbsp: { value: '15', unit: 'ml' },
    cup: { value: '250', unit: 'ml' },
    bowl: { value: '400', unit: 'ml' },
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  // Load existing kitchen units on component mount
  useEffect(() => {
    loadKitchenUnits();
  }, []);

  const loadKitchenUnits = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Test connection first
      const isConnected = await SimpleUnitService.testConnection();
      if (!isConnected) {
        setError('Backend server not available. Using default values. Please start the backend server.');
        setLoading(false);
        return;
      }
      
      const businessId = SimpleUnitService.getBusinessId();
      const savedUnits = await SimpleUnitService.getKitchenUnits(businessId);
      
      if (savedUnits) {
        setUnits(savedUnits);
        setError(null); // Clear any previous errors
      }
    } catch (error) {
      console.error('Failed to load kitchen units:', error);
      setError('Failed to load saved kitchen units. Using defaults.');
    } finally {
      setLoading(false);
    }
  };

  const saveKitchenUnits = async () => {
    try {
      setSaving(true);
      setError(null);
      
      // Test connection first
      const isConnected = await SimpleUnitService.testConnection();
      if (!isConnected) {
        setError('Backend server not available. Please start the backend server.');
        setSaving(false);
        return;
      }
      
      const businessId = SimpleUnitService.getBusinessId();
      await SimpleUnitService.saveKitchenUnits(businessId, units);
      console.log('Kitchen units saved successfully');
    } catch (error) {
      console.error('Failed to save kitchen units:', error);
      setError('Failed to save kitchen units. Please try again.');
      throw error; // Re-throw to prevent navigation
    } finally {
      setSaving(false);
    }
  };

  const [openDropdown, setOpenDropdown] = useState(null);

  const handleChange = (key, field, value) => {
    setUnits(prev => ({
      ...prev,
      [key]: {
        ...prev[key],
        [field]: value,
      },
    }));
  };

  const getLabel = (key) => {
    switch (key) {
      case 'tsp': return 'Teaspoon (tsp)';
      case 'tbsp': return 'Tablespoon (tbsp)';
      case 'cup': return 'Cup';
      case 'bowl': return 'Bowl';
      default: return key;
    }
  };

  return (
    <div style={{
      fontFamily: 'Arial, sans-serif',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      height: '100vh',
      backgroundColor: '#f7f7f7',
      padding: '10px'
    }}>
      <div style={{ textAlign: 'center', marginTop: '20px' }}>
        <h2 style={{ marginBottom: '5px' }}>Kitchen Units</h2>
        <p style={{ color: '#777' }}>Step 2 of 3</p>
      </div>

      <div style={{
        width: '90%',
        maxWidth: '450px',
        backgroundColor: 'white',
        padding: '20px',
        borderRadius: '16px',
        boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
        marginTop: '20px',
        flex: 1,
        overflowY: 'auto'
      }}>
        <div style={{ marginBottom: '25px' }}>
          <h3 style={{ fontWeight: 'bold', marginBottom: '10px' }}>Tell us how you measure</h3>
          <p style={{ color: '#666' }}>
            Enter the conversions for your kitchen's tools. We'll use these to get your recipes exactly right.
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
            <div>Loading kitchen units...</div>
          </div>
        ) : (

        <>
        {Object.entries(units).map(([key, obj]) => (
          <div key={key} style={{ marginBottom: '20px' }}>
            <label style={{ fontWeight: 'bold', display: 'block', marginBottom: '8px' }}>
              1 {getLabel(key)} =
            </label>

            <div style={{ display: 'flex', gap: '10px' }}>
              {/* Quantity input */}
              <input
                type="number"
                value={obj.value}
                onChange={(e) => handleChange(key, 'value', e.target.value)}
                style={{
                  flex: 1,
                  padding: '10px',
                  borderRadius: '8px',
                  border: '1px solid #ddd',
                  fontSize: '16px',
                  outline: 'none',
                       boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)'
                }}
              />

              {/* Unit selector */}
              <div style={{ position: 'relative', flex: 1 }}>
                <button
                  onClick={() => setOpenDropdown(openDropdown === key ? null : key)}
                  style={{
                    width: '100%',
                    padding: '10px',
                    borderRadius: '8px',
                    border: '1px solid #ddd',
                    backgroundColor: '#fff',
                    fontSize: '16px',
                    textAlign: 'left',
                    cursor: 'pointer',
                    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.08)', // shadow for dropdown button
                  }}
                >
                  {obj.unit} &#9662;
                </button>

                {openDropdown === key && (
                  <div style={{
                    position: 'absolute',
                    top: '45px',
                    left: 0,
                    right: 0,
                    backgroundColor: '#fff',
                    border: '1px solid #ccc',
                    borderRadius: '10px',
                    zIndex: 5,
                    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)', // shadow for dropdown box
                  }}>
                    {unitOptions.map(option => (
                      <div
                        key={option}
                        onClick={() => {
                          handleChange(key, 'unit', option);
                          setOpenDropdown(null);
                        }}
                        style={{
                          padding: '10px',
                          cursor: 'pointer',
                          backgroundColor: option === obj.unit ? '#fff5e6' : '#fff',
                          color: option === obj.unit ? 'orange' : '#333'
                        }}
                      >
                        {option}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
        </>
        )}
      </div>

      {/* Navigation buttons */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        width: '90%',
        maxWidth: '450px',
        padding: '10px 0'
      }}>
        <button
          style={{
            flex: 1,
            marginRight: '10px',
            padding: '12px',
            backgroundColor: 'white',
            color: 'black',
            fontWeight: 'bold',
            border: '2px solid black', // fixed to black
            borderRadius: '10px',
            cursor: 'pointer',
            transition: 'transform 0.2s',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)' // shadow added
          }}
          onClick={() => goTo('map')}
          onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.05)'}
          onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}
        >
          &#8592; Back
        </button>

        <button
          style={{
            flex: 1,
            marginLeft: '10px',
            padding: '12px',
            backgroundColor: saving ? '#666' : 'black',
            color: 'white',
            fontWeight: 'bold',
            border: 'none',
            borderRadius: '10px',
            cursor: saving ? 'not-allowed' : 'pointer',
            transition: 'transform 0.2s',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)' // shadow added
          }}
          onClick={async () => {
            if (saving) return;
            try {
              await saveKitchenUnits();
              goTo('map2');
            } catch (error) {
              // Error is already handled in saveKitchenUnits
            }
          }}
          onMouseEnter={e => !saving && (e.currentTarget.style.transform = 'scale(1.05)')}
          onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}
          disabled={saving}
        >
          {saving ? 'Saving...' : 'Next &#8594;'}
        </button>
      </div>
    </div>
  );
};

export default KitchenUnitsStep;
