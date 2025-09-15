# Changelog

All notable changes to Grammare Free will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2024-01-01

### Added
- Initial release of Grammare Free extension
- Always-on grammar checking for textarea and contenteditable elements
- LanguageTool server integration with configurable URL and authentication
- Per-site enable/disable controls with allowlist/blocklist support
- Red underline rendering with precise text positioning using mirror system
- Interactive tooltips with grammar suggestions and rule management
- Keyboard navigation support (Alt+., Alt+,, Alt+/)
- Accessibility features with screen reader support
- Shadow DOM support for modern web applications
- Enterprise features including work mode and proxy support
- Settings import/export functionality
- Health monitoring with automatic retry and exponential backoff
- Privacy-first design with no telemetry or third-party data collection

### Technical Features
- Manifest V3 compliance
- TypeScript with strict mode
- esbuild for fast bundling and minification
- Chrome storage sync for cross-device settings
- Debounced text checking with request cancellation
- Multi-line text support with client rect calculation
- Rule-based filtering with per-site disabled rules
- Mixed content detection and warnings
- Extension lifecycle management

### Security
- No eval() usage or inline scripts
- CSP-safe HTML rendering
- Masked authentication values in UI
- Sanitized tooltip content
- Automatic exclusion of password fields and sensitive inputs

### Performance
- Efficient editor detection with MutationObserver
- Request queuing and cancellation
- Minimal DOM manipulation
- Optimized rendering with CSS transforms
- Lazy loading of non-critical features
