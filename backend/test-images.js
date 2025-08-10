const fs = require('fs');
const path = require('path');

console.log('🔍 Testing image accessibility...\n');

// Check if images exist in uploads directory
const uploadsDir = path.join(__dirname, 'uploads', 'menu-items', 'original');
const imagesDir = path.join(__dirname, 'images');

console.log('📁 Checking uploads directory:', uploadsDir);
if (fs.existsSync(uploadsDir)) {
  const uploadFiles = fs.readdirSync(uploadsDir);
  console.log('✅ Upload files found:', uploadFiles.length);
  uploadFiles.forEach(file => {
    const filePath = path.join(uploadsDir, file);
    const stats = fs.statSync(filePath);
    console.log(`  - ${file} (${Math.round(stats.size / 1024)}KB)`);
  });
} else {
  console.log('❌ Uploads directory not found');
}

console.log('\n📁 Checking images directory:', imagesDir);
if (fs.existsSync(imagesDir)) {
  const imageFiles = fs.readdirSync(imagesDir);
  console.log('✅ Source files found:', imageFiles.length);
  imageFiles.forEach(file => {
    const filePath = path.join(imagesDir, file);
    const stats = fs.statSync(filePath);
    console.log(`  - ${file} (${Math.round(stats.size / 1024)}KB)`);
  });
} else {
  console.log('❌ Images directory not found');
}

// Test if server is running by making a simple HTTP request
const http = require('http');

console.log('\n🌐 Testing server connectivity...');
const testUrl = 'http://localhost:5000/api/health';

const req = http.get(testUrl, (res) => {
  console.log(`✅ Server is running - Status: ${res.statusCode}`);
  
  // Test image URL
  const imageTestUrl = 'http://localhost:5000/uploads/menu-items/original/chicken_tikka.jpg';
  console.log('\n🖼️ Testing image URL:', imageTestUrl);
  
  const imgReq = http.get(imageTestUrl, (imgRes) => {
    console.log(`Image response - Status: ${imgRes.statusCode}`);
    if (imgRes.statusCode === 200) {
      console.log('✅ Image is accessible');
    } else {
      console.log('❌ Image not accessible');
    }
  }).on('error', (err) => {
    console.log('❌ Error accessing image:', err.message);
  });
  
}).on('error', (err) => {
  console.log('❌ Server not running or not accessible:', err.message);
  console.log('💡 Make sure to start the server with: npm start or node server.js');
});