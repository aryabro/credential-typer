# Credential Typer

Chrome extension that fills username/email and password fields on signup and login forms. Useful when creating many accounts with the same credentials (e.g. job applications).

## Features

- Store multiple credential sets locally
- Auto-detects username, email, and password fields
- Fills confirm/retype email and confirm password fields
- Credentials stay in `chrome.storage.local` (not synced, not sent anywhere)

## Install

1. Open `chrome://extensions/`
2. Enable **Developer mode**
3. Click **Load unpacked** and select this folder

## Usage

1. Open the extension popup and add a credential set (name, username/email, password)
2. Go to a page with a registration or login form
3. Open the popup and click **Fill Credentials**

## How it works

The content script scans the page for email/username inputs (including confirm/retype variants) and all password inputs, then types the saved values into them.

## Project layout

```
├── manifest.json
├── popup/          # Popup UI and credential storage
├── content/        # Field detection and filling
└── icons/
```

## Security

- Stored only in local browser storage
- Not synced to your Google account
- No external network requests
- Fills only when you click the button in the popup

## Troubleshooting

**No form fields found** — Make sure the form is visible, then refresh and try again.

**Failed to fill** — Refresh the page so the content script can load. Pages like `chrome://` cannot be filled.

## License

MIT
