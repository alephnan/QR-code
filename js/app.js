/**
 * Main application initialization and coordination
 */

import { TabManager } from './tabs.js';
import { CustomizationManager } from './customization.js';
import { QRGenerator } from './qr-generator.js';
import { ValidationManager } from './validation.js';

class QRCodeApp {
    constructor() {
        this.currentQRData = null;
        this.currentTab = 'url';
        
        // Initialize managers
        this.tabManager = new TabManager(this);
        this.customizationManager = new CustomizationManager(this);
        this.qrGenerator = new QRGenerator(this);
        this.validationManager = new ValidationManager(this);
        
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.focusInitialInput();
        
        // Initialize customization UI state
        setTimeout(() => {
            this.customizationManager.initializeUIState();
        }, 100);
    }

    setupEventListeners() {
        // Main generate button
        document.getElementById('generateBtn').addEventListener('click', () => {
            this.generateQR();
        });

        // Enter key listeners for single-line inputs
        this.setupEnterKeyListeners();

        // Input event listeners for clearing error messages
        this.setupErrorClearingListeners();

        // Character count update for address field
        document.getElementById('contactAddress').addEventListener('input', () => {
            this.updateAddressCharCount();
        });
    }

    setupEnterKeyListeners() {
        const inputs = [
            'urlInput', 'contactName', 'contactPhone', 
            'contactEmail', 'contactOrganization', 'contactWebsite'
        ];

        inputs.forEach(inputId => {
            const input = document.getElementById(inputId);
            input.addEventListener('keypress', (e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    this.generateQR();
                }
            });
        });
    }

    setupErrorClearingListeners() {
        const urlInput = document.getElementById('urlInput');
        const urlError = document.getElementById('urlErrorMessage');
        if (urlInput && urlError) {
            urlInput.addEventListener('input', () => {
                urlError.style.display = 'none';
            });
        }

        const contactError = document.getElementById('contactErrorMessage');
        const contactInputs = [
            'contactName',
            'contactPhone',
            'contactEmail',
            'contactOrganization',
            'contactAddress',
            'contactWebsite'
        ];

        contactInputs.forEach(inputId => {
            const input = document.getElementById(inputId);
            if (input && contactError) {
                input.addEventListener('input', () => {
                    contactError.style.display = 'none';
                });
            }
        });
    }

    focusInitialInput() {
        // Focus on the URL input since URL tab is default
        document.getElementById('urlInput').focus();
    }

    updateAddressCharCount() {
        const addressField = document.getElementById('contactAddress');
        const charCountDiv = document.getElementById('addressCharCount');
        const currentLength = addressField.value.length;
        const maxLength = addressField.getAttribute('maxlength') || 200;
        
        charCountDiv.textContent = `${currentLength}/${maxLength} characters`;
        
        // Update styling based on usage
        charCountDiv.classList.remove('warning', 'danger');
        if (currentLength > maxLength * 0.9) {
            charCountDiv.classList.add('danger');
        } else if (currentLength > maxLength * 0.7) {
            charCountDiv.classList.add('warning');
        }
    }

    generateQR() {
        this.qrGenerator.generate();
    }

    // Getters for managers to access shared data
    getCurrentTab() {
        return this.currentTab;
    }

    setCurrentTab(tab) {
        this.currentTab = tab;
    }

    getCurrentQRData() {
        return this.currentQRData;
    }

    setCurrentQRData(data) {
        this.currentQRData = data;
    }
}

// Global functions for HTML onclick handlers
window.generateQR = () => app.generateQR();
window.downloadQR = () => app.qrGenerator.download();
window.copyQR = () => app.qrGenerator.copy();
window.toggleCustomization = () => app.customizationManager.toggle();
window.resetCustomization = () => app.customizationManager.reset();

// Initialize the application
const app = new QRCodeApp();
