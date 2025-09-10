/**
 * Advanced QR Code Visual Renderer
 * Handles gradients and logo embedding
 */

export class QRRenderer {
    constructor(customizationManager) {
        this.customizationManager = customizationManager;
        this.gradientCache = new Map(); // Cache for gradients
    }
    
    /**
     * Generate enhanced QR code with custom visuals (HYBRID APPROACH)
     * @param {string} text - QR code text
     * @param {Object} options - QR generation options
     * @returns {HTMLCanvasElement} - Enhanced QR canvas
     */
    async generateEnhancedQR(text, options = {}) {
        const settings = this.customizationManager.getSettings();
        const baseSize = options.size || 256;
        
        // HYBRID APPROACH: Start with working QR code, then enhance
        const basicCanvas = await this.generateBasicQR(text, options);
        
        // Create final canvas for enhancements
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        
        // Calculate padding for logos and borders
        const logoPadding = settings.logoImage ? Math.floor(baseSize * 0.1) : 0;
        const borderPadding = settings.borderStyle !== 'none' ? Math.floor(settings.borderWidth || 3) * 2 : 0;
        const totalPadding = logoPadding + borderPadding;
        
        canvas.width = baseSize + totalPadding * 2;
        canvas.height = baseSize + totalPadding * 2;
        
        // Fill background with frame color
        if (settings.frameColor) {
            ctx.fillStyle = settings.frameColor;
            ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        
        // Apply corner radius to entire canvas if needed
        if (settings.cornerRadius > 0) {
            this.applyCanvasRounding(ctx, canvas.width, canvas.height, settings.cornerRadius);
        }
        
        // CRITICAL: Draw the original working QR code first
        await this.drawEnhancedQR(ctx, basicCanvas, baseSize, totalPadding, settings);
        
        // Add logo if present (this is safe as it goes on top)
        if (settings.logoImage) {
            await this.renderLogo(ctx, canvas.width, canvas.height, settings);
        }
        
        // Add border if present (this is safe as it's around the edge)
        if (settings.borderStyle !== 'none') {
            this.renderBorder(ctx, canvas.width, canvas.height, settings);
        }
        
        return canvas;
    }
    
    /**
     * Draw enhanced QR code by modifying the working basic QR
     */
    async drawEnhancedQR(ctx, basicCanvas, targetSize, padding, settings) {
        // For simple cases, just draw the basic canvas
        if (this.isSimpleEnhancement(settings)) {
            // Apply color changes to the basic canvas
            const colorizedCanvas = this.applyColorChanges(basicCanvas, settings);
            ctx.drawImage(colorizedCanvas, padding, padding, targetSize, targetSize);
        } else {
            // For complex shapes, we need to carefully reconstruct
            // But we'll use the basic canvas as a reference to ensure accuracy
            await this.drawComplexEnhancedQR(ctx, basicCanvas, targetSize, padding, settings);
        }
    }
    
    /**
     * Check if enhancement is simple (just color/gradient changes)
     */
    isSimpleEnhancement(settings) {
        return true; // Only gradients and solid colors now, both are simple
    }
    
    /**
     * Enhanced safety check - should we use advanced rendering?
     */
    shouldUseAdvancedRendering(settings) {
        // Conservative approach: only use advanced rendering for well-tested combinations
        const safeAdvancedFeatures = [
            settings.fillType === 'gradient', // Gradients work well with pixel manipulation
            settings.borderStyle !== 'none',  // Borders are safe (added around QR)
            settings.logoImage !== null       // Logos are safe (overlaid on top)
        ];
        
        // No risky features anymore since patterns are removed
        const riskyFeatures = [];
        
        const hasSafeFeatures = safeAdvancedFeatures.some(feature => feature);
        const hasRiskyFeatures = riskyFeatures.some(feature => feature);
        
        
        // Use advanced rendering if we have safe features, or if user specifically wants risky features
        // But always with fallback safety
        return hasSafeFeatures || hasRiskyFeatures;
    }
    
    /**
     * Apply color/gradient changes to existing canvas using pixel manipulation
     */
    applyColorChanges(sourceCanvas, settings) {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        canvas.width = sourceCanvas.width;
        canvas.height = sourceCanvas.height;
        
        // Get original image data
        const sourceCtx = sourceCanvas.getContext('2d');
        const imageData = sourceCtx.getImageData(0, 0, sourceCanvas.width, sourceCanvas.height);
        const data = imageData.data;
        
        
        // Parse colors
        const darkColor = this.hexToRgb(settings.qrColorDark || '#000000');
        const lightColor = this.hexToRgb(settings.qrColorLight || '#ffffff');
        
        // Handle gradients by creating gradient map
        let gradientData = null;
        if (settings.fillType === 'gradient') {
            gradientData = this.createGradientData(sourceCanvas.width, sourceCanvas.height, settings);
        }
        
        // Process each pixel
        for (let i = 0; i < data.length; i += 4) {
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];
            const a = data[i + 3];
            
            // Determine if pixel is dark or light (threshold-based)
            const brightness = (r + g + b) / 3;
            const isDarkPixel = brightness < 128;
            
            if (isDarkPixel) {
                // Apply dark color or gradient
                if (settings.fillType === 'gradient' && gradientData) {
                    const pixelIndex = Math.floor(i / 4);
                    const gradientColor = gradientData[pixelIndex];
                    data[i] = gradientColor.r;
                    data[i + 1] = gradientColor.g;
                    data[i + 2] = gradientColor.b;
                } else {
                    data[i] = darkColor.r;
                    data[i + 1] = darkColor.g;
                    data[i + 2] = darkColor.b;
                }
                data[i + 3] = 255; // Full opacity for QR modules
            } else {
                // Apply light color (background)
                data[i] = lightColor.r;
                data[i + 1] = lightColor.g;
                data[i + 2] = lightColor.b;
                data[i + 3] = 255; // Full opacity
            }
        }
        
        // Put modified image data back
        ctx.putImageData(imageData, 0, 0);
        
        return canvas;
    }
    
    /**
     * Convert hex color to RGB object
     */
    hexToRgb(hex) {
        const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
        return result ? {
            r: parseInt(result[1], 16),
            g: parseInt(result[2], 16),
            b: parseInt(result[3], 16)
        } : {r: 0, g: 0, b: 0};
    }
    
    /**
     * Create gradient color data for each pixel
     */
    createGradientData(width, height, settings) {
        // Create a temporary canvas to generate gradient
        const tempCanvas = document.createElement('canvas');
        const tempCtx = tempCanvas.getContext('2d');
        tempCanvas.width = width;
        tempCanvas.height = height;
        
        // Create gradient
        const gradient = this.createGradient(tempCtx, width, height, 
                                           settings.gradientColor1, settings.gradientColor2, settings);
        tempCtx.fillStyle = gradient;
        tempCtx.fillRect(0, 0, width, height);
        
        // Extract color data
        const gradientImageData = tempCtx.getImageData(0, 0, width, height);
        const gradientPixels = gradientImageData.data;
        
        const gradientData = [];
        for (let i = 0; i < gradientPixels.length; i += 4) {
            gradientData.push({
                r: gradientPixels[i],
                g: gradientPixels[i + 1],
                b: gradientPixels[i + 2]
            });
        }
        
        return gradientData;
    }
    
    /**
     * Apply canvas rounding
     */
    applyCanvasRounding(ctx, width, height, radius) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(radius, 0);
        ctx.arcTo(width, 0, width, height, radius);
        ctx.arcTo(width, height, 0, height, radius);
        ctx.arcTo(0, height, 0, 0, radius);
        ctx.arcTo(0, 0, width, 0, radius);
        ctx.closePath();
        ctx.clip();
    }
    
    /**
     * Draw complex enhanced QR with custom shapes while preserving structure
     */
    async drawComplexEnhancedQR(ctx, basicCanvas, targetSize, padding, settings) {
        
        try {
            // Extract matrix from the working QR code
            const matrix = this.extractQRMatrix(basicCanvas);
            
            // Validate matrix with improved logic
            const isValidMatrix = this.validateMatrix(matrix);
            const qualityCheck = this.checkMatrixQuality(matrix);
            
            if (!isValidMatrix) {
                const colorizedCanvas = this.applyColorChanges(basicCanvas, settings);
                ctx.drawImage(colorizedCanvas, padding, padding, targetSize, targetSize);
                return;
            }
            
            // Calculate module size for target
            const matrixSize = matrix.length;
            const moduleSize = Math.floor(targetSize / matrixSize);
            const actualQRSize = matrixSize * moduleSize;
            const qrPadding = padding + (targetSize - actualQRSize) / 2;
            
            // Render with custom shapes but exact positioning
            await this.renderValidatedQRModules(ctx, matrix, moduleSize, qrPadding, settings);
            
        } catch (error) {
            console.error('Complex rendering failed:', error);
            // Fallback to simple rendering
            const colorizedCanvas = this.applyColorChanges(basicCanvas, settings);
            ctx.drawImage(colorizedCanvas, padding, padding, targetSize, targetSize);
        }
    }
    
    /**
     * Validate extracted matrix has proper QR structure (flexible validation)
     */
    validateMatrix(matrix) {
        
        if (!matrix || matrix.length < 21) {
            console.error('Matrix too small or null:', matrix?.length);
            return false;
        }
        
        // QR codes should have odd dimensions
        if (matrix.length % 2 === 0) {
        }
        
        const size = matrix.length;
        
        // Check for finder patterns with flexible validation
        const validationResults = {
            topLeft: this.checkFinderPatternFlexible(matrix, 0, 0, 'top-left'),
            topRight: this.checkFinderPatternFlexible(matrix, size - 7, 0, 'top-right'),
            bottomLeft: this.checkFinderPatternFlexible(matrix, 0, size - 7, 'bottom-left')
        };
        
        
        // Count how many finder patterns are valid
        const validPatterns = Object.values(validationResults).filter(result => result.valid).length;
        
        // More progressive validation approach:
        // 1. Accept if at least 2 out of 3 finder patterns are valid
        // 2. Accept if 1 pattern is valid and others have reasonable accuracy (>40%)
        // 3. Accept if overall structure looks QR-like
        
        let isValid = validPatterns >= 2;
        let validationReason = `${validPatterns}/3 finder patterns valid`;
        
        if (!isValid && validPatterns >= 1) {
            // Check if the failing patterns have reasonable accuracy
            const reasonablePatterns = Object.values(validationResults).filter(result => 
                result.valid || result.accuracy >= 0.4
            ).length;
            
            if (reasonablePatterns >= 2) {
                isValid = true;
                validationReason = `${validPatterns}/3 valid, ${reasonablePatterns}/3 reasonable (≥40%)`;
            }
        }
        
        // Final fallback: check basic QR structure
        if (!isValid) {
            const hasBasicStructure = this.hasBasicQRStructure(matrix);
            if (hasBasicStructure) {
                isValid = true;
                validationReason = `Basic QR structure detected`;
            }
        }
        
        
        return isValid;
    }
    
    /**
     * Check finder pattern with flexible validation and detailed reporting
     */
    checkFinderPatternFlexible(matrix, startX, startY, location) {
        if (startX + 6 >= matrix.length || startY + 6 >= matrix.length || startX < 0 || startY < 0) {
            return { valid: false, reason: 'Out of bounds', location };
        }
        
        let correctPixels = 0;
        let totalPixels = 0;
        const expectedPattern = [];
        const actualPattern = [];
        
        // Build expected and actual patterns
        for (let y = 0; y < 7; y++) {
            expectedPattern[y] = [];
            actualPattern[y] = [];
            
            for (let x = 0; x < 7; x++) {
                totalPixels++;
                
                // Finder pattern structure:
                // - Outer border (7x7): dark
                // - Inner border (5x5): white  
                // - Center (3x3): dark
                const isOuterBorder = x === 0 || x === 6 || y === 0 || y === 6;
                const isInnerWhite = x >= 1 && x <= 5 && y >= 1 && y <= 5 && !(x >= 2 && x <= 4 && y >= 2 && y <= 4);
                const isCenter = x >= 2 && x <= 4 && y >= 2 && y <= 4;
                
                const shouldBeDark = isOuterBorder || isCenter;
                const actualValue = matrix[startY + y] && matrix[startY + y][startX + x];
                
                expectedPattern[y][x] = shouldBeDark;
                actualPattern[y][x] = actualValue;
                
                if (actualValue === shouldBeDark) {
                    correctPixels++;
                }
            }
        }
        
        const accuracy = correctPixels / totalPixels;
        
        // Use lower threshold with progressive validation
        // First try 50% (much more forgiving), then fallback to pattern structure validation
        let isValid = accuracy >= 0.5; // Lowered from 70% to 50%
        let validationReason = isValid ? 'Valid' : `Low accuracy: ${Math.round(accuracy * 100)}%`;
        
        // If accuracy is still too low, try alternative validation
        if (!isValid && accuracy >= 0.35) {
            // Check if the general structure is recognizable (corners and center present)
            const hasValidStructure = this.validateFinderPatternStructure(matrix, startX, startY);
            if (hasValidStructure) {
                isValid = true;
                validationReason = `Structure valid (${Math.round(accuracy * 100)}% accuracy)`;
            }
        }
        
        const result = {
            valid: isValid,
            accuracy,
            correctPixels,
            totalPixels,
            location,
            reason: validationReason
        };
        
        
        return result;
    }
    
    /**
     * Alternative validation based on finder pattern structure
     * More forgiving approach that checks for basic structural elements
     */
    validateFinderPatternStructure(matrix, startX, startY) {
        if (startX + 6 >= matrix.length || startY + 6 >= matrix.length || startX < 0 || startY < 0) {
            return false;
        }
        
        // Check key structural elements that are most reliable:
        // 1. Corner pixels (should be dark)
        // 2. Center 3x3 area (should be mostly dark)
        // 3. Middle of edges (should have some pattern)
        
        let structuralScore = 0;
        let maxScore = 0;
        
        // Check corners (most important for finder patterns)
        const corners = [[0, 0], [0, 6], [6, 0], [6, 6]];
        for (const [x, y] of corners) {
            maxScore++;
            if (matrix[startY + y] && matrix[startY + y][startX + x]) {
                structuralScore++;
            }
        }
        
        // Check center 3x3 area (should be mostly dark)
        let centerDarkPixels = 0;
        let centerTotalPixels = 0;
        for (let y = 2; y <= 4; y++) {
            for (let x = 2; x <= 4; x++) {
                centerTotalPixels++;
                if (matrix[startY + y] && matrix[startY + y][startX + x]) {
                    centerDarkPixels++;
                }
            }
        }
        
        // Center should be at least 60% dark
        if (centerDarkPixels >= Math.ceil(centerTotalPixels * 0.6)) {
            structuralScore += 2; // Weight center heavily
        }
        maxScore += 2;
        
        // Check that we have some contrast (not all dark or all light)
        let totalDarkPixels = 0;
        let totalPixels = 0;
        for (let y = 0; y < 7; y++) {
            for (let x = 0; x < 7; x++) {
                totalPixels++;
                if (matrix[startY + y] && matrix[startY + y][startX + x]) {
                    totalDarkPixels++;
                }
            }
        }
        
        // Should have between 30-85% dark pixels (not uniform)
        const darkRatio = totalDarkPixels / totalPixels;
        if (darkRatio >= 0.3 && darkRatio <= 0.85) {
            structuralScore++;
        }
        maxScore++;
        
        // Pass if we get at least 60% of structural elements correct
        const structuralAccuracy = structuralScore / maxScore;
        const isValid = structuralAccuracy >= 0.6;
        
        
        return isValid;
    }
    
    /**
     * Check if matrix has basic QR code structure (fallback validation)
     */
    hasBasicQRStructure(matrix) {
        if (!matrix || matrix.length < 21) {
            return false;
        }
        
        const size = matrix.length;
        
        // Check for some dark modules in typical QR areas
        // Look for patterns that suggest this is a QR code
        
        let cornerActivity = 0;
        const cornerSize = Math.min(7, Math.floor(size / 3));
        
        // Check activity in all four corners
        const corners = [
            { x: 0, y: 0 }, // top-left
            { x: size - cornerSize, y: 0 }, // top-right
            { x: 0, y: size - cornerSize }, // bottom-left
            { x: size - cornerSize, y: size - cornerSize } // bottom-right
        ];
        
        for (const corner of corners) {
            let darkPixels = 0;
            let totalPixels = 0;
            
            for (let y = 0; y < cornerSize; y++) {
                for (let x = 0; x < cornerSize; x++) {
                    if (corner.y + y < size && corner.x + x < size) {
                        totalPixels++;
                        if (matrix[corner.y + y] && matrix[corner.y + y][corner.x + x]) {
                            darkPixels++;
                        }
                    }
                }
            }
            
            // Each corner should have some activity (not all white or all black)
            const activity = darkPixels / totalPixels;
            if (activity >= 0.2 && activity <= 0.8) {
                cornerActivity++;
            }
        }
        
        // Check overall pattern distribution
        let totalDark = 0;
        let totalPixels = 0;
        
        for (let y = 0; y < size; y++) {
            for (let x = 0; x < size; x++) {
                totalPixels++;
                if (matrix[y] && matrix[y][x]) {
                    totalDark++;
                }
            }
        }
        
        const overallRatio = totalDark / totalPixels;
        
        // QR codes typically have 40-60% dark modules
        const hasReasonableDistribution = overallRatio >= 0.3 && overallRatio <= 0.7;
        
        // Check if we have any recognizable patterns at all
        const hasMinimumActivity = cornerActivity >= 2; // At least 2 corners show activity
        
        const isValid = hasMinimumActivity && hasReasonableDistribution;
        
        
        return isValid;
    }
    
    /**
     * Additional matrix quality checks
     */
    checkMatrixQuality(matrix) {
        const size = matrix.length;
        let darkModules = 0;
        let totalModules = size * size;
        
        // Count dark modules
        for (let y = 0; y < size; y++) {
            for (let x = 0; x < size; x++) {
                if (matrix[y][x]) {
                    darkModules++;
                }
            }
        }
        
        const darkRatio = darkModules / totalModules;
        
        // QR codes typically have 40-60% dark modules
        const reasonableDarkRatio = darkRatio >= 0.2 && darkRatio <= 0.8;
        
        
        return {
            reasonableDarkRatio,
            darkRatio,
            darkModules,
            totalModules
        };
    }
    
    /**
     * Render QR modules with validation to maintain scannability
     */
    async renderValidatedQRModules(ctx, matrix, moduleSize, padding, settings) {
        const matrixSize = matrix.length;
        
        // Fill background first
        ctx.fillStyle = settings.qrColorLight || '#ffffff';
        ctx.fillRect(padding, padding, matrixSize * moduleSize, matrixSize * moduleSize);
        
        // Render modules with custom styling but exact positioning
        for (let y = 0; y < matrixSize; y++) {
            for (let x = 0; x < matrixSize; x++) {
                if (matrix[y][x]) {
                    const moduleX = padding + x * moduleSize;
                    const moduleY = padding + y * moduleSize;
                    
                    // Check if this is a critical pattern area
                    const isFinderPattern = this.isFinderPattern(x, y, matrixSize);
                    
                    if (isFinderPattern) {
                        // Keep finder patterns as-is for scannability
                        this.renderStandardModule(ctx, moduleX, moduleY, moduleSize, settings);
                    } else {
                        // Regular module with custom styling
                        this.renderRegularModule(ctx, moduleX, moduleY, moduleSize, settings);
                    }
                }
            }
        }
    }
    
    /**
     * Render standard square module
     */
    renderStandardModule(ctx, x, y, size, settings) {
        ctx.save();
        
        if (settings.fillType === 'gradient') {
            const gradient = this.createGradient(ctx, size, size, settings.gradientColor1, settings.gradientColor2, settings);
            ctx.fillStyle = gradient;
        } else {
            ctx.fillStyle = settings.qrColorDark || '#000000';
        }
        
        ctx.fillRect(x, y, size, size);
        ctx.restore();
    }
    
    /**
     * Generate basic QR code using QRCode.js
     */
    async generateBasicQR(text, options) {
        return new Promise((resolve, reject) => {
            const tempDiv = document.createElement('div');
            tempDiv.style.display = 'none';
            document.body.appendChild(tempDiv);
            
            const size = options.size || 256;
            
            try {
                new QRCode(tempDiv, {
                    text: text,
                    width: size,
                    height: size,
                    colorDark: '#000000',
                    colorLight: '#ffffff',
                    correctLevel: options.correctLevel || QRCode.CorrectLevel.H
                });
                
                setTimeout(() => {
                    const canvas = tempDiv.querySelector('canvas');
                    if (canvas) {
                        resolve(canvas);
                    } else {
                        reject(new Error('Failed to generate QR code'));
                    }
                    document.body.removeChild(tempDiv);
                }, 100);
            } catch (error) {
                document.body.removeChild(tempDiv);
                reject(error);
            }
        });
    }
    
    /**
     * Extract QR matrix from basic canvas with robust algorithm
     */
    extractQRMatrix(canvas) {
        
        const ctx = canvas.getContext('2d');
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imageData.data;
        
        // Step 1: Find QR code boundaries more robustly
        const boundaries = this.findQRBoundaries(data, canvas.width, canvas.height);
        if (!boundaries) {
            return this.createFallbackMatrix();
        }
        
        
        // Step 2: Determine QR version and module count
        const qrInfo = this.determineQRVersion(boundaries);
        if (!qrInfo) {
            return this.createFallbackMatrix();
        }
        
        
        // Step 3: Extract matrix with improved sampling
        const matrix = this.extractMatrixWithSampling(data, canvas.width, boundaries, qrInfo);
        
        
        return matrix;
    }
    
    /**
     * Find QR code boundaries by detecting quiet zone transitions
     */
    findQRBoundaries(data, width, height) {
        
        // Method 1: Look for quiet zone by scanning from edges inward
        const boundaries = this.findQuietZoneBoundaries(data, width, height);
        if (boundaries) {
            return boundaries;
        }
        
        // Method 2: If no quiet zone found, find tight boundaries around dark pixels
        const tightBoundaries = this.findTightBoundaries(data, width, height);
        if (tightBoundaries) {
            return tightBoundaries;
        }
        
        return null;
    }
    
    /**
     * Find boundaries by detecting quiet zone (white border around QR)
     */
    findQuietZoneBoundaries(data, width, height) {
        // QR codes should have a quiet zone (white border) of at least 4 modules
        // We'll scan from edges inward to find where the QR actually starts
        
        let qrLeft = 0, qrRight = width - 1, qrTop = 0, qrBottom = height - 1;
        
        // Scan from left edge inward
        for (let x = 0; x < width / 2; x++) {
            let darkPixelsInColumn = 0;
            for (let y = 0; y < height; y++) {
                if (this.isPixelDark(data, width, x, y)) {
                    darkPixelsInColumn++;
                }
            }
            // If we find a column with significant dark pixels, QR starts here
            if (darkPixelsInColumn > height * 0.1) { // At least 10% dark pixels
                qrLeft = Math.max(0, x - 2); // Add small buffer
                break;
            }
        }
        
        // Scan from right edge inward
        for (let x = width - 1; x > width / 2; x--) {
            let darkPixelsInColumn = 0;
            for (let y = 0; y < height; y++) {
                if (this.isPixelDark(data, width, x, y)) {
                    darkPixelsInColumn++;
                }
            }
            if (darkPixelsInColumn > height * 0.1) {
                qrRight = Math.min(width - 1, x + 2);
                break;
            }
        }
        
        // Scan from top edge downward
        for (let y = 0; y < height / 2; y++) {
            let darkPixelsInRow = 0;
            for (let x = 0; x < width; x++) {
                if (this.isPixelDark(data, width, x, y)) {
                    darkPixelsInRow++;
                }
            }
            if (darkPixelsInRow > width * 0.1) {
                qrTop = Math.max(0, y - 2);
                break;
            }
        }
        
        // Scan from bottom edge upward
        for (let y = height - 1; y > height / 2; y--) {
            let darkPixelsInRow = 0;
            for (let x = 0; x < width; x++) {
                if (this.isPixelDark(data, width, x, y)) {
                    darkPixelsInRow++;
                }
            }
            if (darkPixelsInRow > width * 0.1) {
                qrBottom = Math.min(height - 1, y + 2);
                break;
            }
        }
        
        const qrWidth = qrRight - qrLeft + 1;
        const qrHeight = qrBottom - qrTop + 1;
        
        // Validate that we found reasonable boundaries
        if (qrWidth < 50 || qrHeight < 50 || qrWidth > width * 0.95 || qrHeight > height * 0.95) {
            return null;
        }
        
        return {
            left: qrLeft,
            right: qrRight,
            top: qrTop,
            bottom: qrBottom,
            width: qrWidth,
            height: qrHeight
        };
    }
    
    /**
     * Find tight boundaries around all dark pixels (fallback method)
     */
    findTightBoundaries(data, width, height) {
        let minX = width, maxX = 0, minY = height, maxY = 0;
        let darkPixelsFound = 0;
        
        // Find the extremes of all dark pixels
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                if (this.isPixelDark(data, width, x, y)) {
                    darkPixelsFound++;
                    minX = Math.min(minX, x);
                    maxX = Math.max(maxX, x);
                    minY = Math.min(minY, y);
                    maxY = Math.max(maxY, y);
                }
            }
        }
        
        if (darkPixelsFound < 100) {
            return null;
        }
        
        // Add minimal padding
        const padding = Math.min(5, Math.floor(Math.min(width, height) * 0.02));
        
        return {
            left: Math.max(0, minX - padding),
            right: Math.min(width - 1, maxX + padding),
            top: Math.max(0, minY - padding),
            bottom: Math.min(height - 1, maxY + padding),
            width: maxX - minX + 1 + padding * 2,
            height: maxY - minY + 1 + padding * 2
        };
    }
    
    /**
     * Determine QR version from boundary dimensions
     */
    determineQRVersion(boundaries) {
        const avgSize = (boundaries.width + boundaries.height) / 2;
        
        // Test different QR versions to find best match
        for (let version = 1; version <= 10; version++) {
            const modules = 4 * version + 17; // QR version formula
            const rawModuleSize = avgSize / modules;
            
            // Check if module size makes sense (between 2-50 pixels)
            if (rawModuleSize >= 2 && rawModuleSize <= 50) {
                // Round module size to improve pixel alignment
                const moduleSize = this.calculateOptimalModuleSize(avgSize, modules);
                const expectedSize = modules * moduleSize;
                const sizeDifference = Math.abs(avgSize - expectedSize);
                
                // If size difference is less than 15% of expected size (more tolerant)
                if (sizeDifference < expectedSize * 0.15) {
                    return {
                        version,
                        modules,
                        moduleSize,
                        expectedSize,
                        rawModuleSize
                    };
                }
            }
        }
        
        // Fallback: assume version 1 (21x21)
        const modules = 21;
        const moduleSize = this.calculateOptimalModuleSize(avgSize, modules);
        return {
            version: 1,
            modules,
            moduleSize,
            expectedSize: modules * moduleSize,
            rawModuleSize: avgSize / modules
        };
    }
    
    /**
     * Calculate optimal module size with proper rounding for pixel alignment
     */
    calculateOptimalModuleSize(totalSize, moduleCount) {
        const rawSize = totalSize / moduleCount;
        
        // Try different rounding strategies to find the best fit
        const candidates = [
            Math.floor(rawSize),
            Math.ceil(rawSize),
            Math.round(rawSize),
            // Also try half-pixel precision for better alignment
            Math.round(rawSize * 2) / 2
        ];
        
        // Find the candidate that gives the closest total size
        let bestCandidate = candidates[0];
        let smallestDifference = Math.abs(totalSize - (bestCandidate * moduleCount));
        
        for (const candidate of candidates) {
            if (candidate > 0) { // Ensure positive module size
                const totalWithCandidate = candidate * moduleCount;
                const difference = Math.abs(totalSize - totalWithCandidate);
                
                if (difference < smallestDifference) {
                    smallestDifference = difference;
                    bestCandidate = candidate;
                }
            }
        }
        
        return bestCandidate;
    }
    
    /**
     * Extract matrix with improved multi-point sampling
     */
    extractMatrixWithSampling(data, canvasWidth, boundaries, qrInfo) {
        const matrix = [];
        const { modules, moduleSize, rawModuleSize } = qrInfo;
        
        
        for (let row = 0; row < modules; row++) {
            matrix[row] = [];
            for (let col = 0; col < modules; col++) {
                // Calculate module center position with pixel alignment
                const centerX = Math.round(boundaries.left + (col + 0.5) * moduleSize);
                const centerY = Math.round(boundaries.top + (row + 0.5) * moduleSize);
                
                // Ensure coordinates are within canvas bounds
                const clampedX = Math.max(0, Math.min(canvasWidth - 1, centerX));
                const clampedY = Math.max(0, Math.min(Math.floor(data.length / 4 / canvasWidth) - 1, centerY));
                
                // Sample multiple points within the module for accuracy
                const samples = this.sampleModuleArea(data, canvasWidth, clampedX, clampedY, moduleSize);
                
                // Determine if module is dark based on majority of samples
                const darkSamples = samples.filter(isDark => isDark).length;
                const isDarkModule = darkSamples > samples.length / 2;
                
                matrix[row][col] = isDarkModule;
            }
        }
        
        return matrix;
    }
    
    /**
     * Sample multiple points within a module area with enhanced coverage
     */
    sampleModuleArea(data, canvasWidth, centerX, centerY, moduleSize) {
        const samples = [];
        
        // Use larger sample area - 40% of module size instead of 30%
        const sampleRadius = Math.max(1, Math.floor(moduleSize * 0.4));
        
        // Always sample center point
        samples.push(this.isPixelDark(data, canvasWidth, centerX, centerY));
        
        // For larger modules, use more sample points
        if (moduleSize >= 3) {
            // Sample corners at different distances based on module size
            const innerRadius = Math.max(1, Math.floor(moduleSize * 0.2));
            const outerRadius = sampleRadius;
            
            const samplePoints = [];
            
            // Inner ring samples (closer to center)
            if (moduleSize >= 4) {
                samplePoints.push(
                    [-innerRadius, -innerRadius], [innerRadius, -innerRadius],
                    [-innerRadius, innerRadius], [innerRadius, innerRadius]
                );
            }
            
            // Outer ring samples (closer to edges but still within module)
            if (moduleSize >= 6) {
                samplePoints.push(
                    [-outerRadius, -outerRadius], [outerRadius, -outerRadius],
                    [-outerRadius, outerRadius], [outerRadius, outerRadius],
                    [0, -outerRadius], [0, outerRadius], // top and bottom center
                    [-outerRadius, 0], [outerRadius, 0]  // left and right center
                );
            }
            
            // Sample all points with bounds checking
            for (const [dx, dy] of samplePoints) {
                const x = Math.round(centerX + dx);
                const y = Math.round(centerY + dy);
                
                // Ensure sample point is within canvas bounds
                if (x >= 0 && x < canvasWidth && y >= 0 && y < Math.floor(data.length / 4 / canvasWidth)) {
                    samples.push(this.isPixelDark(data, canvasWidth, x, y));
                }
            }
        }
        
        // If we still have too few samples, add a few more strategic ones
        if (samples.length < 3 && moduleSize >= 2) {
            const halfRadius = Math.max(1, Math.floor(moduleSize * 0.25));
            const additionalPoints = [
                [0, -halfRadius], [0, halfRadius], // vertical center samples
                [-halfRadius, 0], [halfRadius, 0]  // horizontal center samples
            ];
            
            for (const [dx, dy] of additionalPoints) {
                const x = Math.round(centerX + dx);
                const y = Math.round(centerY + dy);
                
                if (x >= 0 && x < canvasWidth && y >= 0 && y < Math.floor(data.length / 4 / canvasWidth)) {
                    samples.push(this.isPixelDark(data, canvasWidth, x, y));
                }
                
                if (samples.length >= 5) break; // Don't oversample
            }
        }
        
        return samples;
    }
    
    /**
     * Check if a specific pixel is dark
     */
    isPixelDark(data, canvasWidth, x, y) {
        if (x < 0 || y < 0 || x >= canvasWidth) return false;
        
        const index = (y * canvasWidth + x) * 4;
        if (index >= data.length) return false;
        
        const r = data[index];
        const g = data[index + 1];
        const b = data[index + 2];
        const brightness = (r + g + b) / 3;
        
        return brightness < 128;
    }
    
    /**
     * Create fallback matrix when extraction fails
     */
    createFallbackMatrix() {
        // Return a simple 21x21 matrix (Version 1 QR code)
        const size = 21;
        const matrix = [];
        for (let y = 0; y < size; y++) {
            matrix[y] = [];
            for (let x = 0; x < size; x++) {
                matrix[y][x] = false; // All white as fallback
            }
        }
        return matrix;
    }
    
    /**
     * Fill canvas background
     */
    fillBackground(ctx, width, height, settings) {
        if (settings.fillType === 'gradient' && settings.qrColorLight) {
            const gradient = this.createGradient(ctx, width, height, settings.qrColorLight, settings.qrColorLight, settings);
            ctx.fillStyle = gradient;
        } else {
            ctx.fillStyle = settings.qrColorLight || '#ffffff';
        }
        ctx.fillRect(0, 0, width, height);
    }
    
    /**
     * Render QR modules with custom styling
     */
    async renderQRModules(ctx, matrix, moduleSize, quietZone, settings) {
        const matrixSize = matrix.length;
        
        // Performance optimization: batch operations where possible
        if (settings.fillType === 'solid') {
            // Fast path for simple square modules
            this.renderSquareModulesBatch(ctx, matrix, moduleSize, quietZone, settings);
        } else {
            // Individual rendering for complex shapes
            for (let y = 0; y < matrixSize; y++) {
                for (let x = 0; x < matrixSize; x++) {
                    if (matrix[y][x]) { // If module should be dark
                        const moduleX = x * moduleSize + quietZone;
                        const moduleY = y * moduleSize + quietZone;
                        
                        // Check if this is a finder pattern (corner squares)
                        const isFinderPattern = this.isFinderPattern(x, y, matrixSize);
                        
                        if (isFinderPattern) {
                            this.renderFinderModule(ctx, moduleX, moduleY, moduleSize, settings);
                        } else {
                            this.renderRegularModule(ctx, moduleX, moduleY, moduleSize, settings);
                        }
                    }
                }
            }
        }
    }
    
    /**
     * Fast batch rendering for simple square modules
     */
    renderSquareModulesBatch(ctx, matrix, moduleSize, quietZone, settings) {
        const matrixSize = matrix.length;
        
        ctx.fillStyle = settings.qrColorDark || '#000000';
        ctx.beginPath();
        
        for (let y = 0; y < matrixSize; y++) {
            for (let x = 0; x < matrixSize; x++) {
                if (matrix[y][x]) {
                    const moduleX = x * moduleSize + quietZone;
                    const moduleY = y * moduleSize + quietZone;
                    
                    if (!this.isFinderPattern(x, y, matrixSize)) {
                        ctx.rect(moduleX, moduleY, moduleSize, moduleSize);
                    }
                }
            }
        }
        
        ctx.fill();
        
        // Render finder patterns separately
        this.renderFinderPatterns(ctx, matrix, moduleSize, quietZone, settings);
    }
    
    /**
     * Render all finder patterns
     */
    renderFinderPatterns(ctx, matrix, moduleSize, quietZone, settings) {
        const matrixSize = matrix.length;
        
        for (let y = 0; y < matrixSize; y++) {
            for (let x = 0; x < matrixSize; x++) {
                if (matrix[y][x] && this.isFinderPattern(x, y, matrixSize)) {
                    const moduleX = x * moduleSize + quietZone;
                    const moduleY = y * moduleSize + quietZone;
                    this.renderFinderModule(ctx, moduleX, moduleY, moduleSize, settings);
                }
            }
        }
    }
    
    /**
     * Check if position is part of finder pattern
     */
    isFinderPattern(x, y, matrixSize) {
        // Top-left finder pattern
        if (x < 9 && y < 9) return true;
        // Top-right finder pattern
        if (x >= matrixSize - 8 && y < 9) return true;
        // Bottom-left finder pattern
        if (x < 9 && y >= matrixSize - 8) return true;
        return false;
    }
    
    /**
     * Render regular QR module
     */
    renderRegularModule(ctx, x, y, size, settings) {
        ctx.save();
        
        // Set fill style based on settings
        if (settings.fillType === 'gradient') {
            const gradient = this.createGradient(ctx, size, size, settings.gradientColor1, settings.gradientColor2, settings);
            ctx.fillStyle = gradient;
        } else {
            ctx.fillStyle = settings.qrColorDark || '#000000';
        }
        
        // Render based on module shape
        this.renderModuleShape(ctx, x, y, size, settings);
        
        ctx.restore();
    }
    
    /**
     * Render finder pattern module
     */
    renderFinderModule(ctx, x, y, size, settings) {
        ctx.save();
        
        // Finder patterns use solid color for better detection
        ctx.fillStyle = settings.qrColorDark || '#000000';
        
        // Render based on finder style
        // Always use standard square finder style for best scannability
        ctx.fillRect(x, y, size, size);
        
        ctx.restore();
    }
    
    /**
     * Render module based on selected shape
     */
    renderModuleShape(ctx, x, y, size, settings) {
        // Always use square modules for best scannability
        ctx.fillRect(x, y, size, size);
    }
    
    /**
     * Create gradient for fills
     */
    createGradient(ctx, width, height, color1, color2, settings) {
        let gradient;
        
        if (settings.gradientType === 'radial') {
            gradient = ctx.createRadialGradient(
                width/2, height/2, 0,
                width/2, height/2, Math.max(width, height)/2
            );
        } else { // linear
            const angle = (settings.gradientAngle || 45) * Math.PI / 180;
            const length = Math.max(width, height);
            const x1 = width/2 - Math.cos(angle) * length/2;
            const y1 = height/2 - Math.sin(angle) * length/2;
            const x2 = width/2 + Math.cos(angle) * length/2;
            const y2 = height/2 + Math.sin(angle) * length/2;
            
            gradient = ctx.createLinearGradient(x1, y1, x2, y2);
        }
        
        gradient.addColorStop(0, color1);
        gradient.addColorStop(1, color2);
        
        return gradient;
    }
    
    
    /**
     * Render logo in center of QR code
     */
    async renderLogo(ctx, canvasWidth, canvasHeight, settings) {
        return new Promise((resolve) => {
            const img = new Image();
            img.onload = () => {
                const logoSizePercent = settings.logoSize / 100;
                const maxLogoSize = Math.min(canvasWidth, canvasHeight) * logoSizePercent;
                
                // Calculate logo dimensions maintaining aspect ratio
                const aspectRatio = img.width / img.height;
                let logoWidth, logoHeight;
                
                if (aspectRatio > 1) {
                    logoWidth = maxLogoSize;
                    logoHeight = maxLogoSize / aspectRatio;
                } else {
                    logoWidth = maxLogoSize * aspectRatio;
                    logoHeight = maxLogoSize;
                }
                
                const logoX = (canvasWidth - logoWidth) / 2;
                const logoY = (canvasHeight - logoHeight) / 2;
                
                ctx.save();
                
                // Apply logo frame if selected
                if (settings.logoFrame !== 'none') {
                    this.renderLogoFrame(ctx, logoX, logoY, logoWidth, logoHeight, settings, canvasWidth, canvasHeight);
                }
                
                // Render logo
                ctx.drawImage(img, logoX, logoY, logoWidth, logoHeight);
                
                ctx.restore();
                resolve();
            };
            img.src = settings.logoImage;
        });
    }
    
    /**
     * Render frame around logo
     */
    renderLogoFrame(ctx, x, y, width, height, settings, canvasWidth, canvasHeight) {
        const frameSize = settings.logoFrameSize || 32;
        
        // Calculate scaling factor based on canvas size relative to base reference size (256px)
        const baseReferenceSize = 256;
        const actualCanvasSize = Math.min(canvasWidth, canvasHeight);
        const scaleFactor = actualCanvasSize / baseReferenceSize;
        
        // Scale frame size proportionally to maintain visual consistency
        const actualFrameWidth = frameSize * scaleFactor;
        const actualFrameHeight = frameSize * scaleFactor;
        
        // Center the frame around the logo position
        const frameX = x + width/2 - actualFrameWidth/2;
        const frameY = y + height/2 - actualFrameHeight/2;
        
        ctx.fillStyle = settings.logoFrameColor || '#ffffff';
        
        switch (settings.logoFrame) {
            case 'circle':
                const radius = Math.max(actualFrameWidth, actualFrameHeight) / 2;
                ctx.beginPath();
                ctx.arc(x + width/2, y + height/2, radius, 0, 2 * Math.PI);
                ctx.fill();
                break;
            case 'rounded':
                this.drawRoundedRect(ctx, frameX, frameY, actualFrameWidth, actualFrameHeight, 8 * scaleFactor);
                ctx.fill();
                break;
            case 'square':
                ctx.fillRect(frameX, frameY, actualFrameWidth, actualFrameHeight);
                break;
        }
    }
    
    /**
     * Render border around entire QR code
     */
    renderBorder(ctx, width, height, settings) {
        if (settings.borderStyle === 'none') return;
        
        ctx.save();
        ctx.strokeStyle = settings.borderColor || '#3b82f6';
        ctx.lineWidth = settings.borderWidth || 3;
        
        switch (settings.borderStyle) {
            case 'dashed':
                ctx.setLineDash([10, 5]);
                break;
            case 'dotted':
                ctx.setLineDash([3, 3]);
                break;
            case 'decorative':
                ctx.setLineDash([15, 5, 5, 5]);
                break;
            default: // solid
                break;
        }
        
        ctx.strokeRect(ctx.lineWidth/2, ctx.lineWidth/2, 
                      width - ctx.lineWidth, height - ctx.lineWidth);
        
        ctx.restore();
    }
    
    /**
     * Helper function to draw rounded rectangle
     */
    drawRoundedRect(ctx, x, y, width, height, radius) {
        ctx.beginPath();
        ctx.moveTo(x + radius, y);
        ctx.lineTo(x + width - radius, y);
        ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
        ctx.lineTo(x + width, y + height - radius);
        ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
        ctx.lineTo(x + radius, y + height);
        ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
        ctx.lineTo(x, y + radius);
        ctx.quadraticCurveTo(x, y, x + radius, y);
        ctx.closePath();
    }
}