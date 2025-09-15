# Installation Guide - Grammare Free

## Quick Start

### 1. Start LanguageTool Server

```bash
docker run -d --name lt -p 8010:8010 ghcr.io/languagetool-org/languagetool:stable
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Build Extension

```bash
npm run build
```

### 4. Load in Chrome/Arc

1. Open Chrome or Arc browser
2. Navigate to `chrome://extensions`
3. Enable "Developer mode" (toggle in top right)
4. Click "Load unpacked"
5. Select the `dist/` folder from this project

### 5. Configure Extension

1. Click the Grammare Free extension icon in the toolbar
2. Click "Options" to open the settings page
3. Set your LanguageTool URL (default: `http://localhost:8010`)
4. Select your preferred language (en-GB, en-US, or auto)
5. Click "Test Connection" to verify everything works
6. Click "Save Settings"

### 6. Test the Extension

1. Open any website with a text area (e.g., Gmail compose, Twitter, etc.)
2. Type some text with grammar errors (e.g., "He go to the store yesterday.")
3. You should see red underlines on grammar errors
4. Click on an underline to see suggestions
5. Click on a suggestion to apply it

## Troubleshooting

### No Underlines Appearing

1. Check if the site is enabled in the extension popup
2. Verify LanguageTool server is running: `docker ps`
3. Test connection in the options page
4. Check browser console for errors

### Connection Errors

1. Ensure LanguageTool container is running
2. Check if port 8010 is accessible
3. Try accessing `http://localhost:8010/v2/languages` in your browser
4. Check firewall settings

### Mixed Content Warnings

If you see mixed content warnings:
1. Use HTTPS for your LanguageTool server
2. Or add an exception in your browser
3. Or use a reverse proxy with SSL

## Development

### Watch Mode

For development, use watch mode to automatically rebuild on changes:

```bash
npm run watch
```

### Version Management

To bump the version:

```bash
npm run version [patch|minor|major]
```

### Creating Distribution

To create a zip file for distribution:

```bash
npm run zip
```

## Production Icons

The current icons are placeholders. For production:

1. Use the SVG template in `public/icons/icon.svg`
2. Convert to PNG using ImageMagick:
   ```bash
   convert public/icons/icon.svg -resize 16x16 public/icons/16.png
   convert public/icons/icon.svg -resize 32x32 public/icons/32.png
   convert public/icons/icon.svg -resize 48x48 public/icons/48.png
   convert public/icons/icon.svg -resize 128x128 public/icons/128.png
   ```
3. Or use an online SVG to PNG converter

## Enterprise Deployment

For enterprise environments:

1. Configure LanguageTool server with authentication
2. Set up corporate proxy if needed
3. Use Chrome Enterprise policies to deploy
4. Configure allowlists/blocklists for corporate domains

## Support

- Check the [README.md](README.md) for detailed documentation
- Review [PRIVACY.md](PRIVACY.md) for privacy information
- Open an issue on GitHub for bugs or feature requests
