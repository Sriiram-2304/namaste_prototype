const os = require('os');

console.log('🔍 Finding your network IP addresses...\n');

const networkInterfaces = os.networkInterfaces();

// Get all IPv4 non-internal interfaces
const allIPs = Object.entries(networkInterfaces)
    .flatMap(([name, interfaces]) =>
        interfaces
            .filter(iface => iface.family === 'IPv4' && !iface.internal)
            .map(iface => ({ name, address: iface.address, ...iface }))
    );

if (allIPs.length === 0) {
    console.log('❌ No network interfaces found');
    process.exit(1);
}

console.log('📡 Available network interfaces:');
allIPs.forEach((ip, index) => {
    const isWiFi = ip.name.toLowerCase().includes('wi-fi') ||
        ip.name.toLowerCase().includes('wifi') ||
        ip.name.toLowerCase().includes('wlan');
    const isEthernet = ip.name.toLowerCase().includes('ethernet') ||
        ip.name.toLowerCase().includes('eth');
    const isVirtual = ip.address.startsWith('192.168.56.') ||
        ip.name.toLowerCase().includes('virtualbox') ||
        ip.name.toLowerCase().includes('vmware');

    let type = '';
    if (isWiFi) type = '📶 WiFi';
    else if (isEthernet) type = '🔌 Ethernet';
    else if (isVirtual) type = '💻 Virtual';
    else type = '🌐 Network';

    console.log(`${index + 1}. ${type} (${ip.name}): ${ip.address}`);
});

// Recommend the best IP
const recommendedIP = allIPs.find(ip =>
    (ip.name.toLowerCase().includes('wi-fi') ||
        ip.name.toLowerCase().includes('wifi') ||
        ip.name.toLowerCase().includes('wlan') ||
        ip.name.toLowerCase().includes('ethernet')) &&
    !ip.address.startsWith('192.168.56.')
)?.address || allIPs[0]?.address;

console.log(`\n✅ Recommended IP for mobile access: ${recommendedIP}`);
console.log(`\n📝 Update your frontend/.env file:`);
console.log(`REACT_APP_API_URL=http://${recommendedIP}:5000`);

console.log(`\n📱 Mobile URL: http://${recommendedIP}:5000`);
console.log(`\n🔧 Steps to connect from mobile:`);
console.log(`1. Make sure your phone and computer are on the same WiFi network`);
console.log(`2. Update frontend/.env with the recommended IP above`);
console.log(`3. Restart your React development server`);
console.log(`4. Open http://${recommendedIP}:3000 on your phone`);