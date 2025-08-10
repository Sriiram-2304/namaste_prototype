#!/usr/bin/env node

const { spawn } = require('child_process');
const { getBestNetworkIP } = require('./utils/networkUtils');
const { updateFrontendEnv } = require('./scripts/update-frontend-ip');

console.log('🚀 Starting Inventory Management System...\n');

// Detect and configure IP addresses
const detectedIP = getBestNetworkIP();
if (detectedIP) {
  console.log(`🌐 Detected network IP: ${detectedIP}`);
  updateFrontendEnv();
} else {
  console.log('⚠️ Could not detect network IP, using localhost');
}

console.log('\n📋 Starting services...');

// Start backend
console.log('🔧 Starting backend server...');
const backend = spawn('npm', ['start'], {
  cwd: './backend',
  stdio: 'inherit',
  shell: true
});

// Wait a bit for backend to start, then start frontend
setTimeout(() => {
  console.log('🎨 Starting frontend server...');
  const frontend = spawn('npm', ['start'], {
    cwd: './frontend',
    stdio: 'inherit',
    shell: true
  });

  // Handle process termination
  process.on('SIGINT', () => {
    console.log('\n🛑 Shutting down servers...');
    backend.kill();
    frontend.kill();
    process.exit(0);
  });

  frontend.on('close', (code) => {
    console.log(`Frontend process exited with code ${code}`);
    backend.kill();
  });

}, 3000);

backend.on('close', (code) => {
  console.log(`Backend process exited with code ${code}`);
});

backend.on('error', (error) => {
  console.error('Failed to start backend:', error);
});