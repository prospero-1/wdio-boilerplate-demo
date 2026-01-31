const MobilePage = require('./base.page');

/**
 * Mobile App Cart Page Object
 *
 * Configured for SauceLabs My Demo App RN
 * https://github.com/saucelabs/my-demo-app-rn
 *
 * Handles both Android and iOS with platform-specific selectors
 */
class CartPage extends MobilePage {
    // Platform-adaptive selectors
    get cartScreen() {
        // Same accessibility ID on both platforms
        return $('~cart screen');
    }

    get productRows() {
        // Same accessibility ID on both platforms
        return $$('~product row');
    }

    get productTitles() {
        // Same accessibility ID on both platforms
        return $$('~product label');
    }

    get productPrices() {
        // Same accessibility ID on both platforms
        return $$('~product price');
    }

    get removeButtons() {
        // Same accessibility ID on both platforms
        return $$('~remove item');
    }

    get totalPrice() {
        // Same accessibility ID on both platforms
        return $('~total price');
    }

    get proceedToCheckoutButton() {
        // Same accessibility ID on both platforms
        return $('~Proceed To Checkout button');
    }

    get goShoppingButton() {
        // Shown when cart is empty
        return $('~Go Shopping button');
    }

    get menuButton() {
        // iOS uses a tab bar, Android uses hamburger menu
        if (this.isIOS) {
            return $('~tab bar option menu');
        }
        return $('~open menu');
    }

    /**
     * Wait for cart screen to load
     */
    async waitForLoad() {
        await driver.pause(1000);
        // Cart screen should be visible (even if empty)
        await this.cartScreen.waitForDisplayed({ timeout: 10000 });
    }

    /**
     * Check if cart screen is displayed
     */
    async isDisplayed() {
        try {
            await this.cartScreen.waitForDisplayed({ timeout: 5000 });
            return true;
        } catch (error) {
            return false;
        }
    }

    /**
     * Get number of items in cart
     */
    async getItemCount() {
        const items = await this.productRows;
        return items.length;
    }

    /**
     * Check if cart is empty
     */
    async isEmpty() {
        const count = await this.getItemCount();
        return count === 0;
    }

    /**
     * Remove item by index (0-based)
     */
    async removeItem(index = 0) {
        const buttons = await this.removeButtons;
        if (buttons[index]) {
            await buttons[index].click();
            await driver.pause(500);
        }
    }

    /**
     * Get total price text
     */
    async getTotalPrice() {
        try {
            const total = await this.totalPrice;
            await total.waitForDisplayed({ timeout: 5000 });
            return await total.getText();
        } catch (error) {
            return '$0.00';
        }
    }

    /**
     * Proceed to checkout
     */
    async proceedToCheckout() {
        await this.proceedToCheckoutButton.waitForDisplayed({ timeout: 5000 });
        await this.proceedToCheckoutButton.click();
    }

    /**
     * Go shopping (when cart is empty)
     */
    async goShopping() {
        await this.goShoppingButton.waitForDisplayed({ timeout: 5000 });
        await this.goShoppingButton.click();
    }
}

module.exports = new CartPage();
