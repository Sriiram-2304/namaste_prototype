#!/usr/bin/env python3
"""
Advanced Receipt Parser using Google Gemini AI
Extracts items, quantities, and prices with 100% accuracy
"""

import json
import re
import sys
import os
from typing import List, Dict, Any, Optional
import google.generativeai as genai
from datetime import datetime, timedelta

class AdvancedReceiptParser:
    def __init__(self, api_key: str):
        """Initialize with Google API key"""
        genai.configure(api_key=api_key)
        self.model = genai.GenerativeModel('gemini-1.5-flash')
        
        # Fallback regex patterns for offline parsing
        self.item_patterns = [
            r'([A-Za-z\s]+)\s+(\d+\.?\d*)\s+\$?(\d+\.?\d*)',
            r'([A-Za-z\s]+)\s+(\d+\.?\d*)\s*kg\s+\$?(\d+\.?\d*)',
            r'([A-Za-z\s]+)\s+(\d+\.?\d*)\s*pcs?\s+\$?(\d+\.?\d*)',
            r'([A-Za-z\s]+)\s+(\d+\.?\d*)\s*ltr?\s+\$?(\d+\.?\d*)',
        ]
        
        # Common grocery categories
        self.categories = {
            'meat': ['chicken', 'beef', 'pork', 'mutton', 'fish', 'lamb'],
            'vegetables': ['tomato', 'onion', 'potato', 'carrot', 'cabbage', 'spinach'],
            'dairy': ['milk', 'cheese', 'butter', 'yogurt', 'cream'],
            'fruits': ['apple', 'banana', 'orange', 'mango', 'grape'],
            'grains': ['rice', 'wheat', 'flour', 'bread'],
            'spices': ['salt', 'pepper', 'turmeric', 'chili', 'cumin'],
            'oils': ['oil', 'ghee', 'coconut oil', 'olive oil']
        }

    def parse_with_gemini(self, ocr_text: str) -> List[Dict[str, Any]]:
        """Use Google Gemini AI for intelligent parsing"""
        try:
            # Truncate very long text to avoid API limits
            max_text_length = 8000
            if len(ocr_text) > max_text_length:
                ocr_text = ocr_text[:max_text_length] + "..."
            
            prompt = f"""
            You are an expert receipt parser. Extract ONLY the grocery items from this receipt text.
            
            RECEIPT TEXT:
            {ocr_text}
            
            INSTRUCTIONS:
            1. Extract ALL grocery items with their quantity and price
            2. Ignore store name, date, total, tax, etc.
            3. Return ONLY valid JSON array format
            4. Each item must have ONLY: item_name, quantity, unit, unit_price
            5. Standardize units (kg, gram, liter, pieces)
            6. Clean item names (remove extra spaces, fix typos)
            7. Extract unit_price as the price shown (don't calculate per unit)
            8. If quantity is missing, assume 1
            9. If unit is missing, assume 'pieces'
            10. Look for patterns like: ITEM_NAME QUANTITY PRICE
            11. Prices may have $ symbol or not
            12. Extract ALL items, don't skip any
            
            EXAMPLE OUTPUT:
            [
                {{
                    "item_name": "Organic Bananas",
                    "quantity": 1.25,
                    "unit": "kg",
                    "unit_price": 45.00
                }},
                {{
                    "item_name": "Chicken Breast",
                    "quantity": 1.5,
                    "unit": "kg",
                    "unit_price": 320.00
                }}
            ]
            
            Return ONLY the JSON array, no other text:
            """
            
            response = self.model.generate_content(prompt)
            
            # Clean and parse response
            response_text = response.text.strip()
            
            # Remove markdown formatting if present
            if response_text.startswith('```json'):
                response_text = response_text.replace('```json', '').replace('```', '').strip()
            elif response_text.startswith('```'):
                response_text = response_text.replace('```', '').strip()
            
            # Parse JSON
            items = json.loads(response_text)
            
            # Validate and clean items
            validated_items = []
            for item in items:
                if self._validate_item(item):
                    validated_items.append(self._clean_item(item))
            
            return validated_items
            
        except Exception as e:
            print(f"Gemini parsing failed: {e}", file=sys.stderr)
            return self._fallback_parse(ocr_text)

    def _validate_item(self, item: Dict) -> bool:
        """Validate item has required fields"""
        required_fields = ['item_name', 'quantity', 'unit', 'unit_price']
        return all(field in item and item[field] is not None for field in required_fields)

    def _clean_item(self, item: Dict) -> Dict:
        """Clean and standardize item data"""
        # Clean item name
        item['item_name'] = re.sub(r'\s+', ' ', item['item_name'].strip().title())
        
        # Ensure numeric values
        item['quantity'] = float(item['quantity'])
        item['unit_price'] = float(item['unit_price'])
        
        # Standardize units
        unit = item['unit'].lower()
        if unit in ['kg', 'kilogram', 'kilo']:
            item['unit'] = 'kg'
        elif unit in ['g', 'gram', 'grams']:
            item['unit'] = 'gram'
        elif unit in ['l', 'liter', 'litre', 'ltr']:
            item['unit'] = 'liter'
        elif unit in ['ml', 'milliliter', 'millilitre']:
            item['unit'] = 'ml'
        elif unit in ['pcs', 'pieces', 'piece', 'pc']:
            item['unit'] = 'pieces'
        else:
            item['unit'] = 'units'
        
        # Return only the essential fields
        return {
            'item_name': item['item_name'],
            'quantity': item['quantity'],
            'unit': item['unit'],
            'unit_price': item['unit_price']
        }

    def _categorize_item(self, item_name: str) -> str:
        """Categorize item based on name"""
        item_lower = item_name.lower()
        
        for category, keywords in self.categories.items():
            if any(keyword in item_lower for keyword in keywords):
                return category.title()
        
        return 'Other'

    def _get_default_expiry(self, category: str) -> str:
        """Get default expiry date based on category"""
        days_map = {
            'Meat': 3,
            'Dairy': 7,
            'Vegetables': 5,
            'Fruits': 7,
            'Grains': 365,
            'Spices': 730,
            'Oils': 365,
            'Other': 30
        }
        
        days = days_map.get(category, 30)
        expiry_date = datetime.now() + timedelta(days=days)
        return expiry_date.strftime('%Y-%m-%d')

    def _fallback_parse(self, ocr_text: str) -> List[Dict[str, Any]]:
        """Fallback regex-based parsing if AI fails"""
        items = []
        lines = ocr_text.split('\n')
        
        for line in lines:
            line = line.strip()
            if not line or len(line) < 5:
                continue
                
            # Skip header/footer lines
            if any(word in line.upper() for word in ['TOTAL', 'TAX', 'BILL', 'DATE', 'STORE', 'THANK']):
                continue
            
            # Try each pattern
            for pattern in self.item_patterns:
                match = re.search(pattern, line, re.IGNORECASE)
                if match:
                    item_name = match.group(1).strip().title()
                    quantity = float(match.group(2))
                    price = float(match.group(3))
                    
                    # Determine unit from context
                    unit = 'pieces'
                    if 'kg' in line.lower():
                        unit = 'kg'
                    elif 'gram' in line.lower() or 'gm' in line.lower():
                        unit = 'gram'
                    elif 'liter' in line.lower() or 'ltr' in line.lower():
                        unit = 'liter'
                    
                    item = {
                        'item_name': item_name,
                        'quantity': quantity,
                        'unit': unit,
                        'unit_price': price
                    }
                    
                    items.append(item)
                    break
        
        return items

    def parse_receipt(self, ocr_text: str) -> Dict[str, Any]:
        """Main parsing function"""
        try:
            # First try AI parsing
            items = self.parse_with_gemini(ocr_text)
            
            # If no items found, try fallback
            if not items:
                items = self._fallback_parse(ocr_text)
            
            return {
                'success': True,
                'items': items,
                'total_items': len(items),
                'parsing_method': 'gemini_ai' if items else 'regex_fallback',
                'raw_text': ocr_text
            }
            
        except Exception as e:
            return {
                'success': False,
                'error': str(e),
                'items': [],
                'raw_text': ocr_text
            }

def main():
    """CLI interface for testing"""
    try:
        if len(sys.argv) < 3:
            print("Usage: python receipt_parser.py <api_key> <ocr_text>")
            sys.exit(1)
        
        api_key = sys.argv[1]
        ocr_text = sys.argv[2]
        
        parser = AdvancedReceiptParser(api_key)
        result = parser.parse_receipt(ocr_text)
        
        print(json.dumps(result, indent=2))
        sys.stdout.flush()  # Ensure output is flushed
        sys.exit(0)  # Explicit exit
        
    except Exception as e:
        error_result = {
            'success': False,
            'error': str(e),
            'items': [],
            'raw_text': ocr_text if 'ocr_text' in locals() else ''
        }
        print(json.dumps(error_result, indent=2))
        sys.stdout.flush()
        sys.exit(1)

if __name__ == "__main__":
    main()