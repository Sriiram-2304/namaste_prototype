import React, { useState } from 'react';
import { FaBalanceScale } from 'react-icons/fa';

const MapStep1 = ({ goTo }) => {
  const [isCardHovered, setCardHovered] = useState(false);
  const [isButtonHovered, setButtonHovered] = useState(false);

  const styles = {
    container: {
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      padding: '40px 20px',
      fontFamily: 'Segoe UI, sans-serif',
      backgroundColor: '#f8f8f8',
      minHeight: '100vh',
    },
    heading: {
      fontSize: '24px',
      fontWeight: 'bold',
      marginBottom: '4px',
      color: '#333',
    },
    subheading: {
      fontSize: '16px',
      color: '#666',
      marginBottom: '20px',
    },
    card: {
      backgroundColor: '#fff',
      borderRadius: '20px',
      padding: '30px 20px',
      boxShadow: isCardHovered
        ? '0 8px 20px rgba(0,0,0,0.15)'
        : '0 4px 12px rgba(0,0,0,0.1)',
      width: '100%',
      maxWidth: '380px',
      textAlign: 'center',
      transform: isCardHovered ? 'scale(1.02)' : 'scale(1)',
      transition: 'transform 0.3s ease, box-shadow 0.3s ease',
    },
    icon: {
      fontSize: '48px',
      color: '#f97316',
      marginBottom: '20px',
    },
    title: {
      fontSize: '20px',
      fontWeight: 600,
      marginBottom: '16px',
      color: '#222',
    },
    description: {
      fontSize: '15px',
      color: '#444',
      marginBottom: '24px',
      lineHeight: '1.5',
    },
    button: {
      backgroundColor: isButtonHovered ? 'black' : 'black',
      color: '#fff',
      fontSize: '16px',
      fontWeight: 'bold',
      padding: '12px 24px',
      border: 'none',
      borderRadius: '12px',
      cursor: 'pointer',
      transform: isButtonHovered ? 'scale(1.05)' : 'scale(1)',
      transition: 'background-color 0.3s ease, transform 0.3s ease',
    },
  };

  return (
    <div style={styles.container}>
      <h2 style={styles.heading}>Unit Mapping</h2>
      <p style={styles.subheading}>Step 1 of 3</p>

      <div
        style={styles.card}
        onMouseEnter={() => setCardHovered(true)}
        onMouseLeave={() => setCardHovered(false)}
      >
        <FaBalanceScale style={styles.icon} />
        <h3 style={styles.title}>Master Your Kitchen's Units</h3>
        <p style={styles.description}>
          Every kitchen is unique. Here, we'll teach Invexis how you measure things so your inventory,
          recipes, and costs are always perfectly accurate.
        </p>
        <button
          style={styles.button}
          onClick={() => goTo('map1')}
          onMouseEnter={() => setButtonHovered(true)}
          onMouseLeave={() => setButtonHovered(false)}
        >
          Let's Get Started
        </button>
      </div>
    </div>
  );
};

export default MapStep1;
