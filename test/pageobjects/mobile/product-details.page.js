const MobilePage = require('./base.page');

/**
 * Mobile App Product Details Page Object
 *
 * Configured for SauceLabs My Demo App RN
 * Handles both Android and iOS with platform-specific selectors
 */
class ProductDetailsPage extends MobilePage {
    // Product info
    get productTitle() {
        return $('~product title');
    }

    get productPrice() {
        return $('~product price');
    }

    get productDescription() {
        return $('~product description');
    }

    // Actions
    get addToCartButton() {
        return $('~Add To Cart button');
    }

    get backButton() {
        // Try multiple selectors
        return $('~Navigate up');
    }

    // Quantity controls (if available)
    get quantityMinusButton() {
        return $('~counter minus button');
    }

    get quantityPlusButton() {
        return $('~counter plus button');
    }

    get quantityValue() {
        return $('~counter amount');
    }

    /**
     * Check if product details screen is displayed
     */
    async isDisplayed() {
        try {
            await this.addToCartButton.waitForDisplayed({ timeout: 10000 });
            return true;
        } catch (error) {
            return false;
        }
    }

    /**
     * Get product title
     */
    async getProductTitle() {
        try {
            await this.productTitle.waitForDisplayed({ timeout: 5000 });
            return await this.productTitle.getText();
        } catch (error) {
            return '';
        }
    }

    /**
     * Get product price
     */
    async getProductPrice() {
        try {
            await this.productPrice.waitForDisplayed({ timeout: 5000 });
            return await this.productPrice.getText();
        } catch (error) {
            return '';
        }
    }

    /**
     * Get product description
     */
    async getProductDescription() {
        try {
            return await this.productDescription.getText();
        } catch (error) {
            return '';
        }
    }

    /**
     * Add product to cart
     */
    async addToCart() {
        await this.addToCartButton.click();
        await driver.pause(500);
    }

    /**
     * Go back to products list
     */
    async goBack() {
        try {
            // Try standard back button first
            const backBtn = await this.backButton;
            if (await backBtn.isDisplayed().catch(() => false)) {
                await backBtn.click();
            } else {
                // Use device back button
                await driver.back();
            }
        } catch (error) {
            await driver.back();
        }
        await driver.pause(500);
    }

    /**
     * Increase quantity
     */
    async increaseQuantity() {
        await this.quantityPlusButton.click();
        await driver.pause(300);
    }

    /**
     * Decrease quantity
     */
    async decreaseQuantity() {
        await this.quantityMinusButton.click();
        await driver.pause(300);
    }

    /**
     * Get current quantity
     */
    async getQuantity() {
        const text = await this.quantityValue.getText();
        return parseInt(text, 10);
    }
}

module.exports = new ProductDetailsPage();
