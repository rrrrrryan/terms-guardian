# 🛡️ Terms Guardian

**Know what you're agreeing to.**

A Chrome browser extension that analyzes Terms & Conditions and Privacy Policies, flagging unusual clauses and privacy risks before you click "I Agree."

## Features

- **🔍 Automatic Detection** - Recognizes T&C and Privacy Policy pages automatically
- **📋 Clause Breakdown** - Parses legal text into discrete, analyzable clauses  
- **🚨 Risk Alerts** - Highlights concerning clauses with red/yellow/green indicators
- **💬 Plain English** - Translates legal jargon into understandable summaries
- **📊 Visual Summary** - Clean results page with risk scores and quick-scan layout

## Red Flags Detected

- 🔴 Data selling to third parties
- 🔴 Binding arbitration clauses
- 🔴 Class action waivers
- 🔴 Perpetual content licenses
- 🔴 No data deletion rights
- 🟡 Unilateral terms changes without notice
- 🟡 Arbitrary account termination
- 🟡 Advertising partner data sharing

## Installation

### Development/Testing

1. Clone or download this repository
2. Open Chrome and navigate to `chrome://extensions`
3. Enable "Developer mode" (toggle in top right)
4. Click "Load unpacked"
5. Select the `terms-guardian` folder
6. The extension icon should appear in your toolbar

### From Chrome Web Store

*Coming soon*

## Usage

1. Navigate to any Terms of Service or Privacy Policy page
2. The extension automatically detects and analyzes the page
3. Click the 🛡️ icon to see a quick summary
4. Click "View Full Analysis" for the detailed breakdown

You can also manually trigger analysis on any page by clicking the extension icon and selecting "Analyze This Page."

## Project Structure

```
terms-guardian/
├── manifest.json          # Extension configuration (MV3)
├── background.js          # Service worker
├── content.js             # Page detection & text analysis
├── popup/
│   ├── popup.html         # Toolbar popup UI
│   └── popup.js           # Popup logic
├── results/
│   ├── results.html       # Full analysis page
│   ├── results.css        # Styling
│   └── results.js         # Results page logic
├── icons/                  # Extension icons
└── test-docs/             # Sample T&C for testing
```

## How It Works

1. **Detection**: Content script monitors page URLs and titles for legal document patterns (`/terms`, `/privacy`, etc.)

2. **Extraction**: Text is extracted from the page, cleaned of navigation/footer elements

3. **Parsing**: Document is split into discrete clauses using section headers and numbering patterns

4. **Classification**: Each clause is categorized (data collection, arbitration, content license, etc.)

5. **Risk Assessment**: Pattern matching identifies red flags and concerning language

6. **Rendering**: Results displayed with emoji indicators and plain English summaries

## Development

### Testing Locally

1. Load the extension in Chrome (Developer mode)
2. Open `test-docs/sample-tos.html` in your browser
3. Click the extension icon to see the analysis

### Adding New Patterns

Edit the `RED_FLAGS` and `CLAUSE_PATTERNS` objects in `content.js`:

```javascript
const RED_FLAGS = [
  {
    pattern: /your-regex-here/i,
    title: 'Display Title',
    description: 'Plain English explanation',
    severity: 'high' // or 'medium', 'low'
  },
  // ...
];
```

## Roadmap

- [ ] Firefox extension support
- [ ] Inline page highlighting
- [ ] LLM-powered analysis option
- [ ] User feedback/reporting
- [ ] Corpus of baseline terms for statistical comparison
- [ ] Multi-language support

## Privacy

Terms Guardian runs entirely in your browser. **No data is sent to external servers.** All analysis happens locally on your device.

## Disclaimer

This extension provides informational analysis only and is not legal advice. Always read important legal documents carefully and consult a lawyer if you have concerns.

## License

MIT License - see LICENSE file for details.

---

Built with 🛡️ by the Terms Guardian team
