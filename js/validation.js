/**
 * Input Validation and vCard Generation
 */

export class ValidationManager {
    constructor(app) {
        this.app = app;
    }

    /**
     * Validate URL format and add protocol if needed
     * @param {string} string - URL string to validate
     * @returns {string|false} Valid URL or false if invalid
     */
    isValidURL(string) {
        try {
            // If no protocol, add https://
            if (!string.match(/^https?:\/\//)) {
                string = 'https://' + string;
            }
            new URL(string);
            return string;
        } catch (_) {
            return false;
        }
    }

    /**
     * Generate vCard from contact data
     * @param {Object} contactData - Contact information object
     * @returns {string} vCard string
     */
    generateVCard(contactData) {
        // Create compact vCard 3.0 format
        let vcard = 'BEGIN:VCARD\nVERSION:3.0\n';
        
        // Full Name (required) - use simplified format
        if (contactData.name) {
            vcard += `FN:${contactData.name}\n`;
            // Only add N field if we have multiple name parts
            const nameParts = contactData.name.trim().split(' ');
            if (nameParts.length > 1) {
                const firstName = nameParts[0];
                const lastName = nameParts.slice(1).join(' ');
                vcard += `N:${lastName};${firstName}\n`;
            }
        }
        
        // Phone number - simplified
        if (contactData.phone) {
            vcard += `TEL:${contactData.phone}\n`;
        }
        
        // Email - simplified
        if (contactData.email) {
            vcard += `EMAIL:${contactData.email}\n`;
        }
        
        // Organization
        if (contactData.organization) {
            vcard += `ORG:${contactData.organization}\n`;
        }
        
        // Address - compact format, single line
        if (contactData.address) {
            // Replace newlines with commas for more compact format
            const addressCompact = contactData.address.replace(/\n+/g, ', ').trim();
            if (addressCompact) {
                vcard += `ADR:;;${addressCompact};;;;\n`;
            }
        }
        
        // Website
        if (contactData.website) {
            vcard += `URL:${contactData.website}\n`;
        }
        
        vcard += 'END:VCARD';
        
        return vcard;
    }

    /**
     * Validate URL tab input and prepare data
     * @returns {Object} Validation result object
     */
    validateURLTab() {
        const urlInput = document.getElementById('urlInput');
        const urlDescriptionInput = document.getElementById('urlDescriptionInput');
        
        let url = urlInput.value.trim();
        const description = urlDescriptionInput.value.replace(/^\s+|\s+$/g, '');
        
        if (!url) {
            return {
                success: false,
                errorMessage: 'Please enter a URL',
                errorElementId: 'urlErrorMessage',
                inputToFocus: 'urlInput'
            };
        }
        
        // Validate and potentially fix the URL
        const validatedURL = this.isValidURL(url);
        if (!validatedURL) {
            return {
                success: false,
                errorMessage: 'Please enter a valid URL',
                errorElementId: 'urlErrorMessage',
                inputToFocus: 'urlInput'
            };
        }
        
        // Update input with validated URL
        urlInput.value = validatedURL;
        
        return {
            success: true,
            qrText: validatedURL,
            description: description
        };
    }

    /**
     * Validate contact tab input and prepare data
     * @returns {Object} Validation result object
     */
    validateContactTab() {
        const contactName = document.getElementById('contactName').value.trim();
        const contactPhone = document.getElementById('contactPhone').value.trim();
        const contactEmail = document.getElementById('contactEmail').value.trim();
        const contactOrganization = document.getElementById('contactOrganization').value.trim();
        const contactAddress = document.getElementById('contactAddress').value.trim();
        const contactWebsite = document.getElementById('contactWebsite').value.trim();
        
        if (!contactName) {
            return {
                success: false,
                errorMessage: 'Please enter at least a name',
                errorElementId: 'contactErrorMessage',
                inputToFocus: 'contactName'
            };
        }
        
        // Validate website URL if provided
        let validatedWebsite = contactWebsite;
        if (contactWebsite && !this.isValidURL(contactWebsite)) {
            return {
                success: false,
                errorMessage: 'Please enter a valid website URL',
                errorElementId: 'contactErrorMessage',
                inputToFocus: 'contactWebsite'
            };
        }
        
        if (contactWebsite) {
            validatedWebsite = this.isValidURL(contactWebsite);
            document.getElementById('contactWebsite').value = validatedWebsite;
        }
        
        // Generate vCard
        const contactData = {
            name: contactName,
            phone: contactPhone,
            email: contactEmail,
            organization: contactOrganization,
            address: contactAddress,
            website: validatedWebsite
        };
        
        const qrText = this.generateVCard(contactData);
        let description = `Contact: ${contactName}`;
        if (contactOrganization) {
            description += ` (${contactOrganization})`;
        }
        
        return {
            success: true,
            qrText: qrText,
            description: description
        };
    }

    /**
     * Validate and prepare data based on current tab
     * @param {string} currentTab - Current active tab
     * @returns {Object} Validation result object
     */
    validateAndPrepareData(currentTab) {
        // Hide any existing error messages first
        const errorElements = document.querySelectorAll('.error-message');
        errorElements.forEach(element => {
            element.style.display = 'none';
        });

        switch(currentTab) {
            case 'url':
                return this.validateURLTab();
            case 'contact':
                return this.validateContactTab();
            default:
                return {
                    success: false,
                    errorMessage: 'Unknown tab type',
                    errorElementId: null,
                    inputToFocus: null
                };
        }
    }

    /**
     * Validate email format
     * @param {string} email - Email to validate
     * @returns {boolean} True if valid email format
     */
    isValidEmail(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    }

    /**
     * Validate phone number format (basic validation)
     * @param {string} phone - Phone number to validate
     * @returns {boolean} True if valid phone format
     */
    isValidPhone(phone) {
        // Basic phone validation - allows various formats
        const phoneRegex = /^[\+]?[0-9\s\-\(\)]{7,}$/;
        return phoneRegex.test(phone);
    }

    /**
     * Sanitize text input to prevent XSS
     * @param {string} text - Text to sanitize
     * @returns {string} Sanitized text
     */
    sanitizeText(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    /**
     * Get validation result for a specific field
     * @param {string} fieldType - Type of field to validate
     * @param {string} value - Value to validate
     * @returns {Object} Validation result
     */
    validateField(fieldType, value) {
        switch(fieldType) {
            case 'email':
                return {
                    isValid: value === '' || this.isValidEmail(value),
                    message: 'Please enter a valid email address'
                };
            case 'phone':
                return {
                    isValid: value === '' || this.isValidPhone(value),
                    message: 'Please enter a valid phone number'
                };
            case 'url':
                return {
                    isValid: value === '' || this.isValidURL(value) !== false,
                    message: 'Please enter a valid URL'
                };
            default:
                return { isValid: true, message: '' };
        }
    }
}