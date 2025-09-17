# XSS in QR description preview

1. Start the dev server (`python3 -m http.server 8080`) and open the app in a browser.
2. Stay on the URL tab. Paste `<img src=x onerror=alert('xss')>` into the Description field.
3. Click `Generate QR Code`.

## Expected
The preview below the QR image should render the description as plain text, so no script executes.

## Actual
The preview renders the payload as plain text (thanks to `textContent` in `js/customization.js`), so no alert fires.
