/**
 * QR Code Generation and Export Functionality
 */

import { QRRenderer } from './qr-renderer.js';

export class QRGenerator {
    constructor(app) {
        this.app = app;
        this.qrcode = null;
        this.isRegenerating = false; // Flag to prevent multiple simultaneous regenerations
        this.isGenerating = false; // Flag to prevent operations during generation
        this.pendingRegeneration = false; // Flag for queued regenerations
        this.qrRenderer = new QRRenderer(this.app.customizationManager);
        
        // QR Code capacity limits (approximate) for different error correction levels
        this.QR_LIMITS = {
            L: 2953,  // Low error correction (~7%)
            M: 2331,  // Medium error correction (~15%)
            Q: 1663,  // Quartile error correction (~25%)
            H: 1273   // High error correction (~30%)
        };
    }

    /**
     * Generate QR code based on current tab and input data
     */
    generate() {
        // CRITICAL: Prevent multiple simultaneous generations!
        if (this.isGenerating || this.isRegenerating) {
            return;
        }
        
        // Set flag immediately to block other calls
        this.isGenerating = true;
        
        const qrContainer = document.getElementById('qrContainer');
        const generateBtn = document.getElementById('generateBtn');
        const qrDescriptionDiv = document.getElementById('qrDescription');
        let qrText = '';
        let description = '';
        let errorMessage = null;
        let inputToFocus = null;
        
        // Get data based on current tab
        const currentTab = this.app.getCurrentTab();
        const result = this.app.validationManager.validateAndPrepareData(currentTab);
        
        if (!result.success) {
            // Reset flag on validation error
            this.isGenerating = false;
            
            // Show error message
            const errorElement = document.getElementById(result.errorElementId);
            if (errorElement) {
                errorElement.style.display = 'block';
                errorElement.textContent = result.errorMessage;
            }
            if (result.inputToFocus) {
                document.getElementById(result.inputToFocus).focus();
            }
            return;
        }

        qrText = result.qrText;
        description = result.description;
        
        // Validate data length and get optimal error correction level
        const dataLength = qrText.length;
        const optimalErrorLevel = this.getOptimalErrorCorrectionLevel(dataLength);
        
        if (!optimalErrorLevel) {
            // Reset flag on data too large error
            this.isGenerating = false;
            
            // Data is too large for any QR code
            const errorElement = document.getElementById(result.errorElementId);
            if (errorElement) {
                errorElement.style.display = 'block';
                errorElement.textContent = `Data is too large for QR code (${dataLength} characters). Please reduce the information.`;
            }
            if (result.inputToFocus) {
                document.getElementById(result.inputToFocus).focus();
            }
            return;
        }
        
        // Store current data for export
        this.app.setCurrentQRData({
            text: qrText,
            description: description,
            type: currentTab,
            errorCorrectionLevel: optimalErrorLevel
        });
        
        // Add loading animation
        generateBtn.classList.add('generating');
        generateBtn.disabled = true;
        
        // Update description
        if (description) {
            qrDescriptionDiv.style.display = 'block';
        } else {
            qrDescriptionDiv.style.display = 'none';
        }
        
        // Generate new QR code with delay for animation - cleanup moved inside
        setTimeout(() => {
            try {
                // Properly dispose of previous QR code AFTER QRCode.js has time to finish
                this.disposeQRCode();
                
                // Small delay to ensure cleanup completes before new creation
                setTimeout(async () => {
                    const customization = this.app.customizationManager.getSettings();
                    
                    // Check if we need advanced rendering
                    const needsAdvancedRendering = this.needsAdvancedRendering(customization);
                    
                    if (needsAdvancedRendering) {
                        // Use advanced renderer with more conservative approach
                        try {
                            const enhancedCanvas = await this.qrRenderer.generateEnhancedQR(qrText, {
                                correctLevel: optimalErrorLevel
                            });
                            
                            // Replace QRCode.js output with enhanced version
                            const qrElement = document.getElementById('qrcode');
                            qrElement.innerHTML = '';
                            qrElement.appendChild(enhancedCanvas);
                            
                            // Store reference for cleanup
                            this.qrcode = { _el: qrElement };
                            
                        } catch (error) {
                            console.error('Advanced rendering failed, falling back to basic:', error);
                            // Fallback to basic rendering
                            this.generateBasicQR(qrText, customization, optimalErrorLevel);
                        }
                    } else {
                        // Use basic QRCode.js rendering
                        this.generateBasicQR(qrText, customization, optimalErrorLevel);
                    }
                    
                    // Show QR container with animation
                    qrContainer.classList.remove('empty');
                    qrContainer.classList.add('active');
                    
                    // Update description to include error correction info if not High
                    if (optimalErrorLevel !== QRCode.CorrectLevel.H) {
                        const errorLevelName = this.getErrorCorrectionName(optimalErrorLevel);
                        
                        // Update description to include error correction info
                        const currentData = this.app.getCurrentQRData();
                        if (description) {
                            currentData.description = description + ` (${errorLevelName} error correction)`;
                        } else {
                            currentData.description = `${errorLevelName} error correction used for large data`;
                        }
                        this.app.setCurrentQRData(currentData);
                    }
                    
                    // Remove loading animation and reset flag
                    generateBtn.classList.remove('generating');
                    generateBtn.disabled = false;
                    this.isGenerating = false;
                    
                    // Update QR preview (frame and description) with customization
                    this.app.customizationManager.updateQRPreview();
                    
                }, 50); // Small delay after cleanup
            } catch (error) {
                // Handle QR generation error
                const errorElement = document.getElementById(result.errorElementId);
                if (errorElement) {
                    errorElement.style.display = 'block';
                    errorElement.textContent = 'Failed to generate QR code. Please try reducing the information.';
                }
                
                // Remove loading animation and reset flag
                generateBtn.classList.remove('generating');
                generateBtn.disabled = false;
                this.isGenerating = false;
                
                if (result.inputToFocus) {
                    document.getElementById(result.inputToFocus).focus();
                }
            }
        }, 300);
    }

    /**
     * Generate basic QR code using QRCode.js
     */
    generateBasicQR(qrText, customization, optimalErrorLevel) {
        this.qrcode = new QRCode(document.getElementById('qrcode'), {
            text: qrText,
            width: 256,
            height: 256,
            colorDark: customization.qrColorDark,
            colorLight: customization.qrColorLight,
            correctLevel: optimalErrorLevel
        });
    }
    
    /**
     * Check if advanced rendering is needed
     */
    needsAdvancedRendering(customization) {
        return (
            customization.fillType !== 'solid' ||
            customization.logoImage !== null ||
            customization.borderStyle !== 'none' ||
            (customization.logoImage !== null && customization.logoFrame !== 'none')
        );
    }
    

    /**
     * Regenerate QR code with current customization settings
     */
    regenerate() {
        const currentQRData = this.app.getCurrentQRData();
        if (!currentQRData) return;

        // If already regenerating, queue the request
        if (this.isRegenerating || this.isGenerating) {
            this.pendingRegeneration = true;
            return;
        }

        this.isRegenerating = true;
        this.pendingRegeneration = false;

        // Use setTimeout to match original timing (300ms) and allow QRCode.js to complete
        setTimeout(() => {
            try {
                // Properly dispose of previous QR code instance AFTER QRCode.js has time to finish
                this.disposeQRCode();
                
                // Small delay to ensure cleanup completes before new creation
                setTimeout(async () => {
                    const customization = this.app.customizationManager.getSettings();
                    
                    // Check if we need advanced rendering
                    const needsAdvancedRendering = this.needsAdvancedRendering(customization);
                    
                    if (needsAdvancedRendering) {
                        // Use advanced renderer for regeneration
                        try {
                            const enhancedCanvas = await this.qrRenderer.generateEnhancedQR(currentQRData.text, {
                                correctLevel: currentQRData.errorCorrectionLevel || QRCode.CorrectLevel.H
                            });
                            
                            // Replace QRCode.js output with enhanced version
                            const qrElement = document.getElementById('qrcode');
                            qrElement.innerHTML = '';
                            qrElement.appendChild(enhancedCanvas);
                            
                            // Store reference for cleanup
                            this.qrcode = { _el: qrElement };
                            
                        } catch (error) {
                            console.error('Advanced rendering failed during regeneration, falling back to basic:', error);
                            // Fallback to basic rendering
                            this.generateBasicQR(currentQRData.text, customization, 
                                               currentQRData.errorCorrectionLevel || QRCode.CorrectLevel.H);
                        }
                    } else {
                        // Use basic QRCode.js rendering
                        this.generateBasicQR(currentQRData.text, customization, 
                                           currentQRData.errorCorrectionLevel || QRCode.CorrectLevel.H);
                    }
                    
                    // Update the description preview to match customization
                    this.app.customizationManager.updateQRPreview();
                    
                }, 50); // Small delay after cleanup
                
            } catch (error) {
                // Handle regeneration error silently
            } finally {
                this.isRegenerating = false;
                
                // Process any pending regeneration requests
                if (this.pendingRegeneration) {
                    setTimeout(() => this.regenerate(), 100);
                }
            }
        }, 300); // Match original timing to allow QRCode.js to complete
    }

    /**
     * Properly dispose of QR code instance for regeneration
     */
    disposeQRCode() {
        // Mark as generating to prevent interference
        this.isGenerating = true;
        
        try {
            // Clear the instance reference first
            if (this.qrcode) {
                this.qrcode = null;
            }
            
            // Get the QR container
            const qrElement = document.getElementById('qrcode');
            
            if (qrElement) {
                // Use requestAnimationFrame to ensure DOM is ready for manipulation
                requestAnimationFrame(() => {
                    // QRCode.js creates either canvas or img elements
                    // We need to remove them completely to prevent stacking
                    const canvases = qrElement.querySelectorAll('canvas');
                    const images = qrElement.querySelectorAll('img');
                    
                    // Remove all QR-related elements individually for better cleanup
                    canvases.forEach((canvas) => {
                        canvas.remove();
                    });
                    images.forEach((img) => {
                        img.remove();
                    });
                    
                    // Force clear any remaining content
                    qrElement.innerHTML = '';
                    
                    // Reset element state completely
                    qrElement.removeAttribute('style');
                    qrElement.className = '';
                    
                    // Force DOM reflow to ensure cleanup takes effect
                    qrElement.offsetHeight;
                });
            }
        } catch (error) {
            // Handle disposal error silently
        } finally {
            // Reset flag after a small delay to ensure async cleanup completes
            setTimeout(() => {
                this.isGenerating = false;
            }, 10);
        }
    }

    /**
     * Properly clear QR code instance and DOM elements (legacy method)
     */
    clearQRCode() {
        const qrElement = document.getElementById('qrcode');
        
        // Clear any existing QR code instance reference
        if (this.qrcode) {
            this.qrcode = null;
        }
        
        // Thoroughly clear the DOM element
        if (qrElement) {
            try {
                // Remove all child elements safely
                while (qrElement.firstChild) {
                    qrElement.removeChild(qrElement.firstChild);
                }
                
                // Reset any inline styles that might have been added
                qrElement.removeAttribute('style');
                
                // Clear innerHTML as final cleanup
                qrElement.innerHTML = '';
                
                // Reset any classes that might interfere
                qrElement.className = '';
            } catch (error) {
                // Handle clearing error silently - fallback to innerHTML clear
                qrElement.innerHTML = '';
            }
        }
    }

    /**
     * Get optimal error correction level based on data length
     */
    getOptimalErrorCorrectionLevel(dataLength) {
        // Return the highest error correction level that can fit the data
        if (dataLength <= this.QR_LIMITS.H) return QRCode.CorrectLevel.H;
        if (dataLength <= this.QR_LIMITS.Q) return QRCode.CorrectLevel.Q;
        if (dataLength <= this.QR_LIMITS.M) return QRCode.CorrectLevel.M;
        if (dataLength <= this.QR_LIMITS.L) return QRCode.CorrectLevel.L;
        return null; // Data too large for any QR code
    }

    /**
     * Get error correction level name
     */
    getErrorCorrectionName(level) {
        switch(level) {
            case QRCode.CorrectLevel.H: return 'High';
            case QRCode.CorrectLevel.Q: return 'Quartile';
            case QRCode.CorrectLevel.M: return 'Medium';
            case QRCode.CorrectLevel.L: return 'Low';
            default: return 'Unknown';
        }
    }

    /**
     * Create export canvas with QR code and description
     */
    createExportCanvas(callback) {
        const qrCanvas = document.querySelector('#qrcode canvas');
        const qrImg = document.querySelector('#qrcode img');
        const exportCanvas = document.getElementById('exportCanvas');
        const ctx = exportCanvas.getContext('2d');
        const currentQRData = this.app.getCurrentQRData();
        const customization = this.app.customizationManager.getSettings();
        
        // Get QR code source - for enhanced rendering, we need to create a new one
        let qrSource = qrCanvas || qrImg;
        
        // If we're using advanced rendering and need export, create export-quality version
        if (this.needsAdvancedRendering(customization)) {
            this.createAdvancedExportCanvas(callback);
            return;
        }
        
        if (!qrSource) {
            return;
        }
        
        // Calculate dimensions
        const qrSize = 256;
        const padding = 40; // White frame padding
        
        // Calculate description height based on actual line breaks
        let descriptionHeight = 0;
        let lineHeight = 25; // Default line height
        if (currentQRData.description) {
            lineHeight = Math.ceil(customization.descriptionSize * 1.4);
            const maxWidth = qrSize + (padding * 2) - 80;
            const tempCanvas = document.createElement('canvas');
            const tempCtx = tempCanvas.getContext('2d');
            const tempFontString = `${customization.descriptionWeight} ${customization.descriptionSize}px Inter, sans-serif`;
            tempCtx.font = tempFontString;
            
            // Split by actual line breaks first, then handle word wrapping
            const paragraphs = currentQRData.description.split('\n');
            let totalLines = 0;
            
            paragraphs.forEach(paragraph => {
                if (!paragraph.trim()) {
                    totalLines += 1; // Empty line
                    return;
                }
                
                const words = paragraph.trim().split(' ');
                let currentLine = '';
                let linesInParagraph = 0;
                
                for (let i = 0; i < words.length; i++) {
                    const testLine = currentLine + (currentLine ? ' ' : '') + words[i];
                    const metrics = tempCtx.measureText(testLine);
                    
                    if (metrics.width > maxWidth && currentLine) {
                        linesInParagraph++;
                        currentLine = words[i];
                    } else {
                        currentLine = testLine;
                    }
                }
                if (currentLine) {
                    linesInParagraph++;
                }
                totalLines += linesInParagraph;
            });
            
            descriptionHeight = Math.max(customization.descriptionSize * 2, totalLines * lineHeight + 40);
        }
        
        const totalWidth = qrSize + (padding * 2);
        const totalHeight = qrSize + (padding * 2) + descriptionHeight;
        
        // Set canvas size
        exportCanvas.width = totalWidth;
        exportCanvas.height = totalHeight;
        
        // Apply rounded corners clipping if corner radius > 0
        if (customization.cornerRadius > 0) {
            ctx.save();
            // Create rounded rectangle clipping path using arcTo for better rounded corners
            const radius = Math.min(customization.cornerRadius, totalWidth / 2, totalHeight / 2);
            ctx.beginPath();
            ctx.moveTo(radius, 0);
            ctx.arcTo(totalWidth, 0, totalWidth, totalHeight, radius);
            ctx.arcTo(totalWidth, totalHeight, 0, totalHeight, radius);
            ctx.arcTo(0, totalHeight, 0, 0, radius);
            ctx.arcTo(0, 0, totalWidth, 0, radius);
            ctx.closePath();
            ctx.clip();
        }
        
        // Fill background with custom frame color
        ctx.fillStyle = customization.frameColor;
        ctx.fillRect(0, 0, totalWidth, totalHeight);
        
        // Helper function to draw description
        const drawDescription = () => {
            if (!currentQRData.description) return;
            
            ctx.fillStyle = customization.descriptionColor;
            const fontString = `${customization.descriptionWeight} ${customization.descriptionSize}px Inter, sans-serif`;
            ctx.font = fontString;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'top';
            
            const text = currentQRData.description;
            const maxWidth = totalWidth - 80; // More padding for better look
            const lineHeight = Math.ceil(customization.descriptionSize * 1.4);
            const startY = padding + qrSize + 20; // Adjust starting position
            
            // Handle line breaks and word wrapping
            const paragraphs = text.split('\n');
            let allLines = [];
            
            paragraphs.forEach(paragraph => {
                if (!paragraph.trim()) {
                    allLines.push(''); // Empty line for spacing
                    return;
                }
                
                const words = paragraph.trim().split(' ');
                let currentLine = '';
                
                for (let i = 0; i < words.length; i++) {
                    const testLine = currentLine + (currentLine ? ' ' : '') + words[i];
                    const metrics = ctx.measureText(testLine);
                    
                    if (metrics.width > maxWidth && currentLine) {
                        allLines.push(currentLine);
                        currentLine = words[i];
                    } else {
                        currentLine = testLine;
                    }
                }
                if (currentLine) {
                    allLines.push(currentLine);
                }
            });
            
            // Calculate total text height for vertical centering in the description area
            const totalTextHeight = allLines.length * lineHeight;
            const textStartY = startY + (descriptionHeight - totalTextHeight) / 2 - 10;
            
            // Draw each line centered
            allLines.forEach((line, index) => {
                const y = textStartY + (index * lineHeight);
                if (line.trim()) { // Only draw text for non-empty lines
                    ctx.fillText(line.trim(), totalWidth / 2, y);
                }
            });
        };
        
        // Draw QR code
        if (qrCanvas) {
            ctx.drawImage(qrCanvas, padding, padding, qrSize, qrSize);
            drawDescription();
            
            // Restore canvas state if rounded corners were applied
            if (customization.cornerRadius > 0) {
                ctx.restore();
            }
            
            callback(exportCanvas);
        } else {
            // For img element, we need to load it first
            const tempImg = new Image();
            tempImg.onload = function() {
                ctx.drawImage(tempImg, padding, padding, qrSize, qrSize);
                drawDescription();
                
                // Restore canvas state if rounded corners were applied
                if (customization.cornerRadius > 0) {
                    ctx.restore();
                }
                
                callback(exportCanvas);
            };
            tempImg.src = qrImg.src;
        }
    }

    /**
     * Create advanced export canvas with high quality rendering
     */
    async createAdvancedExportCanvas(callback) {
        const currentQRData = this.app.getCurrentQRData();
        const customization = this.app.customizationManager.getSettings();
        
        try {
            // Generate high-quality version for export (larger size)
            // The enhanced QR renderer already handles logo frames correctly
            const exportCanvas = await this.qrRenderer.generateEnhancedQR(currentQRData.text, {
                correctLevel: currentQRData.errorCorrectionLevel || QRCode.CorrectLevel.H,
                size: 512 // Higher resolution for export
            });
            
            // Create final export canvas with description
            const finalCanvas = document.getElementById('exportCanvas');
            const ctx = finalCanvas.getContext('2d');
            
            // Calculate dimensions for description  
            let descriptionHeight = 0;
            let lineHeight = 25;
            if (currentQRData.description) {
                lineHeight = Math.ceil(customization.descriptionSize * 1.4);
                const maxWidth = exportCanvas.width + 80 - 80; // Match the description width calculation
                const tempCanvas = document.createElement('canvas');
                const tempCtx = tempCanvas.getContext('2d');
                const tempFontString = `${customization.descriptionWeight} ${customization.descriptionSize}px Inter, sans-serif`;
                tempCtx.font = tempFontString;
                
                // Calculate actual line count like in createExportCanvas
                const paragraphs = currentQRData.description.split('\n');
                let totalLines = 0;
                
                paragraphs.forEach(paragraph => {
                    if (!paragraph.trim()) {
                        totalLines += 1;
                        return;
                    }
                    
                    const words = paragraph.trim().split(' ');
                    let currentLine = '';
                    let linesInParagraph = 0;
                    
                    for (let i = 0; i < words.length; i++) {
                        const testLine = currentLine + (currentLine ? ' ' : '') + words[i];
                        const metrics = tempCtx.measureText(testLine);
                        
                        if (metrics.width > maxWidth && currentLine) {
                            linesInParagraph++;
                            currentLine = words[i];
                        } else {
                            currentLine = testLine;
                        }
                    }
                    if (currentLine) {
                        linesInParagraph++;
                    }
                    totalLines += linesInParagraph;
                });
                
                descriptionHeight = Math.max(customization.descriptionSize * 2, totalLines * lineHeight + 40);
            }
            
            const padding = 40;
            const qrSize = exportCanvas.width;
            const totalWidth = qrSize + (padding * 2);
            const totalHeight = qrSize + (padding * 2) + descriptionHeight;
            
            // Set canvas size
            finalCanvas.width = totalWidth;
            finalCanvas.height = totalHeight;
            
            // Apply corner radius clipping if needed
            if (customization.cornerRadius > 0) {
                ctx.save();
                const radius = Math.min(customization.cornerRadius, totalWidth / 2, totalHeight / 2);
                ctx.beginPath();
                ctx.moveTo(radius, 0);
                ctx.arcTo(totalWidth, 0, totalWidth, totalHeight, radius);
                ctx.arcTo(totalWidth, totalHeight, 0, totalHeight, radius);
                ctx.arcTo(0, totalHeight, 0, 0, radius);
                ctx.arcTo(0, 0, totalWidth, 0, radius);
                ctx.closePath();
                ctx.clip();
            }
            
            // Fill background with frame color
            ctx.fillStyle = customization.frameColor;
            ctx.fillRect(0, 0, totalWidth, totalHeight);
            
            // Draw the high-quality QR code (already includes logo frames from enhanced renderer)
            ctx.drawImage(exportCanvas, padding, padding);
            
            // Draw description if present
            if (currentQRData.description) {
                this.drawExportDescription(ctx, currentQRData.description, customization, 
                                         totalWidth, totalHeight, qrSize, padding);
            }
            
            // Restore context if corner radius was applied
            if (customization.cornerRadius > 0) {
                ctx.restore();
            }
            
            callback(finalCanvas);
            
        } catch (error) {
            console.error('Advanced export failed:', error);
            // Fallback to regular export but still use advanced if logo frames are present
            if (customization.logoImage !== null && customization.logoFrame !== 'none') {
                console.warn('Logo frames require advanced rendering, retrying...');
                // Try one more time with a different approach
                setTimeout(() => this.createAdvancedExportCanvas(callback), 100);
            } else {
                this.createExportCanvas(callback);
            }
        }
    }
    
    /**
     * Draw description text on export canvas
     */
    drawExportDescription(ctx, description, customization, totalWidth, totalHeight, qrSize, padding) {
        ctx.fillStyle = customization.descriptionColor;
        const fontString = `${customization.descriptionWeight} ${customization.descriptionSize}px Inter, sans-serif`;
        ctx.font = fontString;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        
        const maxWidth = totalWidth - 80;
        const lineHeight = Math.ceil(customization.descriptionSize * 1.4);
        const startY = padding + qrSize + 20;
        
        // Handle line breaks and word wrapping
        const paragraphs = description.split('\n');
        let allLines = [];
        
        paragraphs.forEach(paragraph => {
            if (!paragraph.trim()) {
                allLines.push('');
                return;
            }
            
            const words = paragraph.trim().split(' ');
            let currentLine = '';
            
            for (let i = 0; i < words.length; i++) {
                const testLine = currentLine + (currentLine ? ' ' : '') + words[i];
                const metrics = ctx.measureText(testLine);
                
                if (metrics.width > maxWidth && currentLine) {
                    allLines.push(currentLine);
                    currentLine = words[i];
                } else {
                    currentLine = testLine;
                }
            }
            if (currentLine) {
                allLines.push(currentLine);
            }
        });
        
        // Draw each line centered
        allLines.forEach((line, index) => {
            const y = startY + (index * lineHeight);
            if (line.trim()) {
                ctx.fillText(line.trim(), totalWidth / 2, y);
            }
        });
    }

    /**
     * Download QR code as PNG
     */
    download() {
        this.createExportCanvas((canvas) => {
            canvas.toBlob((blob) => {
                const link = document.createElement('a');
                
                // Generate filename based on content type
                let filename = this.generateFilename();
                
                link.download = filename;
                link.href = URL.createObjectURL(blob);
                link.click();
                URL.revokeObjectURL(link.href);
            });
        });
    }

    /**
     * Copy QR code to clipboard
     */
    async copy() {
        const successMessage = document.getElementById('successMessage');
        
        this.createExportCanvas(async (canvas) => {
            try {
                canvas.toBlob(async (blob) => {
                    if (navigator.clipboard && window.ClipboardItem) {
                        // Modern clipboard API
                        const item = new ClipboardItem({ 'image/png': blob });
                        await navigator.clipboard.write([item]);
                        
                        // Show success message
                        successMessage.style.display = 'block';
                        setTimeout(() => {
                            successMessage.style.display = 'none';
                        }, 3000);
                    } else {
                        // Fallback
                        alert('Your browser doesn\'t support copying images to clipboard. Please use the download button instead.');
                    }
                });
            } catch (err) {
                alert('Failed to copy QR code. Please use the download button instead.');
            }
        });
    }

    /**
     * Generate filename for download
     */
    generateFilename() {
        const currentQRData = this.app.getCurrentQRData();
        const customization = this.app.customizationManager.getSettings();
        let filename = 'qrcode';
        
        switch(currentQRData.type) {
            case 'url':
                try {
                    const url = currentQRData.text;
                    const hostname = new URL(url).hostname.replace('www.', '');
                    filename = `qrcode-url-${hostname}`;
                } catch (e) {
                    filename = 'qrcode-url';
                }
                break;
            case 'contact':
                const contactName = document.getElementById('contactName').value.trim();
                if (contactName) {
                    const safeName = contactName.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase();
                    filename = `qrcode-contact-${safeName}`;
                } else {
                    filename = 'qrcode-contact';
                }
                break;
            default:
                filename = 'qrcode';
                break;
        }
        
        // Add customization info to filename
        if (customization.qrColorDark !== '#000000' || customization.qrColorLight !== '#ffffff') {
            const darkColor = customization.qrColorDark.replace('#', '');
            const lightColor = customization.qrColorLight.replace('#', '');
            filename += `-${darkColor}-${lightColor}`;
        }
        if (customization.cornerRadius > 0) {
            filename += `-r${customization.cornerRadius}`;
        }
        filename += '.png';
        
        return filename;
    }
}