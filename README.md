# � INvVEXIS - Inventory Management System

A comprehensive restaurant inventory management system with authentication, OCR-powered receipt scanning, and real-time tracking.

## � Authkentication System

• **User Registration** - Secure signup with email verification
• **Email Verification** - JWT-based email confirmation system
• **User Login** - Credential validation with database verification
• **Session Management** - Secure authentication state handling
• **Password Security** - Bcrypt hashing with strong password requirements
• **Account Activation** - Only verified users can access the system

## 📊 Inventory Management

• **Real-time Inventory Overview** - Live stock levels with auto-refresh
• **Batch Management** - FIFO system with expiry date tracking
• **Stock Level Monitoring** - Current quantities and availability status
• **Category Organization** - Vegetables, meat, dairy, spices, and custom categories
• **Item Details** - Name, quantity, unit, category, and expiry information
• **Search & Filter** - Find items by name, category, or expiry status
• **Expandable Cards** - Detailed view with batch information

## 📱 OCR Receipt Scanning

• **AI-Powered Extraction** - Google Gemini AI integration for text recognition
• **Multi-format Support** - JPG, PNG, PDF receipt processing
• **Intelligent Parsing** - Automatic item name and quantity extraction
• **Preview System** - View scanned receipts before processing
• **Error Handling** - Graceful fallbacks for failed scans
• **Batch Processing** - Handle multiple receipts simultaneously

## 📈 Stock Operations

• **Stock In Management** - Manual entry and OCR-assisted stock receiving
• **Stock Out Tracking** - Waste recording and usage documentation
• **Inventory Adjustments** - Real-time stock level updates
• **Transaction History** - Complete audit trail of all operations
• **Vendor Management** - Track suppliers and purchase records
• **Cost Tracking** - Unit costs and total inventory valuation

## 🗑️ Waste Management

• **Waste Recording** - Document food waste with reasons
• **Photo Documentation** - Attach images to waste entries
• **Categorized Reasons** - Predefined waste categories (spoilage, overcooked, etc.)
• **Quantity Tracking** - Accurate waste amount recording
• **Image Compression** - Automatic photo optimization for storage
• **Waste Analytics** - Track waste patterns and costs

## 🔄 Real-time Features

• **Auto-refresh System** - Live inventory updates every 30 seconds
• **Real-time Expiry Calculations** - Dynamic days-to-expiry display
• **Live Stock Alerts** - Instant notifications for low stock
• **Responsive Updates** - Changes reflect immediately across the system
• **Connection Status** - Visual indicators for system connectivity
• **Background Sync** - Seamless data synchronization

## 🎨 User Interface

• **Mobile-First Design** - Optimized for tablets and smartphones
• **Responsive Layout** - Adapts to all screen sizes
• **Touch-Optimized** - Finger-friendly interface elements
• **Dark Theme Support** - Professional dark color scheme
• **Intuitive Navigation** - Tab-based interface with clear sections
• **Loading States** - Visual feedback during operations
• **Error Messages** - Clear user feedback for all actions

## 🛠️ Backend API System

• **RESTful APIs** - Standard HTTP methods and status codes
• **Health Monitoring** - System status and database connectivity checks
• **Authentication Endpoints** - Signup, login, and verification APIs
• **Inventory APIs** - CRUD operations for all inventory items
• **OCR Processing** - Receipt scanning and text extraction endpoints
• **Stock Management** - APIs for stock in/out operations
• **Waste Tracking** - Waste recording and photo upload endpoints
• **User Management** - User account and session management

## 🗄️ Database Features

• **PostgreSQL Backend** - Robust relational database system
• **FIFO Inventory System** - First-in-first-out batch management
• **Data Integrity** - Foreign key constraints and validation
• **Audit Trails** - Complete transaction history tracking
• **User Management** - Secure user accounts with role-based access
• **Batch Tracking** - Individual batch records with expiry dates
• **Vendor Records** - Supplier information and purchase history

## 📧 Email System

• **SMTP Integration** - Gmail-based email delivery
• **HTML Email Templates** - Professional verification emails
• **Token-based Verification** - Secure JWT tokens for email confirmation
• **Automated Sending** - Instant email delivery on user registration
• **Error Handling** - Graceful email delivery failure management
• **Template Customization** - Branded email templates with company logo

## 🔒 Security Features

• **Password Validation** - Strong password requirements enforcement
• **JWT Authentication** - Secure token-based session management
• **Input Sanitization** - Protection against injection attacks
• **CORS Configuration** - Proper cross-origin resource sharing
• **Environment Variables** - Secure configuration management
• **Database Transactions** - Atomic operations for data consistency
• **Error Logging** - Comprehensive error tracking and monitoring

## 🌐 Network & Deployment

• **Auto IP Detection** - Automatic network interface discovery
• **Mobile Access URLs** - Dynamic mobile connection endpoints
• **Cross-platform Support** - Windows, Mac, Linux compatibility
• **Environment Configuration** - Flexible API URL management
• **CORS Handling** - Proper cross-origin request management
• **Error Recovery** - Graceful fallbacks and connection handling

## 📱 Mobile Optimization

• **Touch Interface** - Optimized for finger navigation
• **Responsive Design** - Adapts to phone and tablet screens
• **Fast Loading** - Optimized assets and lazy loading
• **Offline Capability** - Local storage for temporary data
• **Image Compression** - Automatic photo size optimization
• **Network Awareness** - Handles poor connectivity gracefully

## � Deevelopment Features

• **Hot Reload** - Instant development updates
• **Error Boundaries** - Graceful error handling in React
• **Console Logging** - Comprehensive debugging information
• **API Testing** - Built-in testing endpoints and utilities
• **Database Seeding** - Sample data for development
• **Environment Management** - Separate dev/production configurations

## 📊 Data Management

• **Real-time Sync** - Instant data updates across all clients
• **Batch Operations** - Efficient bulk data processing
• **Data Validation** - Client and server-side input validation
• **Backup Systems** - Database backup and recovery procedures
• **Migration Support** - Database schema version management
• **Performance Optimization** - Efficient queries and indexing

## 🎯 System Architecture

• **Frontend** - React.js with modern hooks and state management
• **Backend** - Node.js with Express.js framework
• **Database** - PostgreSQL with connection pooling
• **Authentication** - JWT-based stateless authentication
• **File Storage** - Local file system with organized structure
• **API Design** - RESTful endpoints with consistent responses
• **Error Handling** - Comprehensive error management throughout