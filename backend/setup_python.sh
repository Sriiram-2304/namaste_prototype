#!/bin/bash

echo "🐍 Setting up Python environment for advanced receipt parsing..."

# Check if Python 3 is installed
if ! command -v python3 &> /dev/null; then
    echo "❌ Python 3 is not installed. Please install Python 3.8 or higher."
    exit 1
fi

echo "✅ Python 3 found: $(python3 --version)"

# Install pip if not available
if ! command -v pip3 &> /dev/null; then
    echo "📦 Installing pip..."
    python3 -m ensurepip --upgrade
fi

# Install required packages
echo "📦 Installing Python dependencies..."
pip3 install -r requirements.txt

# Make Python script executable
chmod +x services/receipt_parser.py

echo "🎉 Python environment setup complete!"
echo ""
echo "📋 Next steps:"
echo "1. Add your Google API key to .env file:"
echo "   GOOGLE_API_KEY=your_actual_api_key_here"
echo ""
echo "2. Test the parser:"
echo "   python3 services/receipt_parser.py YOUR_API_KEY 'SAMPLE RECEIPT TEXT'"
echo ""
echo "3. Restart your Node.js server to use the new parser"