/**
 * Web Product Details Page Object
 *
 * SauceDemo individual product page
 */
class ProductDetailsPage {
    // Container
    get detailsContainer() { return $('.inventory_details_container'); }

    // Product info
    get productName() { return $('.inventory_details_name'); }
    get productDescription() { return $('.inventory_details_desc'); }
    get productPrice() { return $('.inventory_details_price'); }
    get productImage() { return $('.inventory_details_img'); }

    // Actions
    get addToCartButton() { return $('[data-test^="add-to-cart"]'); }
    get removeButton() { return $('[data-test^="remove"]'); }
    get backButton() { return $('[data-test="back-to-products"]'); }

    /**
     * Check if product details page is displayed
     */
    async isDisplayed() {
        try {
            await this.detailsContainer.waitForDisplayed({ timeout: 10000 });
            return true;
        } catch (error) {
            return false;
        }
    }

    /**
     * Get product name
     */
    async getProductName() {
        await this.productName.waitForDisplayed({ timeout: 5000 });
        return await this.productName.getText();
    }

    /**
     * Get product description
     */
    async getProductDescription() {
        await this.productDescription.waitForDisplayed({ timeout: 10000 });
        return await this.productDescription.getText();
    }

    /**
     * Get product price as number
     */
    async getProductPrice() {
        await this.productPrice.waitForDisplayed({ timeout: 10000 });
        const priceText = await this.productPrice.getText();
        return parseFloat(priceText.replace('$', ''));
    }

    /**
     * Check if product image is displayed
     */
    async isImageDisplayed() {
        try {
            await this.productImage.waitForDisplayed({ timeout: 5000 });
            return await this.productImage.isDisplayed();
        } catch (error) {
            return false;
        }
    }

    /**
     * Add product to cart from details page
     */
    async addToCart() {
        await this.addToCartButton.click();
    }

    /**
     * Remove product from cart on details page
     */
    async removeFromCart() {
        await this.removeButton.click();
    }

    /**
     * Check if add to cart button is displayed (vs remove button)
     */
    async isAddToCartButtonDisplayed() {
        try {
            return await this.addToCartButton.isDisplayed();
        } catch (error) {
            return false;
        }
    }

    /**
     * Go back to products list
     */
    async goBack() {
        await this.backButton.waitForClickable({ timeout: 10000 });
        await this.backButton.click();
    }
}

module.exports = new ProductDetailsPage();
