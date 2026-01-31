/**
 * Web Inventory Page Object
 *
 * SauceDemo product listing page (displayed after login)
 */
class InventoryPage {
    // Container
    get inventoryContainer() { return $('.inventory_container'); }
    get inventoryList() { return $('.inventory_list'); }

    // Products
    get productItems() { return $$('.inventory_item'); }
    get productNames() { return $$('.inventory_item_name'); }
    get productPrices() { return $$('.inventory_item_price'); }
    get productImages() { return $$('.inventory_item_img'); }

    // Sort dropdown
    get sortDropdown() { return $('[data-test="product-sort-container"]'); }

    // Add to cart buttons (all products)
    get addToCartButtons() { return $$('[data-test^="add-to-cart"]'); }

    // Cart
    get cartBadge() { return $('.shopping_cart_badge'); }
    get cartLink() { return $('.shopping_cart_link'); }

    // Menu
    get menuButton() { return $('#react-burger-menu-btn'); }
    get logoutLink() { return $('#logout_sidebar_link'); }

    /**
     * Check if inventory page is displayed
     */
    async isDisplayed() {
        try {
            await this.inventoryContainer.waitForDisplayed({ timeout: 10000 });
            return true;
        } catch (error) {
            return false;
        }
    }

    /**
     * Get count of products displayed
     */
    async getProductCount() {
        const items = await this.productItems;
        return items.length;
    }

    /**
     * Get all product names
     */
    async getProductNames() {
        const names = await this.productNames;
        const nameTexts = [];
        for (const name of names) {
            nameTexts.push(await name.getText());
        }
        return nameTexts;
    }

    /**
     * Get all product prices as numbers
     */
    async getProductPrices() {
        const prices = await this.productPrices;
        const priceValues = [];
        for (const price of prices) {
            const text = await price.getText();
            // Remove $ and convert to number
            priceValues.push(parseFloat(text.replace('$', '')));
        }
        return priceValues;
    }

    /**
     * Sort products by option value
     * @param {string} value - 'az', 'za', 'lohi', 'hilo'
     */
    async sortBy(value) {
        await this.sortDropdown.waitForDisplayed({ timeout: 10000 });
        await this.sortDropdown.selectByAttribute('value', value);
        await browser.pause(500); // Wait for re-render
    }

    /**
     * Add product to cart by index (0-based)
     */
    async addProductToCart(index = 0) {
        const buttons = await this.addToCartButtons;
        if (buttons[index]) {
            await buttons[index].click();
        }
    }

    /**
     * Add product to cart by name
     */
    async addProductToCartByName(productName) {
        const names = await this.productNames;
        for (let i = 0; i < names.length; i++) {
            const text = await names[i].getText();
            if (text.toLowerCase().includes(productName.toLowerCase())) {
                await this.addProductToCart(i);
                return;
            }
        }
        throw new Error(`Product "${productName}" not found`);
    }

    /**
     * Get cart badge count
     */
    async getCartBadgeCount() {
        try {
            const badge = await this.cartBadge;
            if (await badge.isDisplayed()) {
                const text = await badge.getText();
                return parseInt(text, 10);
            }
        } catch (error) {
            // Badge not visible
        }
        return 0;
    }

    /**
     * Click cart to go to cart page
     */
    async goToCart() {
        await this.cartLink.click();
    }

    /**
     * Logout via menu
     */
    async logout() {
        await this.menuButton.waitForClickable({ timeout: 10000 });
        await this.menuButton.click();
        await browser.pause(500); // Wait for menu animation
        await this.logoutLink.waitForDisplayed({ timeout: 10000 });
        await this.logoutLink.waitForClickable({ timeout: 5000 });
        await this.logoutLink.click();
    }

    /**
     * Click on product by index to view details
     * @param {number} index - 0-based index
     */
    async clickProductByIndex(index = 0) {
        const names = await this.productNames;
        if (names[index]) {
            await names[index].waitForClickable({ timeout: 10000 });
            await names[index].click();
            await browser.pause(1000); // Wait for page navigation
        }
    }

    /**
     * Click on product by name to view details
     * @param {string} productName - Full or partial product name
     */
    async clickProductByName(productName) {
        const names = await this.productNames;
        for (const name of names) {
            const text = await name.getText();
            if (text.toLowerCase().includes(productName.toLowerCase())) {
                await name.click();
                return;
            }
        }
        throw new Error(`Product "${productName}" not found`);
    }
}

module.exports = new InventoryPage();
