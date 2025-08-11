# 🔧 Troubleshooting Guide

## ❌ **Issue: "Failed to load saved kitchen units. Using defaults."**

This error occurs when the frontend cannot connect to the backend server. Here's how to fix it:

### **🚀 Quick Fix**

1. **Start Backend Server**:
   ```bash
   # Option 1: Use the batch file
   double-click start-backend.bat
   
   # Option 2: Manual start
   cd MERN_INV/backend
   node server.js
   ```

2. **Wait for Success Message**:
   ```
   ✅ Database connection established
   🚀 Server running on http://0.0.0.0:5000
   ```

3. **Start Frontend**:
   ```bash
   # Option 1: Use the batch file
   double-click start-frontend.bat
   
   # Option 2: Manual start
   cd MERN_INV/frontend
   npm start
   ```

### **🔍 Detailed Troubleshooting**

#### **1. Check Backend Server Status**

**Expected Output When Starting Backend:**
```
🔗 Testing database connection...
✅ Database connection successful!
✅ Frontend .env updated: http://192.168.1.43:5000
🚀 Server running on http://0.0.0.0:5000
💡 Your computer's IP: 192.168.1.43 (for mobile testing)
```

**If You See Errors:**
- **Database Connection Failed**: Check your `.env` file in backend folder
- **Port Already in Use**: Kill existing process or use different port
- **Module Not Found**: Run `npm install` in backend folder

#### **2. Check Frontend Connection**

**Test API Connection:**
1. Open browser console (F12)
2. Look for these messages:
   ```
   🔄 Making request to: http://localhost:5000/api/health
   ✅ Request successful: {status: "OK", ...}
   ```

**If Connection Fails:**
- Check if backend is running on port 5000
- Verify `.env` file in frontend has correct API URL
- Check for CORS errors in browser console

#### **3. Environment Configuration**

**Backend `.env` should contain:**
```
DATABASE_URL=your_database_url
PORT=5000
NODE_ENV=development
```

**Frontend `.env` should contain:**
```
REACT_APP_API_URL=http://localhost:5000/api
```

### **🛠️ Common Solutions**

#### **Solution 1: Restart Everything**
```bash
# Kill all node processes
taskkill /f /im node.exe

# Start backend
cd MERN_INV/backend
node server.js

# In new terminal, start frontend
cd MERN_INV/frontend
npm start
```

#### **Solution 2: Check Dependencies**
```bash
# Backend dependencies
cd MERN_INV/backend
npm install

# Frontend dependencies
cd MERN_INV/frontend
npm install
```

#### **Solution 3: Database Issues**
```bash
# Initialize database
cd MERN_INV/backend
node scripts/initializeUnits.js
```

#### **Solution 4: Port Conflicts**
If port 5000 is busy:
1. Change `PORT=5001` in backend `.env`
2. Change `REACT_APP_API_URL=http://localhost:5001/api` in frontend `.env`
3. Restart both servers

### **✅ Verification Steps**

1. **Backend Health Check**:
   - Open: http://localhost:5000/api/health
   - Should see: `{"status":"OK","message":"Server and database are running"}`

2. **Frontend Connection**:
   - Open: http://localhost:3000
   - Should see: Unit mapping interface without error messages

3. **API Endpoints Test**:
   - Open browser console
   - Should see successful API calls, not error messages

### **🔧 Advanced Debugging**

#### **Enable Detailed Logging**
Add to backend `server.js`:
```javascript
app.use((req, res, next) => {
  console.log(`${req.method} ${req.path}`, req.body);
  next();
});
```

#### **Check Network Tab**
1. Open browser DevTools (F12)
2. Go to Network tab
3. Refresh page
4. Look for failed requests (red entries)

#### **Test API Directly**
Use curl or Postman:
```bash
# Test health endpoint
curl http://localhost:5000/api/health

# Test kitchen units
curl http://localhost:5000/api/unit-mapping/kitchen-units/1
```

### **📞 Still Having Issues?**

If none of the above solutions work:

1. **Check the logs** in both terminal windows
2. **Verify database connection** - ensure PostgreSQL is running
3. **Check firewall settings** - ensure ports 3000 and 5000 are open
4. **Try different browser** - clear cache and cookies
5. **Restart computer** - sometimes helps with port conflicts

### **🎯 Success Indicators**

You'll know everything is working when:
- ✅ Backend shows "Server running" message
- ✅ Frontend loads without connection errors
- ✅ Map1 component loads kitchen units from database
- ✅ No red error messages in browser console
- ✅ API calls show success messages in console

---

## 📋 **Quick Reference Commands**

```bash
# Start backend
cd MERN_INV/backend && node server.js

# Start frontend
cd MERN_INV/frontend && npm start

# Test connection
curl http://localhost:5000/api/health

# Initialize database
cd MERN_INV/backend && node scripts/initializeUnits.js

# Install dependencies
cd MERN_INV/backend && npm install
cd MERN_INV/frontend && npm install
```

The system should now work perfectly! 🎉