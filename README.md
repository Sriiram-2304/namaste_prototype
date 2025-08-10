# 📱 Inventory Management System with Auto IP Detection

An OCR-powered inventory management system that automatically detects your network IP for seamless mobile access.

## 🚀 Quick Start

### Option 1: Windows Batch File (Recommended)
```bash
# Double-click start.bat or run:
start.bat
```

### Option 2: Node.js Script
```bash
npm start
```

### Option 3: Manual Start
```bash
# Start backend
cd backend
npm start

# Start frontend (in new terminal)
cd frontend  
npm start
```

## 🌐 Auto IP Detection Features

- **Automatic IP Detection**: Detects your WiFi/Ethernet IP at startup
- **Frontend Auto-Config**: Updates `frontend/.env` automatically
- **Mobile Ready**: Shows correct mobile access URL
- **Virtual Adapter Filtering**: Avoids VirtualBox/VMware IPs

## 📱 Mobile Access

1. **Start the servers** using any method above
2. **Check the backend console** for the mobile URL:
   ```
   📱 Mobile access: http://192.168.1.100:5000
   🌐 Frontend should use: REACT_APP_API_URL=http://192.168.1.100:5000
   ```
3. **Open on mobile**: `http://192.168.1.100:3000`

## 🔧 Manual IP Configuration

If auto-detection fails:

```bash
# Find your IP
node get-ip.js

# Update frontend manually
# Edit frontend/.env:
REACT_APP_API_URL=http://YOUR_IP:5000
```

## 🛠️ Troubleshooting

### Backend Not Reachable from Mobile
1. Check if both devices are on same WiFi network
2. Run `node get-ip.js` to verify IP address
3. Update `frontend/.env` with correct IP
4. Restart both servers

### Wrong IP Detected
1. Check available IPs: `node get-ip.js`
2. Manually update `frontend/.env`
3. Restart frontend server

### Virtual Adapter Issues
The system automatically filters out:
- VirtualBox IPs (192.168.56.x)
- VMware IPs
- Docker IPs (172.x.x.x)

## 📋 Available Scripts

- `npm start` - Start both servers with auto IP detection
- `npm run backend` - Start backend only
- `npm run frontend` - Start frontend only
- `npm run get-ip` - Show available IP addresses
- `npm run update-ip` - Update frontend IP configuration
- `npm run setup` - Setup database

## 🔍 Network Debugging

```bash
# Show all network interfaces
node get-ip.js

# Check API connection
cd frontend
npm run check-api
```

## 📁 Project Structure

```
├── backend/           # Node.js API server
├── frontend/          # React web app
├── utils/            # Shared utilities
├── scripts/          # Configuration scripts
├── start.bat         # Windows startup script
├── start-dev.js      # Node.js startup script
└── get-ip.js         # IP detection utility
```

## 🎯 Features

- **OCR Receipt Scanning** with Google Gemini AI
- **Real-time Inventory** tracking
- **Mobile-First Design** with auto IP detection
- **Batch Management** with FIFO system
- **Auto Expiry Tracking** by category
- **Cross-Platform** Windows/Mac/Linux support