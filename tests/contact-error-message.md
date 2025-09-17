# Contact error message persists until next generate

1. Open the Contact tab.
2. Fill `Full Name` with `Jane Doe` so base validation passes.
3. Enter `notaurl` in the Website field.
4. Click `Generate QR Code`.
5. The "Please enter a valid website URL" message appears under the name field.
6. Correct the website to `example.com`.

## Expected
As soon as the Website field changes, the error message should hide, matching how the URL tab behaves.

## Actual
`js/app.js` only hides `contactErrorMessage` on `input` events from `#contactName`, so the website-specific error survives while editing other fields and only disappears after clicking Generate again.
