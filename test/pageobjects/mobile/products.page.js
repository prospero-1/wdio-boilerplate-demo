const MobilePage = require('./base.page');

/**
 * Mobile App Products Page Object
 *
 * Configured for SauceLabs My Demo App RN
 * https://github.com/saucelabs/my-demo-app-rn
 *
 * Handles both Android and iOS with platform-specific selectors
 * This is the first screen shown when the app loads
 */
class ProductsPage extends MobilePage {
    // Platform-adaptive selectors
    get productsScreen() {
        // iOS uses "Products", Android uses "products screen"
        if (this.isIOS) {
            return $('~Products');
        }
        return $('~products screen');
    }

    get menuButton() {
        // iOS uses a tab bar, Android uses hamburger menu
        if (this.isIOS) {
            return $('~tab bar option menu');
        }
        return $('~open menu');
    }

    get productItems() {
        // Same accessibility ID on both platforms
        return $$('~store item');
    }

    get productNames() {
        // Same accessibility ID on both platforms
        return $$('~store item text');
    }

    get productPrices() {
        // Same accessibility ID on both platforms
        return $$('~store item price');
    }

    get cartBadge() {
        // iOS uses tab bar, Android uses header icon
        if (this.isIOS) {
            return $('~tab bar option cart');
        }
        return $('~cart badge');
    }

    /**
     * Wait for products screen to load
     */
    async waitForLoad() {
        // Wait for the app to fully load
        await driver.pause(3000);

        // Wait for products screen to appear
        await this.productsScreen.waitForDisplayed({ timeout: 15000 });
    }

    /**
     * Check if products screen is displayed
     */
    async isDisplayed() {
        try {
            await this.productsScreen.waitForDisplayed({ timeout: 10000 });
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
     * Get cart badge count (0 if not visible)
     */
    async getCartBadgeCount() {
        try {
            const badge = await this.cartBadge;
            if (await badge.isDisplayed()) {
                const text = await badge.getText();
                return parseInt(text, 10) || 0;
            }
        } catch (error) {
            // Badge not visible = 0 items
        }
        return 0;
    }

    /**
     * Tap on first product to view details
     */
    async tapFirstProduct() {
        const items = await this.productItems;
        if (items.length > 0) {
            await items[0].click();
        }
    }

    /**
     * Go to cart via cart badge
     */
    async goToCart() {
        await this.cartBadge.click();
    }
}

module.exports = new ProductsPage();
