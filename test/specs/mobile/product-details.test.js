const ProductsPage = require('../../pageobjects/mobile/products.page');
const ProductDetailsPage = require('../../pageobjects/mobile/product-details.page');
const assert = require('assert');

/**
 * Mobile Product Details Tests for SauceLabs My Demo App RN
 *
 * Tests for viewing individual product details
 */
describe('Mobile App Product Details Tests', () => {
    before(async () => {
        // Wait for app to load
        await ProductsPage.waitForLoad();
    });

    beforeEach(async () => {
        // Ensure we're on products screen
        // Try to navigate back if on another screen
        try {
            const isOnProducts = await ProductsPage.isDisplayed();
            if (!isOnProducts) {
                await driver.back();
                await driver.pause(500);
            }
        } catch (e) {
            // Ignore
        }
        await ProductsPage.waitForLoad();
    });

    describe('Product Details Display', () => {
        it('should display product details when tapping on product', async () => {
            await ProductsPage.tapFirstProduct();

            const isDisplayed = await ProductDetailsPage.isDisplayed();
            assert.strictEqual(isDisplayed, true, 'Product details should be displayed');
        });

        it('should display product price', async () => {
            await ProductsPage.tapFirstProduct();

            const price = await ProductDetailsPage.getProductPrice();
            assert.ok(price.includes('$'), `Price should include $, got: ${price}`);
        });

        it('should display Add To Cart button', async () => {
            await ProductsPage.tapFirstProduct();

            const addButton = await ProductDetailsPage.addToCartButton;
            const isDisplayed = await addButton.isDisplayed();
            assert.strictEqual(isDisplayed, true, 'Add To Cart button should be displayed');
        });
    });

    describe('Product Details Actions', () => {
        it('should add product to cart from details', async () => {
            await ProductsPage.tapFirstProduct();
            await ProductDetailsPage.addToCart();

            // Navigate back and check cart badge
            await ProductDetailsPage.goBack();
            await ProductsPage.waitForLoad();

            const cartCount = await ProductsPage.getCartBadgeCount();
            assert.ok(cartCount > 0, 'Cart should have at least 1 item');
        });

        it('should navigate back to products list', async () => {
            await ProductsPage.tapFirstProduct();
            await ProductDetailsPage.goBack();

            const isProductsDisplayed = await ProductsPage.isDisplayed();
            assert.strictEqual(isProductsDisplayed, true, 'Should be back on products screen');
        });
    });
});
