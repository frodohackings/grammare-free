# Privacy Policy - Grammare Free

## Overview

Grammare Free is designed with privacy as a core principle. This document explains what data the extension collects, how it's used, and your rights regarding your data.

## Data Collection

### What We Collect

**We do not collect any personal data.**

The extension only stores:
- Your configuration settings (LanguageTool server URL, language preferences, site allowlists/blocklists)
- Per-site enable/disable preferences
- Disabled grammar rules

### What We Don't Collect

- **No text content**: Your text is never sent to our servers
- **No usage analytics**: We don't track which sites you visit or how you use the extension
- **No telemetry**: No performance or error data is collected
- **No personal information**: No names, emails, or other identifying information

## Data Processing

### Local Processing

All grammar checking happens on your configured LanguageTool server:
- Text is sent directly to your LanguageTool instance
- No intermediate servers are involved
- You control where your data goes

### Data Storage

Settings are stored locally using Chrome's sync storage:
- Data is encrypted in transit when syncing across devices
- You can disable sync in Chrome settings
- Data is stored on your devices and Google's servers (if sync is enabled)

## Third-Party Services

### LanguageTool

The extension connects to LanguageTool servers that you configure:
- **Default**: Local server at `localhost:8010`
- **Custom**: Any LanguageTool server you specify
- **Privacy**: Check LanguageTool's privacy policy for their data handling

### Chrome/Chromium

The extension uses Chrome's extension APIs:
- Storage API for settings
- Runtime API for communication
- Standard browser APIs for text processing

## Data Sharing

**We do not share any data with third parties.**

The only data transmission is:
- Text content to your configured LanguageTool server
- Settings sync through Chrome (if enabled)

## Your Rights

### Data Control

You have full control over your data:
- **Export settings**: Use the options page to export your configuration
- **Import settings**: Import configuration from other devices
- **Delete data**: Uninstall the extension to remove all data
- **Disable sync**: Turn off Chrome sync to prevent cloud storage

### Site Controls

You can control where the extension operates:
- **Per-site toggle**: Enable/disable for individual websites
- **Allowlist**: Only enable on specific domains
- **Blocklist**: Disable on specific domains

## Security

### Data Protection

- **No remote servers**: Extension doesn't connect to our servers
- **Local storage**: Settings stored locally on your device
- **Encrypted sync**: Chrome encrypts synced data
- **No tracking**: No tracking pixels or analytics

### Network Security

- **HTTPS support**: Use HTTPS LanguageTool servers for encrypted communication
- **Proxy support**: Respects corporate proxy settings
- **Certificate validation**: Standard browser certificate validation

## Enterprise Use

### Corporate Environments

The extension supports enterprise deployment:
- **Managed storage**: IT can configure settings via Chrome policy
- **Proxy support**: Works with corporate proxy servers
- **Domain controls**: IT can set allowlists/blocklists
- **No telemetry**: No data leaves the corporate network

### Compliance

The extension is designed to meet enterprise privacy requirements:
- **GDPR compliant**: No personal data collection
- **SOC 2 ready**: No third-party data sharing
- **HIPAA friendly**: All processing happens on your infrastructure

## Updates

### Privacy Changes

If we make changes to this privacy policy:
- We'll update this document
- Changes will be reflected in the extension version
- No retroactive changes to data handling

### Version History

- **v1.0.0**: Initial release with privacy-first design

## Contact

For privacy-related questions:
- **GitHub Issues**: Open an issue for technical questions
- **No email collection**: We don't collect email addresses
- **No support tracking**: Support requests are not tracked

## Technical Details

### Data Flow

1. **Text input**: User types in a text area
2. **Local processing**: Extension detects text changes
3. **Server request**: Text sent to configured LanguageTool server
4. **Response processing**: Grammar suggestions received and displayed
5. **Local storage**: No text content is stored

### Network Requests

The extension only makes requests to:
- Your configured LanguageTool server
- Chrome's sync storage (if enabled)
- No other external services

### Permissions

Required permissions and their use:
- **storage**: Store your settings locally
- **activeTab**: Access current tab for site controls
- **host_permissions**: Connect to LanguageTool servers

## Conclusion

Grammare Free is designed to be a privacy-respecting alternative to commercial grammar checking services. By keeping all processing local and giving you control over your data, we ensure your privacy is protected while providing powerful grammar checking capabilities.

**Your text, your server, your privacy.**
