#!/bin/bash
# Download Script for Required Libraries
# Run this script to automatically download all required external libraries

echo "📦 Downloading required libraries for NBC Bias Detector..."
echo ""

# Create lib directory if it doesn't exist
mkdir -p lib

# Download PapaParse
echo "⬇️  Downloading PapaParse (CSV parser)..."
curl -L -o lib/papaparse.min.js https://cdnjs.cloudflare.com/ajax/libs/PapaParse/5.3.2/papaparse.min.js
if [ $? -eq 0 ]; then
    echo "✅ PapaParse downloaded successfully"
else
    echo "❌ Failed to download PapaParse"
fi
echo ""

# Download SheetJS (xlsx)
echo "⬇️  Downloading SheetJS (Excel parser)..."
curl -L -o lib/xlsx.full.min.js https://cdn.sheetjs.com/xlsx-0.20.0/package/dist/xlsx.full.min.js
if [ $? -eq 0 ]; then
    echo "✅ SheetJS downloaded successfully"
else
    echo "❌ Failed to download SheetJS"
fi
echo ""

# Download Chart.js
echo "⬇️  Downloading Chart.js (Visualization library)..."
curl -L -o lib/chart.min.js https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js
if [ $? -eq 0 ]; then
    echo "✅ Chart.js downloaded successfully"
else
    echo "❌ Failed to download Chart.js"
fi
echo ""

echo "🎉 All libraries downloaded!"
echo ""
echo "Next steps:"
echo "1. Add icon files to the icons/ directory (16x16, 48x48, 128x128 PNG files)"
echo "2. Load the extension in Chrome by going to chrome://extensions/"
echo "3. Enable Developer Mode and click 'Load unpacked'"
echo "4. Select this directory"
echo ""
echo "See INSTALLATION.md for detailed instructions."
