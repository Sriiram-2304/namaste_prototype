const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
// Honor environment variable (Heroku / Render / local .env) or default to 5000 to match CRA proxy
const PORT = process.env.PORT || 5000;

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

// Load ConceptMap into memory (support multiple filenames + env override)
let conceptMap = { resourceType: 'ConceptMap', group: [{ element: [] }] };
const distDir = path.join(__dirname, '..', 'dist');
const candidateFiles = [
  process.env.MAP_FILE, // explicit override
  'namaste-icd11-conceptmap.json', // original expected
  'namaste-icd11-concept.json' // existing in repo
].filter(Boolean);

let loaded = false;
for (const f of candidateFiles) {
  const p = path.join(distDir, f);
  if (fs.existsSync(p)) {
    try {
      const data = fs.readFileSync(p, 'utf-8');
      conceptMap = JSON.parse(data);
      console.log(`✅ ConceptMap loaded: ${f}`);
      console.log(`📊 Total mappings available: ${conceptMap.group?.[0]?.element?.length || 0}`);
      loaded = true;
      break;
    } catch (e) {
      console.error(`⚠️ Failed to parse ConceptMap file ${f}:`, e.message);
    }
  }
}
if (!loaded) {
  console.warn('⚠️ No ConceptMap file found. API will return empty results until one is generated.');
  console.warn('   Searched for files:', candidateFiles.join(', '));
}

// API endpoint for searching terms
app.get('/api/search', (req, res) => {
  const query = req.query.q;
  
  // Return all mappings if no query
  const elements = conceptMap.group?.[0]?.element || [];
  if (!query) {
    return res.json({
      total: elements.length,
      results: elements
    });
  }
  
  // Filter mappings based on query (case-insensitive)
  const searchTerm = query.toLowerCase();
  const results = elements.filter(element => {
    // Search in NAMASTE code
    if (element.code.toLowerCase().includes(searchTerm)) {
      return true;
    }
    
    // Search in NAMASTE display term
    if (element.display.toLowerCase().includes(searchTerm)) {
      return true;
    }
    
    // Search in target codes and displays
    for (const target of element.target) {
      if (target.code.toLowerCase().includes(searchTerm) ||
          target.display.toLowerCase().includes(searchTerm)) {
        return true;
      }
    }
    
    return false;
  });
  
  res.json({
    query: query,
    total: results.length,
    results: results
  });
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'FHIR Terminology Service',
    conceptMapLoaded: !!conceptMap,
    totalMappings: conceptMap ? (conceptMap.group?.[0]?.element?.length || 0) : 0
  });
});

// Get full ConceptMap resource
app.get('/api/conceptmap', (req, res) => {
  res.json(conceptMap);
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(500).json({
    error: 'Internal server error',
    message: err.message
  });
});

// Start server
app.listen(PORT, () => {
  console.log('🚀 FHIR Terminology Service is running');
  console.log(`📍 Server: http://localhost:${PORT}`);
  console.log(`🔍 API: http://localhost:${PORT}/api/search?q=diabetes`);
  console.log(`💚 Health: http://localhost:${PORT}/api/health`);
  console.log(`📄 ConceptMap: http://localhost:${PORT}/api/conceptmap`);
  console.log('👉 If using CRA dev server with proxy, ensure frontend proxy matches this port.');
});