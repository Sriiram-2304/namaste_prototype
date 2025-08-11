import React, { useEffect, useRef, useState } from 'react';
import UnitMappingService from '../services/unitMappingService';

const UnitMappingComplete = ({ goTo }) => {
  const [completing, setCompleting] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [error, setError] = useState(null);
  const canvasRef = useRef(null);

  // Complete the setup when component mounts
  useEffect(() => {
    completeSetup();
  }, []);

  const completeSetup = async () => {
    try {
      setCompleting(true);
      setError(null);
      const businessId = UnitMappingService.getBusinessId();
      const result = await UnitMappingService.completeSetup(businessId);
      console.log('Setup completed:', result);
      setCompleted(true);
    } catch (error) {
      console.error('Failed to complete setup:', error);
      setError('Failed to complete setup. You can still proceed to the dashboard.');
      setCompleted(true); // Allow proceeding even if completion fails
    } finally {
      setCompleting(false);
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    let confetti = [];
    const colors = ['#ffcc00', '#ff6666', '#66ccff', '#99ff99'];
    let animationFrameId;
    let confettiVisible = true;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const confettiCount = 150;

    for (let i = 0; i < confettiCount; i++) {
      confetti.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height - canvas.height,
        r: Math.random() * 6 + 4,
        density: Math.random() * confettiCount,
        color: colors[Math.floor(Math.random() * colors.length)],
        tilt: Math.random() * 10 - 5,
        tiltAngle: Math.random() * Math.PI,
        tiltAngleIncrement: (Math.random() * 0.07) + 0.05
      });
    }

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      confetti.forEach(c => {
        ctx.beginPath();
        ctx.lineWidth = c.r / 2;
        ctx.strokeStyle = c.color;
        ctx.moveTo(c.x + c.tilt + c.r / 4, c.y);
        ctx.lineTo(c.x + c.tilt, c.y + c.tilt + c.r / 4);
        ctx.stroke();
      });
      update();
    };

    const update = () => {
      let anyVisible = false;

      confetti.forEach(c => {
        c.tiltAngle += c.tiltAngleIncrement;
        c.y += (Math.cos(c.density) + 3 + c.r / 2) / 2;
        c.x += Math.sin(c.tiltAngle) * 2;
        c.tilt = Math.sin(c.tiltAngle) * 15;

        // If still on screen, mark as visible
        if (c.y < canvas.height + 50) {
          anyVisible = true;
        }
      });

      // If none are visible, stop animation
      if (!anyVisible && confettiVisible) {
        confettiVisible = false;
        cancelAnimationFrame(animationFrameId);
        canvas.style.display = 'none';
      }
    };

    const animate = () => {
      draw();
      animationFrameId = requestAnimationFrame(animate);
    };

    animate();

    return () => cancelAnimationFrame(animationFrameId);
  }, []);

  return (
    <div style={{
      position: 'relative',
      minHeight: '100vh',
      backgroundColor: '#f9f9f9',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      alignItems: 'center',
      fontFamily: 'Arial, sans-serif',
      padding: '20px',
      textAlign: 'center',
      overflow: 'hidden'
    }}>
      <canvas
        ref={canvasRef}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          pointerEvents: 'none',
          zIndex: 0,
        }}
      />

      <div style={{ zIndex: 1 }}>
        <h2 style={{ fontSize: '24px', fontWeight: 'bold', marginBottom: '8px' }}>
          Unit Mapping
        </h2>
        <p style={{ color: 'green', fontWeight: 'bold', marginBottom: '24px' }}>
          Setup Complete!
        </p>

        <div style={{
          backgroundColor: 'white',
          padding: '30px 20px',
          borderRadius: '20px',
          boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
          maxWidth: '400px',
          width: '100%',
        }}>
          {completing ? (
            <>
              <div style={{ fontSize: '40px', color: '#666', marginBottom: '20px' }}>⏳</div>
              <h3 style={{ fontSize: '20px', fontWeight: 'bold', marginBottom: '10px' }}>
                Completing Setup...
              </h3>
              <p style={{ fontSize: '14px', color: '#555', marginBottom: '20px' }}>
                We're finalizing your unit mappings and preparing your system.
              </p>
            </>
          ) : (
            <>
              <div style={{ fontSize: '40px', color: error ? '#ff9800' : 'green', marginBottom: '20px' }}>
                {error ? '⚠️' : '✅'}
              </div>
              <h3 style={{ fontSize: '20px', fontWeight: 'bold', marginBottom: '10px' }}>
                {error ? 'Setup Complete!' : 'You\'re All Set!'}
              </h3>
              <p style={{ fontSize: '14px', color: '#555', marginBottom: '20px' }}>
                {error ? (
                  <>
                    Your unit mappings have been configured. {error}
                  </>
                ) : (
                  'Your unique unit mappings have been saved. Invexis will now use these to keep your inventory, recipes, and costs perfectly accurate.'
                )}
              </p>

              <button
                style={{
                  width: '100%',
                  padding: '12px',
                  backgroundColor: 'black',
                  color: 'white',
                  fontWeight: 'bold',
                  border: 'none',
                  borderRadius: '10px',
                  fontSize: '16px',
                  cursor: 'pointer',
                  transition: 'background 0.3s, transform 0.2s',
                }}
                onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.03)'}
                onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1.0)'}
                onClick={() => goTo('dashboard')}
              >
                Go to Dashboard
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default UnitMappingComplete;
