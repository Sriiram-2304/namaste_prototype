const fs = require('fs');
const path = require('path');
const { getBestNetworkIP } = require('../utils/networkUtils');

function updateFrontendEnv() {
  const frontendEnvPath = path.join(__dirname, '../frontend/.env');
  const backendPort = process.env.PORT || 5000;
  
  // Use auto-detected IP for mobile development
  const detectedIP = getBestNetworkIP();
  let newApiUrl;
  
  if (!detectedIP) {
    console.log('⚠️ Could not detect network IP, using localhost');
    newApiUrl = `http://localhost:${backendPort}`;
  } else {
    newApiUrl = `http://${detectedIP}:${backendPort}`;
  }
  
  // For localhost only development, uncomment this line and comment out the above code
  // const newApiUrl = `http://localhost:${backendPort}`;
  
  try {
    // Read current .env file
    let envContent = '';
    if (fs.existsSync(frontendEnvPath)) {
      envContent = fs.readFileSync(frontendEnvPath, 'utf8');
    }

    // Update or add REACT_APP_API_URL
    const apiUrlRegex = /^REACT_APP_API_URL=.*$/m;
    const newLine = `REACT_APP_API_URL=${newApiUrl}`;
    
    if (apiUrlRegex.test(envContent)) {
      // Update existing line
      envContent = envContent.replace(apiUrlRegex, newLine);
    } else {
      // Add new line
      envContent += `\n${newLine}\n`;
    }

    // Write updated content
    fs.writeFileSync(frontendEnvPath, envContent);
    
    console.log(`✅ Frontend .env updated: ${newApiUrl}`);
    if (detectedIP) {
      console.log(`📱 Mobile access will be available at: http://${detectedIP}:3000`);
    } else {
      console.log(`📱 Mobile access will be available at localhost:3000 (local device only)`);
    }
    
  } catch (error) {
    console.error('❌ Failed to update frontend .env:', error.message);
  }
}

// Run if called directly
if (require.main === module) {
  updateFrontendEnv();
}

module.exports = { updateFrontendEnv };