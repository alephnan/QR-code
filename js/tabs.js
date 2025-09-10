/**
 * Tab Switching Functionality
 */

export class TabManager {
    constructor(app) {
        this.app = app;
        this.init();
    }

    init() {
        this.setupTabButtons();
    }

    setupTabButtons() {
        // Add event listeners for tab switching
        document.querySelectorAll('.tab-button').forEach(button => {
            button.addEventListener('click', () => {
                this.switchTab(button.dataset.tab);
            });
        });
    }

    /**
     * Switch to a specific tab
     * @param {string} tabName - Name of the tab to switch to ('url' or 'contact')
     */
    switchTab(tabName) {
        // Update current tab in app
        this.app.setCurrentTab(tabName);
        
        // Update tab buttons
        document.querySelectorAll('.tab-button').forEach(button => {
            button.classList.toggle('active', button.dataset.tab === tabName);
        });
        
        // Update tab panels
        document.querySelectorAll('.tab-panel').forEach(panel => {
            panel.classList.toggle('active', panel.dataset.panel === tabName);
        });
        
        // Focus appropriate input after tab switch
        setTimeout(() => {
            this.focusTabInput(tabName);
        }, 100);
    }

    /**
     * Focus the main input for the active tab
     * @param {string} tabName - Name of the tab
     */
    focusTabInput(tabName) {
        switch(tabName) {
            case 'url':
                document.getElementById('urlInput').focus();
                break;
            case 'contact':
                document.getElementById('contactName').focus();
                break;
        }
    }

    /**
     * Get the currently active tab
     * @returns {string} Current tab name
     */
    getCurrentTab() {
        return this.app.getCurrentTab();
    }
}