const ProductsPage = require('../../pageobjects/mobile/products.page');
const CartPage = require('../../pageobjects/mobile/cart.page');
const assert = require('assert');
const { TIMEOUTS } = require('../../constants');

/**
 * Mobile Cart Tests for SauceLabs My Demo App RN
 *
 * Tests cart functionality: viewing items, removing items, proceeding to checkout.
 */
describe('Mobile App Cart Tests', () => {
    before(async () => {
        // Wait for app to load
        await ProductsPage.waitForLoad();

        // Add a product to cart first
        await ProductsPage.tapFirstProduct();
        const addToCartButton = await $('~Add To Cart button');
        await addToCartButton.waitForDisplayed({ timeout: TIMEOUTS.ELEMENT_WAIT });
        await addToCartButton.click();
        await driver.pause(1000);

        // Navigate to cart
        const cartButton = await ProductsPage.cartBadge;
        await cartButton.click();
        await CartPage.waitForLoad();
    });

    it('should display the cart screen', async () => {
        const isDisplayed = await CartPage.isDisplayed();
        assert.strictEqual(isDisplayed, true, 'Cart screen should be displayed');
    });

    it('should show items in cart', async () => {
        const itemCount = await CartPage.getItemCount();
        assert.ok(itemCount > 0, `Cart should have items, found: ${itemCount}`);
    });

    it('should display total price', async () => {
        const totalPrice = await CartPage.getTotalPrice();
        assert.ok(totalPrice.includes('$'), `Total price should include $, got: ${totalPrice}`);
    });

    it('should be able to remove item from cart', async () => {
        const initialCount = await CartPage.getItemCount();
        await CartPage.removeItem(0);
        await driver.pause(1000);

        const newCount = await CartPage.getItemCount();
        assert.strictEqual(newCount, initialCount - 1, `Item count should decrease from ${initialCount} to ${initialCount - 1}`);
    });
});
