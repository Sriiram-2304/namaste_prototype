const fs = require('fs');
const path = require('path');

// Ensure dist directory exists
const distDir = path.join(__dirname, 'dist');
if (!fs.existsSync(distDir)) {
  fs.mkdirSync(distDir, { recursive: true });
}

// Read NAMASTE CSV data
function readCSV(filename) {
  const content = fs.readFileSync(filename, 'utf-8');
  const lines = content.trim().split('\n');
  const headers = lines[0].split(',');
  
  return lines.slice(1).map(line => {
    const values = line.split(',');
    const obj = {};
    headers.forEach((header, index) => {
      obj[header.trim()] = values[index].trim();
    });
    return obj;
  });
}

// Read mock ICD mappings
const icdMappings = JSON.parse(
  fs.readFileSync(path.join(__dirname, 'data', 'mock_icd.json'), 'utf-8')
);

// Read NAMASTE terms
const namasteTerms = readCSV(path.join(__dirname, 'data', 'namaste.csv'));

// Generate FHIR ConceptMap resource
const conceptMap = {
  resourceType: 'ConceptMap',
  id: 'namaste-icd11-mapping',
  url: 'http://example.org/ConceptMap/namaste-icd11',
  identifier: {
    system: 'urn:ietf:rfc:3986',
    value: 'urn:uuid:' + generateUUID()
  },
  version: '1.0.0',
  name: 'NAMASTE_ICD11_Mapping',
  title: 'NAMASTE to ICD-11 Terminology Mapping',
  status: 'active',
  experimental: false,
  date: new Date().toISOString(),
  publisher: 'FHIR Terminology Service Demo',
  description: 'Maps NAMASTE codes to ICD-11 Biomedicine and Traditional Medicine codes',
  purpose: 'Dual coding support for Indian medical terminology',
  sourceUri: 'http://example.org/namaste',
  targetUri: 'http://id.who.int/icd11/mms',
  group: [
    {
      source: 'http://example.org/namaste',
      target: 'http://id.who.int/icd11/mms',
      element: []
    }
  ]
};

// Build concept mappings
namasteTerms.forEach(term => {
  const mapping = icdMappings[term.NAMASTE_CODE];
  
  if (mapping) {
    const element = {
      code: term.NAMASTE_CODE,
      display: term.NAMASTE_TERM,
      target: []
    };
    
    // Add Biomedicine mapping
    if (mapping.BIOMEDICINE_CODE) {
      element.target.push({
        code: mapping.BIOMEDICINE_CODE,
        display: mapping.BIOMEDICINE_TERM,
        equivalence: 'equivalent',
        comment: 'ICD-11 Biomedicine coding'
      });
    }
    
    // Add Traditional Medicine (TM2) mapping if available
    if (mapping.TM2_CODE) {
      element.target.push({
        code: mapping.TM2_CODE,
        display: mapping.TM2_TERM,
        equivalence: 'equivalent',
        comment: 'ICD-11 Traditional Medicine Module 2 coding'
      });
    }
    
    conceptMap.group[0].element.push(element);
  }
});

// Helper function to generate UUID
function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

// Save the ConceptMap to dist directory
const outputPath = path.join(distDir, 'namaste-icd11-conceptmap.json');
fs.writeFileSync(outputPath, JSON.stringify(conceptMap, null, 2));

console.log('✅ Data ingestion complete!');
console.log(`📁 ConceptMap saved to: ${outputPath}`);
console.log(`📊 Total mappings created: ${conceptMap.group[0].element.length}`);
console.log(`🔀 Dual mappings: ${conceptMap.group[0].element.filter(e => e.target.length > 1).length}`);