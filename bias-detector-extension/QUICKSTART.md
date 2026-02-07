# 🚀 Quick Start - 5 Minutes to Running

## Prerequisites
- Google Chrome browser
- Internet connection (to download libraries)

## Installation Steps

### 1. Download Required Libraries (2 minutes)

**Option A: Automatic (Mac/Linux)**
```bash
cd bias-detector-extension
bash download-libs.sh
```

**Option B: Manual (Windows/All)**
Open these links in your browser and save files to `lib/` folder:

1. **PapaParse**: https://cdnjs.cloudflare.com/ajax/libs/PapaParse/5.3.2/papaparse.min.js
   - Save as: `lib/papaparse.min.js`

2. **SheetJS**: https://cdn.sheetjs.com/xlsx-0.20.0/package/dist/xlsx.full.min.js
   - Save as: `lib/xlsx.full.min.js`

3. **Chart.js**: https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js
   - Save as: `lib/chart.min.js`

### 2. Create Icon Files (1 minute)

**Easiest method**: Use any PNG images you have
```bash
cd icons
cp any-image.png icon16.png
cp any-image.png icon48.png
cp any-image.png icon128.png
```

**Better method**: Use the provided SVG
- Go to https://convertio.co/svg-png/
- Upload `icons/icon.svg`
- Download as 16x16, 48x48, and 128x128 PNG files
- Save as icon16.png, icon48.png, icon128.png

### 3. Load in Chrome (2 minutes)

1. Open Chrome
2. Type `chrome://extensions/` in address bar
3. Toggle "Developer mode" ON (top right)
4. Click "Load unpacked"
5. Select the `bias-detector-extension` folder
6. Done! ✅

## Testing (1 minute)

1. Click the extension icon in your Chrome toolbar
2. Click "Browse Files"
3. Select `sample-data.csv`
4. Click "Process Data"
5. Explore all tabs: Upload → Analysis → Insights → Compare

## File Structure Checklist

Make sure you have:
```
bias-detector-extension/
├── ✅ manifest.json
├── ✅ popup.html
├── ✅ popup.js
├── ✅ analyzer.js
├── ✅ styles.css
├── ✅ sample-data.csv
├── lib/
│   ├── ✅ papaparse.min.js
│   ├── ✅ xlsx.full.min.js
│   └── ✅ chart.min.js
└── icons/
    ├── ✅ icon16.png
    ├── ✅ icon48.png
    └── ✅ icon128.png
```

## Troubleshooting

### "Failed to load extension"
→ Check that manifest.json exists and is valid

### "Papa is not defined" error
→ Download papaparse.min.js to lib/ folder

### "XLSX is not defined" error
→ Download xlsx.full.min.js to lib/ folder

### Charts not showing
→ Download chart.min.js to lib/ folder

### Icons not showing
→ Add any PNG files to icons/ folder (size doesn't matter for testing)

## Next Steps

- Read **README.md** for full documentation
- See **CHALLENGE-SUBMISSION.md** for feature details
- Check **DEVELOPER-GUIDE.md** if modifying code
- Review **INSTALLATION.md** for detailed setup

## Demo Ready Checklist

Before presenting to judges:
- [ ] All 3 libraries downloaded to lib/
- [ ] All 3 icon files in icons/
- [ ] Extension loads without errors
- [ ] Sample data processes successfully
- [ ] All 4 tabs display correctly
- [ ] Charts render properly
- [ ] AI Coach responds to questions

---

**Time to get started: 5 minutes**
**Time to wow the judges: Priceless** 😊
