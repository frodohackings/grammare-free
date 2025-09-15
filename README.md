# Grammare Free

A production-ready Chrome/Arc (Chromium) MV3 extension that provides always-on grammar, spell, and style suggestions in any `<textarea>` or `[contenteditable]` using a LanguageTool server.

## Features

- **Always-on grammar checking** in text areas and contenteditable elements
- **Privacy-first**: No third-party telemetry, no Grammarly APIs
- **Enterprise-friendly**: Per-site controls, proxy/TLS support, configurable LT URL and auth
- **Reliable**: Low-latency checks with graceful offline handling
- **Accessible**: Full keyboard navigation and screen reader support
- **Shadow DOM support**: Works with modern web applications

## Quick Start

### 1. Start LanguageTool Server

```bash
docker run -d --name lt -p 8010:8010 ghcr.io/languagetool-org/languagetool:stable
```

### 2. Install Extension

1. Clone this repository
2. Run `npm install`
3. Run `npm run build`
4. In Chrome/Arc: `chrome://extensions` → Developer Mode → "Load unpacked" → select `dist/` folder

### 3. Configure

1. Click the extension icon and select "Options"
2. Set your LanguageTool URL (default: `http://localhost:8010`)
3. Select your preferred language
4. Test the connection

## Usage

### Basic Usage

Once installed and configured, the extension automatically detects text areas and contenteditable elements on web pages and provides grammar suggestions with red underlines.

- **Click** on an underline to see suggestions
- **Apply** suggestions by clicking on them
- **Ignore** suggestions with "Ignore once" or "Disable rule"

### Keyboard Shortcuts

- `Alt + .` - Navigate to next suggestion
- `Alt + ,` - Navigate to previous suggestion  
- `Alt + /` - Apply first suggestion
- `Escape` - Close tooltip

### Per-Site Controls

Use the extension popup to:
- Enable/disable grammar checking for specific sites
- View engine status (Healthy/Degraded/Offline)
- Quick access to options

## Configuration

### LanguageTool Server

The extension connects to a LanguageTool server for grammar checking. You can:

- Use the default local server (`http://localhost:8010`)
- Configure a custom server URL
- Add authentication headers
- Use HTTPS with self-signed certificates

### Site Controls

- **Allowlist**: Only enable on specific domains (e.g., `*.company.com`)
- **Blocklist**: Disable on specific domains (e.g., `mail.company.com`)
- **Per-site toggle**: Enable/disable for individual sites

### Enterprise Features

- **Work mode**: Default allowlist for corporate domains
- **Proxy support**: Respects corporate proxy/PAC settings
- **Managed storage**: Supports enterprise policy configuration

## Privacy

This extension is designed with privacy in mind:

- **No telemetry**: No data is sent to third-party services
- **Local processing**: All grammar checking happens on your configured LanguageTool server
- **No Grammarly APIs**: Completely independent of Grammarly services
- **Local storage**: Settings are stored locally using Chrome's sync storage

See [PRIVACY.md](PRIVACY.md) for detailed privacy information.

## Development

### Building

```bash
# Install dependencies
npm install

# Build for production
npm run build

# Build in watch mode
npm run watch

# Create distribution zip
npm run zip
```

### Project Structure

```
/
├── manifest.json          # Extension manifest
├── src/
│   ├── background.ts      # Service worker
│   ├── content.ts         # Content script
│   ├── popup.html/ts      # Extension popup
│   ├── options.html/ts    # Options page
│   ├── inject.css         # Content script styles
│   └── lib/               # Core libraries
│       ├── editors.ts     # Editor detection
│       ├── mirrors.ts     # Text positioning
│       ├── overlay.ts     # UI rendering
│       ├── storage.ts     # Settings management
│       ├── lt.ts          # LanguageTool client
│       └── a11y.ts        # Accessibility
├── types/
│   └── languagetool.ts    # TypeScript definitions
├── public/
│   └── icons/             # Extension icons
└── scripts/
    ├── esbuild.mjs        # Build configuration
    └── version.mjs        # Version management
```

### Testing

The extension includes manual acceptance tests:

1. **Basic functionality**: Type "He go to the store yesterday." → should underline "go" with suggestion "went"
2. **Site controls**: Toggle site off → no checks, underlines cleared
3. **Offline handling**: Kill LT container → badge red, no console spam
4. **Rule management**: Disable spelling rules → spelling underlines stop
5. **Long text**: Text >20k chars → shows "too long" badge
6. **Contenteditable**: Works in rich text editors
7. **Shadow DOM**: Works in modern web apps

## Troubleshooting

### Badge Colors

- **Green**: LanguageTool server is healthy
- **Yellow**: Server is responding but with errors (degraded)
- **Red**: Server is offline or unreachable

### Common Issues

1. **No underlines appearing**: Check if the site is enabled in popup
2. **Connection errors**: Verify LanguageTool server is running and accessible
3. **Mixed content warnings**: Use HTTPS for LanguageTool server or add exception
4. **Shadow DOM not working**: Some apps use closed shadow roots (documented limitation)

### Health Monitoring

The extension automatically monitors LanguageTool server health:
- Pings `/v2/languages` every 30 seconds
- Updates badge color based on response
- Handles network errors gracefully

## Limitations

- **Closed Shadow DOM**: Cannot access closed shadow roots (security limitation)
- **Extension pages**: Disabled on `chrome://`, `about:`, and extension pages
- **Password fields**: Automatically excluded for security
- **Text length**: Limited to 20,000 characters per request

## License

MIT License - see [LICENSE](LICENSE) file for details.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## Support

For issues and questions:
1. Check the troubleshooting section
2. Review the [CHANGELOG.md](CHANGELOG.md)
3. Open an issue on GitHub
