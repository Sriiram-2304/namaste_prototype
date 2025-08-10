const os = require('os');

/**
 * Get the best available IP address for network access
 * Prioritizes WiFi/Ethernet over virtual adapters
 */
function getBestNetworkIP() {
  const networkInterfaces = os.networkInterfaces();
  
  // Get all IPv4 non-internal interfaces
  const allIPs = Object.entries(networkInterfaces)
    .flatMap(([name, interfaces]) => 
      interfaces
        .filter(iface => iface.family === 'IPv4' && !iface.internal)
        .map(iface => ({ name: name.toLowerCase(), address: iface.address }))
    );

  if (allIPs.length === 0) {
    return null;
  }

  // Prioritize WiFi and Ethernet interfaces, avoid virtual adapters
  const preferredIP = allIPs.find(ip => 
    (ip.name.includes('wi-fi') || 
     ip.name.includes('wifi') || 
     ip.name.includes('wlan') ||
     ip.name.includes('ethernet') ||
     ip.name.includes('eth0')) &&
    !ip.address.startsWith('192.168.56.') && // Avoid VirtualBox
    !ip.address.startsWith('172.') && // Avoid Docker
    !ip.name.includes('virtualbox') &&
    !ip.name.includes('vmware')
  );

  return preferredIP?.address || allIPs[0]?.address;
}

/**
 * Get all available network interfaces for debugging
 */
function getAllNetworkIPs() {
  const networkInterfaces = os.networkInterfaces();
  
  return Object.entries(networkInterfaces)
    .flatMap(([name, interfaces]) => 
      interfaces
        .filter(iface => iface.family === 'IPv4' && !iface.internal)
        .map(iface => ({ name, address: iface.address }))
    );
}

module.exports = {
  getBestNetworkIP,
  getAllNetworkIPs
};