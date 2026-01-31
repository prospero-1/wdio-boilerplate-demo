const ProductsPage = require('../../pageobjects/mobile/products.page');
const assert = require('assert');
const { TIMEOUTS } = require('../../constants');

/**
 * Mobile Products Tests for SauceLabs My Demo App RN
 *
 * The app opens directly to the product catalog.
 * These tests verify the products screen displays correctly.
 */
describe('Mobile App Products Tests', () => {
    before(async () => {
        // Wait for app to load
        await ProductsPage.waitForLoad();
    });

    it('should display the products screen on app load', async () => {
        const isDisplayed = await ProductsPage.isDisplayed();
        assert.strictEqual(isDisplayed, true, 'Products screen should be displayed');
    });

    it('should show products in the catalog', async () => {
        const productCount = await ProductsPage.getProductCount();
        assert.ok(productCount > 0, `Should have products displayed, found: ${productCount}`);
    });

    it('should be able to tap on a product', async () => {
        // Tap first product to go to product details
        await ProductsPage.tapFirstProduct();

        // Wait for product detail screen (has "Add To Cart" button)
        const addToCartButton = await $('~Add To Cart button');
        await addToCartButton.waitForDisplayed({ timeout: 10000 });

        const isDisplayed = await addToCartButton.isDisplayed();
        assert.strictEqual(isDisplayed, true, 'Should see Add To Cart button on product detail');
    });

    it('should add product to cart and navigate to cart', async () => {
        // Click Add To Cart
        const addToCartButton = await $('~Add To Cart button');
        await addToCartButton.click();
        await driver.pause(1000);

        // Navigate to cart via cart button (uses page object for platform-specific selector)
        const cartButton = await ProductsPage.cartBadge;
        await cartButton.waitForDisplayed({ timeout: 5000 });
        await cartButton.click();
        await driver.pause(1000);

        // Verify we're on cart screen - should show the item we added
        const cartItem = await $('~product row');
        await cartItem.waitForDisplayed({ timeout: 10000 });

        const isInCart = await cartItem.isDisplayed();
        assert.strictEqual(isInCart, true, 'Product should be visible in cart');
    });
});
