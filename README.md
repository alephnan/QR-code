# QR Code Generator

A modern, responsive QR Code Generator web application built with vanilla HTML, CSS, and JavaScript. Generate QR codes for URLs and contact information with extensive customization options.

## Features

### 🔗 URL QR Codes
- Generate QR codes from any URL
- Automatic URL validation and protocol correction
- Optional descriptions for context

### 👤 Contact QR Codes (vCard)
- Generate vCard format QR codes with contact information
- Support for name, phone, email, organization, address, and website
- Compact vCard 3.0 format for optimal QR code size

### 🎨 Appearance Customization
- Customizable QR code colors (foreground/background)
- Adjustable text colors and sizes
- Variable corner radius for rounded edges
- Custom frame colors
- Live preview of changes

### 📱 Export Options
- Download as PNG with custom filename generation
- Copy to clipboard functionality
- High-quality export with proper padding and descriptions

### 📱 Responsive Design
- Mobile-friendly interface
- Touch-optimized controls
- Adaptive layout for all screen sizes

## Project Structure

```
qr-generator/
├── index.html              # Main HTML structure
├── css/
│   ├── main.css           # Base styles, layout, animations
│   ├── components.css     # Component-specific styles
│   └── responsive.css     # Mobile and responsive styles
├── js/
│   ├── app.js            # Main application coordinator
│   ├── qr-generator.js   # QR code generation and export
│   ├── tabs.js           # Tab switching functionality
│   ├── customization.js  # Appearance controls
│   └── validation.js     # Input validation and vCard generation
└── README.md             # This documentation
```

## Architecture

### Modular Design
The application follows a modular ES6 architecture with clear separation of concerns:

- **app.js**: Main application coordinator that initializes and manages all other modules
- **qr-generator.js**: Handles QR code generation, canvas export, and file operations
- **tabs.js**: Manages tab switching between URL and contact forms
- **customization.js**: Controls appearance settings and live preview updates
- **validation.js**: Input validation, URL correction, and vCard generation

### CSS Organization
- **main.css**: Core styling, animations, layout grids, and theming
- **components.css**: Component-specific styles for buttons, inputs, containers
- **responsive.css**: Media queries and mobile-specific adaptations

## Getting Started

### Prerequisites
- Modern web browser with ES6 module support
- Local web server (for ES6 module loading)

### Installation & Usage

1. **Clone or download the project files**
2. **Start a local web server** (required for ES6 modules):
   ```bash
   # Using Python 3
   python3 -m http.server 8000
   
   # Using Node.js
   npx serve .
   
   # Using PHP
   php -S localhost:8000
   ```
3. **Open your browser** and navigate to `http://localhost:8000`

### Direct File Access
While the application can open directly in browsers that support ES6 modules from file:// URLs, a local server is recommended for the best experience.

## Usage Guide

### Generating URL QR Codes
1. Select the "URL" tab (default)
2. Enter the URL (protocol will be added automatically if missing)
3. Optionally add a description
4. Click "Generate QR Code"
5. Use Download or Copy buttons to export

### Generating Contact QR Codes
1. Select the "Contact" tab
2. Fill in contact information (name is required)
3. Click "Generate QR Code"
4. The generated QR code will contain vCard data

### Customization
1. Click "Customize Appearance" to expand options
2. Adjust colors using the color pickers
3. Modify text size and weight
4. Set corner radius for rounded edges
5. Changes apply immediately to existing QR codes

### Export Options
- **Download**: Saves as PNG with descriptive filename
- **Copy**: Copies image to clipboard (modern browsers only)
- **Filename Format**: `qrcode-[type]-[identifier]-[customizations].png`

## Technical Details

### QR Code Generation
- Uses QRCode.js library (CDN: qrcodejs/1.0.0)
- Automatic error correction level optimization
- 256x256 pixel output with high error correction when possible
- Support for large data with automatic error correction adjustment

### Browser Compatibility
- **Modern Browsers**: Full functionality with ES6 modules
- **Mobile Browsers**: Responsive design with touch optimization
- **Clipboard API**: Available in HTTPS contexts and modern browsers

### Performance Considerations
- Lazy loading of QR generation for smooth UI
- Efficient canvas-based export system
- Minimal external dependencies (only QRCode.js)

## Development

### Code Style
- ES6+ features (modules, arrow functions, async/await)
- Camel case naming convention
- JSDoc comments for better documentation
- Modern CSS (Grid, Flexbox, CSS variables)

### File Organization
- Separation of concerns with distinct modules
- CSS organized by purpose (base, components, responsive)
- Clear import/export structure

### Extending the Application
- Add new QR code types by extending ValidationManager
- Create new themes by modifying CSS variables
- Add export formats by extending QRGenerator

## Testing

A comparison test page is available at `test-comparison.html` to verify the refactored version works identically to the original single-file version.

### Manual Testing Checklist
- [ ] URL QR generation (with/without protocol)
- [ ] Contact QR generation (various field combinations)
- [ ] All customization options
- [ ] Download functionality
- [ ] Clipboard copy functionality
- [ ] Tab switching
- [ ] Mobile responsive behavior
- [ ] Error handling and validation

## Contributing

When contributing to this project:

1. Follow the existing code style and architecture
2. Test on multiple browsers and devices
3. Ensure all functionality works with and without customizations
4. Update documentation for any new features

## License

This project is open source. Feel free to use, modify, and distribute according to your needs.

## Acknowledgments

- QRCode.js library for QR code generation
- Modern web standards for module system and responsive design
- CSS Grid and Flexbox for layout management