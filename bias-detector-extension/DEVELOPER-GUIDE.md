# Developer Guide - NBC Bias Detector

## For Team Members & Contributors

This guide helps team members understand the codebase and contribute effectively.

## Project Structure

```
bias-detector-extension/
├── manifest.json           # Chrome extension configuration
├── popup.html             # Main UI structure
├── styles.css             # All styling (design system included)
├── popup.js               # UI controller & event handlers
├── analyzer.js            # Core bias detection algorithms
├── lib/                   # External libraries (downloaded separately)
│   ├── papaparse.min.js   # CSV parsing
│   ├── xlsx.full.min.js   # Excel parsing
│   └── chart.min.js       # Chart visualization
├── icons/                 # Extension icons
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
├── sample-data.csv        # Test data
└── docs/                  # Documentation
    ├── README.md
    ├── INSTALLATION.md
    └── CHALLENGE-SUBMISSION.md
```

## Core Components

### 1. analyzer.js - BiasAnalyzer Class

**Purpose**: Core analysis engine that processes trading data and detects biases.

**Key Methods**:
```javascript
loadTrades(trades)           // Load and normalize trade data
analyze()                    // Main analysis pipeline
calculateStats()             // Basic statistics (win rate, P/L, etc.)
detectOvertrading()          // Detect overtrading patterns
detectLossAversion()         // Detect loss aversion bias
detectRevengeTrading()       // Detect revenge trading
detectRecencyBias()          // Detect recency bias
detectConfirmationBias()     // Detect confirmation bias
generateRecommendations()    // Create personalized advice
identifyPatterns()           // Find behavioral patterns
getHeatmapData()            // Generate heatmap data
getTimelineData()           // Generate timeline chart data
```

**Adding a New Bias Type**:
```javascript
// Step 1: Add detection method
detectNewBiasName() {
  // Your detection logic
  let severity = 'low';
  let score = 0;
  
  // Calculate score based on indicators
  if (condition1) score += 3;
  if (condition2) score += 2;
  
  // Determine severity
  if (score >= 5) severity = 'high';
  else if (score >= 3) severity = 'medium';
  
  // Add to biases array
  if (score > 0) {
    this.biases.push({
      type: 'new_bias_name',
      title: 'New Bias Title',
      severity,
      description: 'Explanation...',
      stats: {
        'Metric 1': value1,
        'Metric 2': value2
      },
      impact: score
    });
  }
}

// Step 2: Call in analyze() method
analyze() {
  // ... existing code ...
  this.detectNewBiasName();  // Add this line
  // ... rest of code ...
}
```

### 2. popup.js - UI Controller

**Purpose**: Handles all UI interactions and data flow.

**Key Functions**:
```javascript
initializeTabs()          // Tab navigation setup
initializeUpload()        // File upload handlers
handleFile(file)          // Process uploaded files
processData(data)         // Analyze trading data
displayAnalysis(results)  // Show analysis results
createBiasCard(bias)      // Create bias display card
createPLChart(data)       // Render P/L chart
createHeatmap(data)       // Render trading heatmap
displayInsights(results)  // Show insights tab
initializeCoach()         // AI coach setup
```

**Adding a New Feature**:
1. Add HTML structure to `popup.html`
2. Add styles to `styles.css`
3. Add initialization in `popup.js`
4. Connect to analyzer if needed

### 3. styles.css - Design System

**Design Tokens**:
```css
/* Located at top of file */
:root {
  --primary: #0052CC;        /* Main brand color */
  --accent: #FF6B35;         /* Accent color */
  --success: #00875A;        /* Success states */
  --warning: #FF991F;        /* Warnings */
  --danger: #DE350B;         /* Errors/High severity */
  /* ... more tokens ... */
}
```

**Component Patterns**:
- `.btn` - Button base class
- `.btn-primary` - Primary action button
- `.stat-card` - Statistics display card
- `.bias-card` - Bias information card
- `.form-group` - Form input group

**Modifying Styles**:
1. Use existing design tokens when possible
2. Follow BEM-like naming: `.component-name__element--modifier`
3. Keep animations under 350ms
4. Maintain accessibility (focus states, contrast)

## Data Flow

```
User Uploads File
    ↓
handleFile() parses CSV/Excel
    ↓
currentData stores normalized trades
    ↓
processData() called
    ↓
analyzer.loadTrades(data)
    ↓
analyzer.analyze()
    ├── calculateStats()
    ├── detectOvertrading()
    ├── detectLossAversion()
    ├── detectRevengeTrading()
    ├── detectRecencyBias()
    └── detectConfirmationBias()
    ↓
Returns {biases, stats, recommendations, patterns}
    ↓
displayAnalysis(results)
    ├── Update stats display
    ├── Create bias cards
    ├── Render charts
    └── Show recommendations
    ↓
storeData() saves to localStorage
```

## Testing Strategy

### Unit Testing (Manual)

**Test Overtrading Detection**:
```javascript
// Create test data with known overtrading pattern
const testTrades = [
  // 10 trades in 1 hour - should trigger high severity
  { timestamp: '2024-01-01 09:00:00', ... },
  { timestamp: '2024-01-01 09:10:00', ... },
  // ... 8 more ...
];

analyzer.loadTrades(testTrades);
const results = analyzer.analyze();
// Expect: results.biases includes overtrading with high severity
```

**Test Loss Aversion**:
```javascript
// Create trades with avg loss > avg win
const testTrades = [
  { profitLoss: 10, ... },   // Small win
  { profitLoss: -30, ... },  // Large loss
  { profitLoss: 15, ... },   // Small win
  { profitLoss: -40, ... },  // Large loss
];
// Expect: loss_aversion bias detected
```

### Performance Testing

**Large Dataset Test**:
```javascript
// Generate 1000 trades
const largeTrades = [];
for (let i = 0; i < 1000; i++) {
  largeTrades.push({
    timestamp: new Date(2024, 0, 1 + i),
    action: i % 2 ? 'BUY' : 'SELL',
    asset: 'AAPL',
    quantity: 10,
    entryPrice: 100 + Math.random() * 10,
    exitPrice: 100 + Math.random() * 10,
    profitLoss: Math.random() * 100 - 50,
    balance: 10000 + i * 10
  });
}

// Test analysis speed
console.time('analysis');
analyzer.loadTrades(largeTrades);
const results = analyzer.analyze();
console.timeEnd('analysis');
// Should be < 3 seconds
```

### UI Testing Checklist

- [ ] All tabs switch correctly
- [ ] File upload shows file info
- [ ] CSV parsing works
- [ ] Excel parsing works
- [ ] Manual form submission works
- [ ] Analysis shows loading state
- [ ] Stats update correctly
- [ ] Bias cards display with right severity
- [ ] Charts render without errors
- [ ] Recommendations appear
- [ ] AI coach responds
- [ ] Data persists after reload

## Common Tasks

### Add a New Recommendation Type

```javascript
// In analyzer.js, generateRecommendations()
case 'new_bias_type':
  recommendations.push({
    title: 'Recommendation Title',
    description: 'What the user should do',
    action: 'Specific action steps'
  });
  break;
```

### Customize Severity Thresholds

```javascript
// In any detect method, adjust score thresholds
if (score >= 6) severity = 'high';      // Was 5
else if (score >= 4) severity = 'medium';  // Was 3
```

### Add New Statistics

```javascript
// In calculateStats()
this.stats = {
  // ... existing stats ...
  newMetric: calculatedValue.toFixed(2)
};

// In popup.js, displayAnalysis()
document.getElementById('newMetricDisplay').textContent = 
  results.stats.newMetric;
```

## Debugging Tips

### Enable Console Logging

```javascript
// Add to analyzer.js methods
console.log('Analyzing trades:', this.trades);
console.log('Detected biases:', this.biases);
```

### Check Data Format

```javascript
// In popup.js, processData()
console.table(normalizedData); // View data in table format
```

### Inspect Chart Data

```javascript
// In createPLChart()
console.log('Chart data:', timelineData);
```

### View Stored Data

```javascript
// In browser console
JSON.parse(localStorage.getItem('biasDetectorTrades'))
JSON.parse(localStorage.getItem('biasDetectorResults'))
```

## Best Practices

### Code Style
- Use meaningful variable names
- Add comments for complex logic
- Keep functions focused (single responsibility)
- Use const/let, avoid var
- Format consistently (2-space indentation)

### Performance
- Avoid nested loops when possible
- Cache calculations
- Use array methods (map, filter, reduce)
- Minimize DOM manipulations

### Maintainability
- Keep related code together
- Use helper functions for repeated logic
- Document algorithm assumptions
- Write self-documenting code

## Git Workflow (if using version control)

```bash
# Create feature branch
git checkout -b feature/new-bias-detection

# Make changes
git add .
git commit -m "Add new bias detection algorithm"

# Push to remote
git push origin feature/new-bias-detection

# Create pull request
```

## Deployment

### Before Judging/Demo

1. **Test with sample data**
2. **Test with 20x larger dataset**
3. **Verify all charts render**
4. **Test in fresh Chrome profile**
5. **Check all tabs function**
6. **Verify AI coach responds**
7. **Test image upload feature**

### Packaging for Distribution

```bash
# Create .zip file
zip -r bias-detector.zip bias-detector-extension/ \
  -x "*.git*" -x "*node_modules*"
```

## Getting Help

### Common Issues

**"Papa is not defined"**
- Solution: Ensure papaparse.min.js is in lib/ folder

**Charts not showing**
- Solution: Check Chart.js is loaded correctly
- Verify canvas element exists in HTML

**Analysis not running**
- Solution: Check browser console for errors
- Verify data format matches expected schema

**Extension won't load**
- Solution: Validate manifest.json syntax
- Check all file paths are correct

## Resources

- [Chrome Extension Docs](https://developer.chrome.com/docs/extensions/)
- [Chart.js Documentation](https://www.chartjs.org/docs/)
- [PapaParse Docs](https://www.papaparse.com/docs)
- [SheetJS Docs](https://docs.sheetjs.com/)

## Team Communication

- Document all major changes
- Comment complex algorithms
- Update README for new features
- Share testing results
- Ask questions early

---

**Happy Coding!** 🚀
