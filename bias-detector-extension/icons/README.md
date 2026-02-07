# Icon Generation Instructions

## Quick Method: Use Online Converter

1. Go to: https://convertio.co/svg-png/
2. Upload the `icon.svg` file from this folder
3. Download and create three versions:
   - Resize to 16x16 and save as `icon16.png`
   - Resize to 48x48 and save as `icon48.png`
   - Resize to 128x128 and save as `icon128.png`
4. Place all three PNG files in this `icons/` folder

## Alternative: Use ImageMagick (Command Line)

If you have ImageMagick installed:

```bash
# From the icons/ directory
convert icon.svg -resize 16x16 icon16.png
convert icon.svg -resize 48x48 icon48.png
convert icon.svg -resize 128x128 icon128.png
```

## Alternative: Use Any PNG Images

For testing purposes, you can use any PNG images:
1. Find or create simple PNG images
2. Resize them to 16x16, 48x48, and 128x128
3. Name them appropriately
4. The extension will work with any valid PNG files

## Quick Placeholder Method

Copy any existing small image three times and rename:
```bash
cp any-image.png icon16.png
cp any-image.png icon48.png
cp any-image.png icon128.png
```

The extension will function normally even with mismatched sizes (Chrome will auto-resize), though properly sized icons look better.
