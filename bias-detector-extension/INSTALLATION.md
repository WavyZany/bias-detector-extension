# Installation Guide - NBC Bias Detector

## Quick Start (5 minutes)

### Step 1: Download Required Libraries

You need to download 3 external libraries and place them in a `lib/` folder:

1. **Create the lib folder** inside your extension directory:
   ```
   bias-detector-extension/
   ├── lib/          <-- Create this folder
   ```

2. **Download PapaParse** (for CSV parsing):
   - Go to: https://cdnjs.cloudflare.com/ajax/libs/PapaParse/5.3.2/papaparse.min.js
   - Right-click → "Save As"
   - Save as: `lib/papaparse.min.js`

3. **Download SheetJS** (for Excel parsing):
   - Go to: https://cdn.sheetjs.com/xlsx-0.20.0/package/dist/xlsx.full.min.js
   - Right-click → "Save As"
   - Save as: `lib/xlsx.full.min.js`

4. **Download Chart.js** (for visualizations):
   - Go to: https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js
   - Right-click → "Save As"
   - Save as: `lib/chart.min.js`

### Step 2: Create Icon Files

Create placeholder icons in the `icons/` folder:

1. **Create the icons folder**:
   ```
   bias-detector-extension/
   ├── icons/        <-- Create this folder
   ```

2. **Create icon files** (or use any .png images):
   - `icon16.png` - 16x16 pixels
   - `icon48.png` - 48x48 pixels
   - `icon128.png` - 128x128 pixels

   **Quick method**: You can use any small PNG images temporarily, or create them using:
   - Online tool: https://www.favicon-generator.org/
   - Use a simple 📊 emoji screenshot
   - Create in Paint/Photoshop

### Step 3: Load Extension in Chrome

1. **Open Chrome Extensions page**:
   - Type `chrome://extensions/` in address bar, or
   - Menu → More Tools → Extensions

2. **Enable Developer Mode**:
   - Toggle the switch in the top-right corner

3. **Load the extension**:
   - Click "Load unpacked"
   - Navigate to and select your `bias-detector-extension` folder
   - Click "Select Folder"

4. **Verify installation**:
   - You should see the extension listed
   - The icon should appear in your Chrome toolbar
   - If not visible, click the puzzle piece icon and pin it

### Step 4: Test the Extension

1. **Click the extension icon** in your toolbar

2. **Test with sample data**:
   - Use the provided `sample-data.csv` file
   - Click "Browse Files" and select it
   - Click "Process Data"
   - Review the analysis results!

## Detailed File Structure

After setup, your directory should look like this:

```
bias-detector-extension/
├── manifest.json
├── popup.html
├── popup.js
├── analyzer.js
├── styles.css
├── README.md
├── sample-data.csv
├── lib/
│   ├── papaparse.min.js
│   ├── xlsx.full.min.js
│   └── chart.min.js
└── icons/
    ├── icon16.png
    ├── icon48.png
    └── icon128.png
```

## Troubleshooting

### Error: "Failed to load extension"
**Solution**: Check that all files are in the correct locations and manifest.json is valid.

### Error: "Papa is not defined" or similar library errors
**Solution**: Ensure all three library files are downloaded correctly in the `lib/` folder.

### Extension icon doesn't appear
**Solution**: 
1. Check that icon files exist in the `icons/` folder
2. Reload the extension in chrome://extensions/
3. Try using different PNG images temporarily

### "Process Data" button doesn't work
**Solution**:
1. Open Chrome DevTools (F12)
2. Check the Console tab for errors
3. Verify the CSV/Excel file has the correct format
4. Try the sample-data.csv file first

### Charts not displaying
**Solution**:
1. Verify Chart.js is loaded correctly
2. Check browser console for errors
3. Try reloading the extension

## Creating Your Own Trading Data

If you don't have real trading data, create a CSV file with this format:

```csv
timestamp,action,asset,quantity,entryPrice,exitPrice,profitLoss,balance
2024-01-02 09:35:00,BUY,AAPL,10,185.50,188.20,27.00,10027.00
2024-01-02 14:20:00,SELL,TSLA,5,245.30,243.10,-11.00,10016.00
```

**Required columns**:
- `timestamp` - Date and time (YYYY-MM-DD HH:MM:SS)
- `action` - BUY or SELL
- `asset` - Stock symbol
- `quantity` - Number of shares
- `entryPrice` - Entry price per share
- `exitPrice` - Exit price per share
- `profitLoss` - Profit or loss in dollars
- `balance` - Account balance after trade

## Alternative: Use Manual Entry

If you don't want to create a file:

1. Click the extension icon
2. Scroll down to "Add Sample Trade"
3. Fill in the form with trade details
4. Click "Add Trade"
5. Repeat for several trades
6. Analysis will update automatically

## Next Steps

Once installed:
1. Upload your trading history
2. Review the bias detection results
3. Check the personalized recommendations
4. Use the AI Coach for trading psychology questions
5. Try the "Compare" feature to assess future trades

## Need Help?

- Check the README.md for full documentation
- Review sample-data.csv for data format examples
- Open browser console (F12) to see detailed error messages

---

**Congratulations!** You're ready to start detecting and correcting your trading biases! 🎉
