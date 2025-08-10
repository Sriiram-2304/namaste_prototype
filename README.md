# 📱 Inventory Management System

A comprehensive restaurant inventory management system with OCR-powered receipt scanning, real-time tracking, and mobile-first design.

## 🚀 Quick Start

```bash
# Option 1: Windows (Recommended)
start.bat

# Option 2: Cross-platform
npm start

# Option 3: Manual
cd backend && npm start
cd frontend && npm start  # New terminal
```

## 🎯 Core Features

### 📊 **Inventory Management**
- **Real-time Inventory Overview** - Live stock levels with auto-refresh
- **Batch Management** - FIFO system with expiry tracking
- **Stock Alerts** - Low stock, expiry warnings, and overstocked notifications
- **Multi-category Support** - Vegetables, meat, dairy, etc. with custom categories

### 📱 **OCR Receipt Scanning**
- **AI-Powered Extraction** - Google Gemini AI + Python parser
- **Multi-format Support** - JPG, PNG, PDF receipts
- **Auto Stock-In Creation** - Direct conversion from scanned receipts
- **Batch Processing** - Handle multiple receipts simultaneously

### 📈 **Stock Operations**
- **Stock In** - Manual entry and OCR-assisted stock receiving
- **Stock Out** - Waste tracking and usage recording
- **Production Usage** - Track dish production with ingredient deduction
- **Waste Management** - Categorized waste reasons with photo documentation

### 🔄 **Real-time Features**
- **Live Updates** - Auto-refresh inventory data
- **Mobile Responsive** - Optimized for tablets and phones
- **Offline Drafts** - Save work locally when offline
- **Photo Upload** - Compress and attach waste documentation

## 🛠️ Backend API Features

### Core APIs
- **Health Check** (`/api/health`) - System status and database connectivity
- **Menu Management** (`/api/menu/*`) - Items, categories, pricing
- **User Management** (`/api/users/*`) - Staff roles and permissions
- **Inventory Tracking** (`/api/inventory/*`) - Real-time stock levels

### Advanced APIs
- **OCR Processing** (`/api/ocr/*`) - Receipt scanning and item extraction
- **Stock Operations** (`/api/stock-in/*`, `/api/wastage/*`) - Inventory transactions
- **Usage Tracking** (`/api/usage/*`) - Production and consumption records
- **Photo Management** (`/api/wastage/photos`) - Image upload and compression

### Database Features
- **PostgreSQL Backend** - Robust relational database
- **FIFO Inventory** - First-in-first-out batch management
- **Audit Trails** - Complete transaction history
- **Data Validation** - Input sanitization and error handling

## 🖥️ Frontend Features

### Main Modules
- **Inventory Overview** - Dashboard with filtering and search
- **Bill Scanner** - OCR interface with preview and processing
- **Stock In Form** - Manual and assisted stock entry
- **Stock Out Form** - Waste and usage tracking with photos
- **OCR Test** - API testing and validation tools

### UI/UX Features
- **Mobile-First Design** - Touch-optimized interface
- **Real-time Updates** - Live data refresh without page reload
- **Image Compression** - Automatic photo optimization
- **Draft Management** - Auto-save and restore functionality
- **Responsive Layout** - Works on all screen sizes

## 🌐 Network & Deployment

### Auto IP Detection
- **Smart Network Discovery** - Automatically finds your IP address
- **Mobile Access URLs** - Shows correct mobile connection details
- **Virtual Adapter Filtering** - Ignores VirtualBox/VMware interfaces
- **Cross-platform Support** - Windows, Mac, Linux compatible

### Configuration
- **Environment Variables** - Easy API URL configuration
- **Database Flexibility** - Local PostgreSQL or cloud databases
- **CORS Handling** - Proper cross-origin resource sharing
- **Error Recovery** - Graceful fallbacks and error handling

## 📋 Available Scripts

```bash
npm start              # Start both servers with auto IP detection
npm run backend        # Backend only
npm run frontend       # Frontend only
npm run get-ip         # Show network interfaces
npm run setup          # Database setup
```

## 🔧 System Requirements

- **Node.js** 16+ 
- **PostgreSQL** 12+
- **Python** 3.8+ (for OCR)
- **Google API Key** (for OCR)

## 📁 Project Structure

```
├── backend/           # Node.js API server
│   ├── routes/        # API endpoints
│   ├── models/        # Database models
│   ├── services/      # Business logic
│   └── utils/         # Helper functions
├── frontend/          # React web application
│   ├── components/    # UI components
│   ├── services/      # API clients
│   └── utils/         # Frontend utilities
├── uploads/           # File storage
└── scripts/           # Setup and utility scripts
```

## 🚀 Getting Started

1. **Clone and Install**
   ```bash
   git clone <repository>
   npm install
   cd backend && npm install
   cd ../frontend && npm install
   ```

2. **Setup Database**
   ```bash
   npm run setup
   ```

3. **Configure Environment**
   ```bash
   # backend/.env
   DATABASE_URL=your_postgres_url
   GOOGLE_API_KEY=your_google_api_key
   ```

4. **Start Application**
   ```bash
   npm start
   ```

5. **Access Application**
   - Desktop: `http://localhost:3000`
   - Mobile: Check console for IP address

## 📱 Mobile Access

The system automatically detects your network IP and provides mobile access URLs. Check the backend console for:
```
📱 Mobile access: http://192.168.1.100:3000
🌐 API endpoint: http://192.168.1.100:5000
```