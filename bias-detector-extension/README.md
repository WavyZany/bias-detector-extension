# NBC Bias Detector Chrome Extension

**National Bank of Canada Electronic Trading Technology - ©2026**

An AI-powered Chrome extension that analyzes trading behavior, detects psychological biases, and provides personalized insights to improve trading performance.

## Features

### 🎯 Core Features
- **Multi-format Data Import**: Upload CSV or Excel files with trading history
- **Manual Trade Entry**: Add individual trades through an intuitive form
- **Real-time Analysis**: Fast processing optimized for large datasets (20x mock data size)
- **Comprehensive Bias Detection**: Identifies 5+ behavioral biases
- **Visual Insights**: Charts, heatmaps, and statistics dashboard
- **Personalized Recommendations**: Tailored advice based on your trading patterns
- **AI Trading Coach**: Interactive chatbot for trading psychology guidance
- **Future Trade Comparison**: Upload trade screenshots to assess risk based on past biases

### 📊 Detected Biases

1. **Overtrading**
   - Excessive trade frequency relative to balance
   - Time-based clustering analysis
   - Post-win/loss trading patterns

2. **Loss Aversion**
   - Holding losses vs. cutting winners analysis
   - Risk/reward ratio assessment
   - Position hold time comparison

3. **Revenge Trading**
   - Position size increases after losses
   - Emotional trading pattern detection
   - Rapid trade succession analysis

4. **Recency Bias**
   - Recent performance impact on position sizing
   - Overconfidence and excessive caution detection

5. **Confirmation Bias**
   - Asset concentration analysis
   - Diversification assessment

## Installation

### From Source (Development)

1. **Download or Clone the Extension**
   ```
   Download all files to a folder on your computer
   ```

2. **Install Required Libraries**
   - Download these libraries and place them in the `lib/` folder:
     - [PapaParse](https://cdnjs.cloudflare.com/ajax/libs/PapaParse/5.3.2/papaparse.min.js) → Save as `lib/papaparse.min.js`
     - [SheetJS (xlsx)](https://cdn.sheetjs.com/xlsx-0.20.0/package/dist/xlsx.full.min.js) → Save as `lib/xlsx.full.min.js`
     - [Chart.js](https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js) → Save as `lib/chart.min.js`

3. **Load Extension in Chrome**
   - Open Chrome and navigate to `chrome://extensions/`
   - Enable "Developer mode" (toggle in top-right corner)
   - Click "Load unpacked"
   - Select the folder containing the extension files
   - The extension icon should appear in your toolbar

### From .crx Package (Production)
   - Coming soon after review

## Usage

### 1. Upload Trading Data

**Supported Formats:**
- CSV files (.csv)
- Excel files (.xlsx, .xls)

**Required Fields:**
- `timestamp` - Trade date/time
- `action` - BUY or SELL
- `asset` - Stock symbol (e.g., AAPL, TSLA)
- `quantity` - Number of shares
- `entryPrice` - Entry price per share
- `exitPrice` - Exit price per share (optional)
- `profitLoss` - Trade P/L in dollars
- `balance` - Account balance after trade

**Upload Methods:**
1. Click "Browse Files" and select your file
2. Drag and drop your file onto the upload area

### 2. Process and Analyze

- Click "Process Data" after uploading
- Wait for analysis to complete (typically 1-3 seconds)
- Review the Analysis tab for results

### 3. Review Insights

**Analysis Tab:**
- Trading statistics overview
- Detected bias cards with severity levels
- P/L timeline chart
- Trading frequency heatmap

**Insights Tab:**
- Personalized recommendations
- Trading pattern identification
- AI Coach chatbot for questions

### 4. Compare Future Trades

- Upload a screenshot of a potential trade or stock chart
- Get risk assessment based on your historical bias patterns
- Receive warnings about potential behavioral triggers

## Data Format Examples

### CSV Example
```csv
timestamp,action,asset,quantity,entryPrice,exitPrice,profitLoss,balance
2024-01-15 09:30:00,BUY,AAPL,10,150.00,155.00,50.00,10050.00
2024-01-15 14:20:00,SELL,TSLA,5,200.00,195.00,-25.00,10025.00
```

### Excel Example
| Timestamp | Action | Asset | Quantity | Entry Price | Exit Price | P/L | Balance |
|-----------|--------|-------|----------|-------------|------------|-----|---------|
| 2024-01-15 09:30 | BUY | AAPL | 10 | 150.00 | 155.00 | 50.00 | 10050.00 |
| 2024-01-15 14:20 | SELL | TSLA | 5 | 200.00 | 195.00 | -25.00 | 10025.00 |

## Technical Details

### Performance
- **Analysis Speed**: < 3 seconds for 1000+ trades
- **Scalability**: Tested with datasets 20x larger than mock data
- **Memory Efficiency**: Optimized for browser environment

### Technologies Used
- **Frontend**: HTML5, CSS3, JavaScript (ES6+)
- **Data Processing**: PapaParse (CSV), SheetJS (Excel)
- **Visualization**: Chart.js
- **Storage**: Chrome Storage API, LocalStorage

### Browser Compatibility
- Chrome 88+
- Edge 88+
- Other Chromium-based browsers

## Privacy & Security

- **Local Processing**: All analysis happens locally in your browser
- **No Data Upload**: Your trading data never leaves your device
- **Secure Storage**: Data stored using Chrome's secure storage APIs
- **No External APIs**: No third-party services or tracking

## Troubleshooting

### Extension Won't Load
- Ensure all files are in the correct directory
- Check that manifest.json is valid
- Verify Developer Mode is enabled

### Data Won't Process
- Verify your file has the required columns
- Check that dates are in a valid format
- Ensure numeric fields contain valid numbers

### Charts Not Displaying
- Confirm Chart.js library is properly loaded
- Check browser console for errors
- Try refreshing the extension

## Development

### File Structure
```
bias-detector-extension/
├── manifest.json          # Extension configuration
├── popup.html            # Main UI
├── popup.js              # UI controller
├── analyzer.js           # Bias detection algorithms
├── styles.css            # Styling
├── lib/                  # External libraries
│   ├── papaparse.min.js
│   ├── xlsx.full.min.js
│   └── chart.min.js
├── icons/                # Extension icons
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
└── README.md
```

### Adding New Bias Detection

1. Open `analyzer.js`
2. Add a new detection method following the pattern:
   ```javascript
   detectNewBias() {
     // Analysis logic
     // Calculate severity
     // Push to this.biases array
   }
   ```
3. Call the method in `analyze()` function
4. Update UI to display the new bias type

## Future Enhancements

- [ ] Machine learning model for bias prediction
- [ ] Advanced portfolio optimization suggestions
- [ ] Integration with trading platforms
- [ ] Multi-language support
- [ ] Export analysis reports as PDF
- [ ] Social comparison (anonymous benchmarking)
- [ ] Real-time trade monitoring
- [ ] Mobile app version

## Support

For questions, issues, or feature requests:
- Create an issue in the repository
- Email: support@nbc-trading-tech.example.com
- Documentation: https://docs.nbc-trading-tech.example.com

## License

National Bank of Canada Electronic Trading Technology - ©2026
All rights reserved.

## Acknowledgments

Built for the National Bank Bias Detector Challenge 2026

---

**Disclaimer**: This tool is for educational and analytical purposes only. It does not constitute financial advice. Always consult with qualified financial professionals before making trading decisions.
