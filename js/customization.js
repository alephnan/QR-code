/**
 * Appearance Customization Controls
 */

export class CustomizationManager {
    constructor(app) {
        this.app = app;
        this.settings = {
            // Basic settings
            qrColorDark: '#000000',
            qrColorLight: '#ffffff',
            descriptionColor: '#1a1b23',
            frameColor: '#ffffff',
            descriptionSize: 18,
            descriptionWeight: 'bold',
            cornerRadius: 0,
            
            // Gradient settings
            fillType: 'solid',
            gradientType: 'linear',
            gradientColor1: '#3b82f6',
            gradientColor2: '#1d4ed8',
            gradientAngle: 45,
            
            // Logo settings
            logoImage: null,
            logoSize: 20,
            logoFrame: 'none',
            logoFrameColor: '#ffffff',
            logoFrameSize: 32,
            
            // Border settings
            borderStyle: 'none',
            borderColor: '#3b82f6',
            borderWidth: 3
        };
        
        // Add debounce timer for rapid changes
        this.debounceTimer = null;
        this.debounceDelay = 500; // ms - smooth delay for real-time updates
        this.isRegeneratingIndicator = false;
        
        this.currentTab = 'basic';
        
        this.init();
    }

    init() {
        this.setupEventListeners();
        
        // Initialize UI state after a short delay to ensure DOM is ready
        setTimeout(() => {
            this.initializeUIState();
        }, 50);
    }

    setupEventListeners() {
        // Customization tab navigation
        this.setupTabNavigation();
        
        // Basic tab event listeners
        this.setupBasicTabListeners();
        
        // Patterns tab event listeners
        this.setupPatternsTabListeners();
        
        // Logo tab event listeners
        this.setupLogoTabListeners();
        
        // Border event listeners (moved from shapes to basic)
        this.setupBorderListeners();
    }
    
    setupTabNavigation() {
        const tabButtons = document.querySelectorAll('.customization-tab-button');
        tabButtons.forEach(button => {
            button.addEventListener('click', () => {
                const tabName = button.dataset.customTab;
                this.switchTab(tabName);
            });
        });
    }
    
    setupBasicTabListeners() {
        // Color input event listeners
        document.getElementById('qrColorDark').addEventListener('change', () => {
            this.updateColorPreview('qrColorDark');
        });
        
        document.getElementById('qrColorLight').addEventListener('change', () => {
            this.updateColorPreview('qrColorLight');
        });
        
        document.getElementById('descriptionColor').addEventListener('change', () => {
            this.updateColorPreview('descriptionColor');
        });
        
        document.getElementById('frameColor').addEventListener('change', () => {
            this.updateColorPreview('frameColor');
        });

        // Text size slider event listener
        document.getElementById('descriptionSize').addEventListener('input', () => {
            this.updateTextSize();
        });
        
        document.getElementById('descriptionWeight').addEventListener('change', () => {
            this.updateCustomization();
        });

        // Range input event listener
        document.getElementById('cornerRadius').addEventListener('input', () => {
            this.updateCornerRadius();
        });
    }
    
    setupPatternsTabListeners() {
        // Fill type selector
        document.getElementById('fillType').addEventListener('change', (e) => {
            this.settings.fillType = e.target.value;
            this.updateFillTypeControls();
            this.autoRegenerateIfNeeded();
        });
        
        // Gradient controls
        document.getElementById('gradientType').addEventListener('change', (e) => {
            this.settings.gradientType = e.target.value;
            this.autoRegenerateIfNeeded();
        });
        
        document.getElementById('gradientColor1').addEventListener('change', () => {
            this.updateColorPreview('gradientColor1');
        });
        
        document.getElementById('gradientColor2').addEventListener('change', () => {
            this.updateColorPreview('gradientColor2');
        });
        
        document.getElementById('gradientAngle').addEventListener('input', (e) => {
            this.settings.gradientAngle = parseInt(e.target.value);
            document.getElementById('gradientAngleValue').textContent = this.settings.gradientAngle + '°';
            this.autoRegenerateIfNeeded();
        });
        
        
        // Gradient presets
        document.querySelectorAll('.gradient-preset').forEach(preset => {
            preset.addEventListener('click', () => {
                this.applyGradientPreset(preset.dataset.preset);
            });
        });
    }
    
    setupLogoTabListeners() {
        const uploadArea = document.getElementById('logoUploadArea');
        const fileInput = document.getElementById('logoUpload');
        const logoPreview = document.getElementById('logoPreview');
        const removeButton = document.getElementById('removeLogo');
        
        // File upload handling
        uploadArea.addEventListener('click', () => fileInput.click());
        fileInput.addEventListener('change', (e) => this.handleLogoUpload(e.target.files[0]));
        
        // Drag and drop
        uploadArea.addEventListener('dragover', (e) => {
            e.preventDefault();
            uploadArea.classList.add('dragover');
        });
        
        uploadArea.addEventListener('dragleave', () => {
            uploadArea.classList.remove('dragover');
        });
        
        uploadArea.addEventListener('drop', (e) => {
            e.preventDefault();
            uploadArea.classList.remove('dragover');
            this.handleLogoUpload(e.dataTransfer.files[0]);
        });
        
        // Logo controls
        document.getElementById('logoSize').addEventListener('input', (e) => {
            this.settings.logoSize = parseInt(e.target.value);
            document.getElementById('logoSizeValue').textContent = this.settings.logoSize + '%';
            this.autoRegenerateIfNeeded();
        });
        
        document.getElementById('logoFrame').addEventListener('change', (e) => {
            this.settings.logoFrame = e.target.value;
            this.updateLogoFrameControls();
            this.autoRegenerateIfNeeded();
        });
        
        document.getElementById('logoFrameColor').addEventListener('change', () => {
            this.updateColorPreview('logoFrameColor');
        });
        
        document.getElementById('logoFrameSize').addEventListener('input', (e) => {
            this.settings.logoFrameSize = parseInt(e.target.value);
            document.getElementById('logoFrameSizeValue').textContent = this.settings.logoFrameSize + 'px';
            this.autoRegenerateIfNeeded();
        });
        
        removeButton.addEventListener('click', () => {
            this.removeLogo();
        });
        
        // Icon library
        document.querySelectorAll('.icon-option').forEach(icon => {
            icon.addEventListener('click', () => {
                const svgElement = icon.querySelector('svg');
                if (svgElement) {
                    this.selectIcon(icon.dataset.icon, svgElement);
                } else {
                    this.selectIcon(icon.dataset.icon, icon.textContent);
                }
            });
        });
    }
    
    setupBorderListeners() {
        // Border controls (moved from shapes tab to basic tab)
        document.getElementById('borderStyle').addEventListener('change', (e) => {
            this.settings.borderStyle = e.target.value;
            this.updateBorderControls();
            this.autoRegenerateIfNeeded();
        });
        
        document.getElementById('borderColor').addEventListener('change', () => {
            this.updateColorPreview('borderColor');
        });
        
        document.getElementById('borderWidth').addEventListener('input', (e) => {
            this.settings.borderWidth = parseInt(e.target.value);
            document.getElementById('borderWidthValue').textContent = this.settings.borderWidth + 'px';
            this.autoRegenerateIfNeeded();
        });
    }

    /**
     * Toggle customization section visibility
     */
    toggle() {
        const section = document.getElementById('customizationSection');
        section.classList.toggle('expanded');
    }
    
    /**
     * Switch between customization tabs
     */
    switchTab(tabName) {
        this.currentTab = tabName;
        
        // Update tab buttons
        document.querySelectorAll('.customization-tab-button').forEach(button => {
            button.classList.remove('active');
            if (button.dataset.customTab === tabName) {
                button.classList.add('active');
            }
        });
        
        // Update tab panels
        document.querySelectorAll('.customization-tab-panel').forEach(panel => {
            panel.classList.remove('active');
            if (panel.dataset.customPanel === tabName) {
                panel.classList.add('active');
            }
        });
    }
    
    /**
     * Update fill type controls visibility
     */
    updateFillTypeControls() {
        const fillType = this.settings.fillType;
        
        // Hide all controls first
        document.getElementById('gradientControls').style.display = 'none';
        document.getElementById('gradientColor1Group').style.display = 'none';
        document.getElementById('gradientColor2Group').style.display = 'none';
        document.getElementById('gradientAngleGroup').style.display = 'none';
        document.getElementById('gradientPresetsGroup').style.display = 'none';
        
        // Show relevant controls
        if (fillType === 'gradient') {
            document.getElementById('gradientControls').style.display = 'block';
            document.getElementById('gradientColor1Group').style.display = 'block';
            document.getElementById('gradientColor2Group').style.display = 'block';
            document.getElementById('gradientPresetsGroup').style.display = 'block';
            
            if (this.settings.gradientType === 'linear') {
                document.getElementById('gradientAngleGroup').style.display = 'block';
            }
        }
    }
    
    /**
     * Apply gradient preset
     */
    applyGradientPreset(presetName) {
        const presets = {
            sunset: { color1: '#ff6b6b', color2: '#feca57' },
            ocean: { color1: '#667eea', color2: '#764ba2' },
            neon: { color1: '#00f2fe', color2: '#4facfe' },
            purple: { color1: '#a855f7', color2: '#ec4899' }
        };
        
        if (presets[presetName]) {
            this.settings.gradientColor1 = presets[presetName].color1;
            this.settings.gradientColor2 = presets[presetName].color2;
            
            // Update UI
            document.getElementById('gradientColor1').value = this.settings.gradientColor1;
            document.getElementById('gradientColor2').value = this.settings.gradientColor2;
            this.updateColorPreviewOnly('gradientColor1');
            this.updateColorPreviewOnly('gradientColor2');
            
            // Set fill type to gradient
            this.settings.fillType = 'gradient';
            document.getElementById('fillType').value = 'gradient';
            this.updateFillTypeControls();
            
            this.autoRegenerateIfNeeded();
        }
    }
    
    /**
     * Handle logo file upload
     */
    handleLogoUpload(file) {
        if (!file) return;
        
        // Validate file
        if (!file.type.startsWith('image/')) {
            alert('Please upload an image file (PNG, JPG, SVG)');
            return;
        }
        
        if (file.size > 2 * 1024 * 1024) { // 2MB limit
            alert('File size must be less than 2MB');
            return;
        }
        
        const reader = new FileReader();
        reader.onload = (e) => {
            this.settings.logoImage = e.target.result;
            this.showLogoPreview(e.target.result);
            this.autoRegenerateIfNeeded();
        };
        reader.readAsDataURL(file);
    }
    
    /**
     * Show logo preview
     */
    showLogoPreview(imageSrc) {
        const uploadArea = document.getElementById('logoUploadArea');
        const preview = document.getElementById('logoPreview');
        const previewImg = document.getElementById('logoPreviewImg');
        
        previewImg.src = imageSrc;
        uploadArea.style.display = 'none';
        preview.style.display = 'flex';
    }
    
    /**
     * Remove uploaded logo
     */
    removeLogo() {
        this.settings.logoImage = null;
        
        const uploadArea = document.getElementById('logoUploadArea');
        const preview = document.getElementById('logoPreview');
        
        if (uploadArea && preview) {
            uploadArea.style.display = 'block';
            preview.style.display = 'none';
        }
        
        // Clear icon selection
        document.querySelectorAll('.icon-option').forEach(icon => {
            icon.classList.remove('active');
        });
        
        this.autoRegenerateIfNeeded();
    }
    
    /**
     * Select icon from library
     */
    selectIcon(iconType, iconSource) {
        // Check if iconSource is an SVG element
        if (iconSource instanceof SVGElement) {
            // Handle SVG element
            this.selectIconFromSVG(iconType, iconSource);
        } else if (typeof iconSource === 'string' && iconSource.startsWith('http')) {
            // Handle image URL (legacy)
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.onload = () => {
                const canvas = document.createElement('canvas');
                const ctx = canvas.getContext('2d');
                canvas.width = 64;
                canvas.height = 64;
                
                // Keep transparent background - no fill needed
                // This allows the icon to blend seamlessly with QR codes
                
                // Draw the favicon centered
                const size = 48;
                const x = (64 - size) / 2;
                const y = (64 - size) / 2;
                ctx.drawImage(img, x, y, size, size);
                
                this.settings.logoImage = canvas.toDataURL();
                this.showLogoPreview(this.settings.logoImage);
                this.autoRegenerateIfNeeded();
            };
            img.onerror = () => {
                console.warn('Failed to load favicon, falling back to text');
                this.selectIconFallback(iconType, iconSource);
            };
            img.src = iconSource;
        } else {
            // Handle text/emoji (fallback)
            this.selectIconFallback(iconType, iconSource);
        }
        
        // Update selection
        document.querySelectorAll('.icon-option').forEach(icon => {
            icon.classList.remove('active');
            if (icon.dataset.icon === iconType) {
                icon.classList.add('active');
            }
        });
    }
    
    /**
     * Convert SVG element to canvas logo
     */
    selectIconFromSVG(iconType, svgElement) {
        // Clone the SVG element to avoid modifying the original
        const svgClone = svgElement.cloneNode(true);
        
        // Set a white fill color for better visibility on QR codes
        svgClone.setAttribute('fill', '#000000');
        svgClone.setAttribute('width', '48');
        svgClone.setAttribute('height', '48');
        
        // Serialize the SVG to string
        const svgData = new XMLSerializer().serializeToString(svgClone);
        const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
        const svgUrl = URL.createObjectURL(svgBlob);
        
        // Create image from SVG
        const img = new Image();
        img.onload = () => {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            canvas.width = 64;
            canvas.height = 64;
            
            // Keep transparent background - no fill needed
            // This allows the icon to blend seamlessly with QR codes
            
            // Draw the SVG centered
            const size = 48;
            const x = (64 - size) / 2;
            const y = (64 - size) / 2;
            ctx.drawImage(img, x, y, size, size);
            
            this.settings.logoImage = canvas.toDataURL();
            this.showLogoPreview(this.settings.logoImage);
            this.autoRegenerateIfNeeded();
            
            // Clean up the blob URL
            URL.revokeObjectURL(svgUrl);
        };
        img.onerror = () => {
            console.warn('Failed to load SVG, falling back to text');
            this.selectIconFallback(iconType, iconType.charAt(0).toUpperCase());
            URL.revokeObjectURL(svgUrl);
        };
        img.src = svgUrl;
    }
    
    /**
     * Fallback method for text/emoji icons
     */
    selectIconFallback(iconType, iconText) {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        canvas.width = 64;
        canvas.height = 64;
        
        ctx.font = '48px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(iconText, 32, 32);
        
        this.settings.logoImage = canvas.toDataURL();
        this.showLogoPreview(this.settings.logoImage);
        this.autoRegenerateIfNeeded();
    }
    
    /**
     * Update logo frame controls
     */
    updateLogoFrameControls() {
        const frameType = this.settings.logoFrame;
        const frameColorGroup = document.getElementById('logoFrameColorGroup');
        const frameSizeGroup = document.getElementById('logoFrameSizeGroup');
        
        if (frameType === 'none') {
            frameColorGroup.style.display = 'none';
            frameSizeGroup.style.display = 'none';
        } else {
            frameColorGroup.style.display = 'block';
            frameSizeGroup.style.display = 'block';
        }
    }
    
    
    /**
     * Update border controls
     */
    updateBorderControls() {
        const borderStyle = this.settings.borderStyle;
        const colorGroup = document.getElementById('borderColorGroup');
        const widthGroup = document.getElementById('borderWidthGroup');
        
        if (borderStyle === 'none') {
            colorGroup.style.display = 'none';
            widthGroup.style.display = 'none';
        } else {
            colorGroup.style.display = 'block';
            widthGroup.style.display = 'block';
        }
    }

    /**
     * Update color preview and settings
     * @param {string} inputId - ID of the color input
     */
    updateColorPreview(inputId) {
        const input = document.getElementById(inputId);
        const preview = document.getElementById(inputId + 'Preview');
        
        preview.style.background = input.value;
        this.settings[inputId] = input.value;
        
        // Handle different types of customization changes
        const currentQRData = this.app.getCurrentQRData();
        if (currentQRData) {
            if (inputId === 'qrColorDark' || inputId === 'qrColorLight' || 
                inputId === 'gradientColor1' || inputId === 'gradientColor2' ||
                inputId === 'borderColor' || inputId === 'logoFrameColor') {
                // Regenerate for color changes that affect QR appearance
                this.autoRegenerateIfNeeded();
            } else {
                // For description and frame colors, just update the preview immediately
                this.updateQRPreview();
            }
        }
    }

    /**
     * Debounced QR regeneration with visual feedback
     */
    debouncedRegenerate() {
        // Clear any existing timer
        if (this.debounceTimer) {
            clearTimeout(this.debounceTimer);
        }
        
        // Show subtle loading indicator
        this.showRegeneratingIndicator();
        
        this.debounceTimer = setTimeout(() => {
            const currentQRData = this.app.getCurrentQRData();
            if (currentQRData && !this.app.qrGenerator.isRegenerating && !this.app.qrGenerator.isGenerating) {
                this.app.qrGenerator.regenerate();
            }
            this.debounceTimer = null;
            
            // Hide loading indicator after a short delay
            setTimeout(() => {
                this.hideRegeneratingIndicator();
            }, 200);
        }, this.debounceDelay);
    }
    
    /**
     * Show subtle regeneration indicator
     */
    showRegeneratingIndicator() {
        if (this.isRegeneratingIndicator) return;
        
        this.isRegeneratingIndicator = true;
        const qrContainer = document.getElementById('qrContainer');
        if (qrContainer) {
            qrContainer.style.opacity = '0.7';
            qrContainer.style.transition = 'opacity 0.2s ease';
        }
    }
    
    /**
     * Hide regeneration indicator
     */
    hideRegeneratingIndicator() {
        if (!this.isRegeneratingIndicator) return;
        
        this.isRegeneratingIndicator = false;
        const qrContainer = document.getElementById('qrContainer');
        if (qrContainer) {
            qrContainer.style.opacity = '1';
            qrContainer.style.transition = 'opacity 0.2s ease';
        }
    }

    /**
     * Update color preview only (without triggering regeneration)
     * @param {string} inputId - ID of the color input
     */
    updateColorPreviewOnly(inputId) {
        const input = document.getElementById(inputId);
        const preview = document.getElementById(inputId + 'Preview');
        
        preview.style.background = input.value;
        this.settings[inputId] = input.value;
    }

    /**
     * Update text size with slider
     */
    updateTextSize() {
        const descriptionSizeInput = document.getElementById('descriptionSize');
        const descriptionSizeValue = document.getElementById('descriptionSizeValue');
        
        this.settings.descriptionSize = parseInt(descriptionSizeInput.value);
        descriptionSizeValue.textContent = this.settings.descriptionSize + 'px';
        
        // Update preview immediately
        this.updateQRPreview();
        
        // Auto-regenerate QR code if one exists
        this.autoRegenerateIfNeeded();
    }

    /**
     * Update text weight customization with auto-regeneration
     */
    updateCustomization() {
        this.settings.descriptionWeight = document.getElementById('descriptionWeight').value;
        
        // Update preview immediately
        this.updateQRPreview();
        
        // Auto-regenerate QR code if one exists
        this.autoRegenerateIfNeeded();
    }
    
    /**
     * Auto-regenerate QR code if one exists and not currently generating
     */
    autoRegenerateIfNeeded() {
        const currentQRData = this.app.getCurrentQRData();
        if (currentQRData && !this.app.qrGenerator.isGenerating && !this.app.qrGenerator.isRegenerating) {
            this.debouncedRegenerate();
        }
    }

    /**
     * Update corner radius setting
     */
    updateCornerRadius() {
        const cornerRadiusInput = document.getElementById('cornerRadius');
        const cornerRadiusValue = document.getElementById('cornerRadiusValue');
        
        this.settings.cornerRadius = parseInt(cornerRadiusInput.value);
        cornerRadiusValue.textContent = this.settings.cornerRadius + 'px';
        
        // Update preview immediately
        this.updateQRPreview();
        
        // Auto-regenerate for visual consistency
        this.autoRegenerateIfNeeded();
    }

    /**
     * Reset all customization to defaults
     */
    reset() {
        this.settings = {
            // Basic settings
            qrColorDark: '#000000',
            qrColorLight: '#ffffff',
            descriptionColor: '#1a1b23',
            frameColor: '#ffffff',
            descriptionSize: 18,
            descriptionWeight: 'bold',
            cornerRadius: 0,
            
            // Gradient settings
            fillType: 'solid',
            gradientType: 'linear',
            gradientColor1: '#3b82f6',
            gradientColor2: '#1d4ed8',
            gradientAngle: 45,
            
            // Logo settings
            logoImage: null,
            logoSize: 20,
            logoFrame: 'none',
            logoFrameColor: '#ffffff',
            logoFrameSize: 32,
            
            // Border settings
            borderStyle: 'none',
            borderColor: '#3b82f6',
            borderWidth: 3
        };
        
        // Update basic UI elements
        document.getElementById('qrColorDark').value = this.settings.qrColorDark;
        document.getElementById('qrColorLight').value = this.settings.qrColorLight;
        document.getElementById('descriptionColor').value = this.settings.descriptionColor;
        document.getElementById('frameColor').value = this.settings.frameColor;
        document.getElementById('descriptionSize').value = this.settings.descriptionSize;
        document.getElementById('descriptionWeight').value = this.settings.descriptionWeight;
        document.getElementById('cornerRadius').value = this.settings.cornerRadius;
        document.getElementById('cornerRadiusValue').textContent = this.settings.cornerRadius + 'px';
        
        // Update patterns UI
        document.getElementById('fillType').value = this.settings.fillType;
        document.getElementById('gradientType').value = this.settings.gradientType;
        document.getElementById('gradientColor1').value = this.settings.gradientColor1;
        document.getElementById('gradientColor2').value = this.settings.gradientColor2;
        document.getElementById('gradientAngle').value = this.settings.gradientAngle;
        document.getElementById('gradientAngleValue').textContent = this.settings.gradientAngle + '°';
        
        // Update logo UI
        document.getElementById('logoSize').value = this.settings.logoSize;
        document.getElementById('logoSizeValue').textContent = this.settings.logoSize + '%';
        document.getElementById('logoFrame').value = this.settings.logoFrame;
        document.getElementById('logoFrameColor').value = this.settings.logoFrameColor;
        document.getElementById('logoFrameSize').value = this.settings.logoFrameSize;
        document.getElementById('logoFrameSizeValue').textContent = this.settings.logoFrameSize + 'px';
        
        // Update border UI
        document.getElementById('borderStyle').value = this.settings.borderStyle;
        document.getElementById('borderColor').value = this.settings.borderColor;
        document.getElementById('borderWidth').value = this.settings.borderWidth;
        document.getElementById('borderWidthValue').textContent = this.settings.borderWidth + 'px';
        
        
        document.querySelectorAll('.icon-option').forEach(icon => {
            icon.classList.remove('active');
        });
        
        // Remove logo
        this.removeLogo();
        
        // Update color previews without triggering regeneration
        this.updateColorPreviewOnly('qrColorDark');
        this.updateColorPreviewOnly('qrColorLight');
        this.updateColorPreviewOnly('descriptionColor');
        this.updateColorPreviewOnly('frameColor');
        this.updateColorPreviewOnly('gradientColor1');
        this.updateColorPreviewOnly('gradientColor2');
        this.updateColorPreviewOnly('logoFrameColor');
        this.updateColorPreviewOnly('borderColor');
        
        // Update control visibility
        this.updateFillTypeControls();
        this.updateLogoFrameControls();
        this.updateBorderControls();
        
        // Regenerate QR code once for reset
        const currentQRData = this.app.getCurrentQRData();
        if (currentQRData) {
            this.app.qrGenerator.regenerate();
        }
    }

    /**
     * Update QR code preview with current customization
     */
    updateQRPreview() {
        const qrDescriptionDiv = document.getElementById('qrDescription');
        const qrWrapper = document.querySelector('.qr-display-wrapper');
        const currentQRData = this.app.getCurrentQRData();
        
        // Always update frame color and corner radius (even if no description)
        if (qrWrapper) {
            qrWrapper.style.background = this.settings.frameColor;
            qrWrapper.style.borderRadius = this.settings.cornerRadius + 'px';
        }
        
        // Update description if it exists
        if (currentQRData && currentQRData.description) {
            qrDescriptionDiv.textContent = currentQRData.description;

            // Apply dynamic styling based on customization
            qrDescriptionDiv.style.color = this.settings.descriptionColor;
            qrDescriptionDiv.style.fontSize = this.settings.descriptionSize + 'px';
            qrDescriptionDiv.style.fontWeight = this.settings.descriptionWeight;
            qrDescriptionDiv.style.display = 'block';
        } else if (qrDescriptionDiv) {
            qrDescriptionDiv.textContent = '';
            qrDescriptionDiv.style.display = 'none';
        }
    }

    /**
     * Get current customization settings
     * @returns {Object} Current settings object
     */
    getSettings() {
        return { ...this.settings };
    }

    /**
     * Set customization settings
     * @param {Object} newSettings - New settings to apply
     */
    setSettings(newSettings) {
        this.settings = { ...this.settings, ...newSettings };
        this.updateAllPreviews();
    }

    /**
     * Update all UI elements to match current settings
     */
    updateAllPreviews() {
        // Update color inputs and previews
        Object.keys(this.settings).forEach(key => {
            if (key.includes('Color')) {
                const input = document.getElementById(key);
                const preview = document.getElementById(key + 'Preview');
                if (input) input.value = this.settings[key];
                if (preview) preview.style.background = this.settings[key];
            }
        });

        // Update select inputs
        if (document.getElementById('descriptionSize')) {
            document.getElementById('descriptionSize').value = this.settings.descriptionSize;
            document.getElementById('descriptionWeight').value = this.settings.descriptionWeight;
        }

        // Update range input
        if (document.getElementById('cornerRadius')) {
            document.getElementById('cornerRadius').value = this.settings.cornerRadius;
            document.getElementById('cornerRadiusValue').textContent = this.settings.cornerRadius + 'px';
        }
        
        // Update all other controls
        this.updateFillTypeControls();
        this.updateLogoFrameControls();
        this.updateBorderControls();

        // Update QR preview
        this.updateQRPreview();
    }
    
    /**
     * Initialize UI state on load
     */
    initializeUIState() {
        // Initialize fill type controls
        this.updateFillTypeControls();
        this.updateLogoFrameControls();
        this.updateBorderControls();
        
        // Sync HTML slider values with settings and update displays
        const logoFrameSizeSlider = document.getElementById('logoFrameSize');
        const logoFrameSizeValue = document.getElementById('logoFrameSizeValue');
        
        // Make sure slider value matches settings
        if (logoFrameSizeSlider) {
            logoFrameSizeSlider.value = this.settings.logoFrameSize;
        }
        
        // Set initial values for range inputs with safety checks
        const gradientAngleValue = document.getElementById('gradientAngleValue');
        const logoSizeValue = document.getElementById('logoSizeValue');
        const borderWidthValue = document.getElementById('borderWidthValue');
        const descriptionSizeValue = document.getElementById('descriptionSizeValue');
        
        if (gradientAngleValue) gradientAngleValue.textContent = this.settings.gradientAngle + '°';
        if (logoSizeValue) logoSizeValue.textContent = this.settings.logoSize + '%';
        if (logoFrameSizeValue) logoFrameSizeValue.textContent = this.settings.logoFrameSize + 'px';
        if (borderWidthValue) borderWidthValue.textContent = this.settings.borderWidth + 'px';
        if (descriptionSizeValue) descriptionSizeValue.textContent = this.settings.descriptionSize + 'px';
        
    }
}
