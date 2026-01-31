const LoginPage = require('../../pageobjects/web/login.page');
const InventoryPage = require('../../pageobjects/web/inventory.page');
const CartPage = require('../../pageobjects/web/cart.page');
const assert = require('assert');
const { WEB_CREDENTIALS, TIMEOUTS } = require('../../constants');

/**
 * Web Cart Tests
 *
 * Tests for cart functionality including remove item
 * Target: SauceDemo (saucedemo.com)
 */
describe('Web Cart Tests', () => {
    beforeEach(async () => {
        // Fresh login for each test to ensure session validity on all browsers
        await LoginPage.open();
        await LoginPage.login(WEB_CREDENTIALS.STANDARD_USER.username, WEB_CREDENTIALS.STANDARD_USER.password);
        await InventoryPage.inventoryContainer.waitForDisplayed({ timeout: TIMEOUTS.ELEMENT_WAIT });

        // Clear any existing cart items
        await InventoryPage.goToCart();
        await CartPage.cartContainer.waitForDisplayed({ timeout: TIMEOUTS.ELEMENT_WAIT });
        await CartPage.removeAllItems();

        // Return to inventory
        await CartPage.continueShopping();
        await InventoryPage.inventoryContainer.waitForDisplayed({ timeout: TIMEOUTS.ELEMENT_WAIT });
    });

    describe('Remove from Cart', () => {
        it('should remove single item from cart', async () => {
            // Add 2 products
            await InventoryPage.addProductToCart(0);
            await InventoryPage.addProductToCart(1);

            // Go to cart
            await InventoryPage.goToCart();
            await CartPage.cartContainer.waitForDisplayed({ timeout: TIMEOUTS.ELEMENT_WAIT });

            // Verify 2 items
            const initialCount = await CartPage.getItemCount();
            assert.strictEqual(initialCount, 2, 'Should have 2 items in cart');

            // Remove first item
            await CartPage.removeItem(0);
            await browser.pause(500);

            // Verify 1 item remains
            const newCount = await CartPage.getItemCount();
            assert.strictEqual(newCount, 1, 'Should have 1 item after removal');
        });

        it('should show empty cart after removing all items', async () => {
            // Add 1 product
            await InventoryPage.addProductToCart(0);

            // Go to cart
            await InventoryPage.goToCart();
            await CartPage.cartContainer.waitForDisplayed({ timeout: TIMEOUTS.ELEMENT_WAIT });

            // Verify 1 item
            const initialCount = await CartPage.getItemCount();
            assert.strictEqual(initialCount, 1, 'Should have 1 item in cart');

            // Remove the item
            await CartPage.removeItem(0);
            await browser.pause(500);

            // Verify cart is empty
            const finalCount = await CartPage.getItemCount();
            assert.strictEqual(finalCount, 0, 'Cart should be empty after removing all items');
        });

        it('should update cart badge after removal', async () => {
            // Add 2 products
            await InventoryPage.addProductToCart(0);
            await InventoryPage.addProductToCart(1);

            let badgeCount = await InventoryPage.getCartBadgeCount();
            assert.strictEqual(badgeCount, 2, 'Badge should show 2');

            // Go to cart and remove one item
            await InventoryPage.goToCart();
            await CartPage.cartContainer.waitForDisplayed({ timeout: TIMEOUTS.ELEMENT_WAIT });
            await CartPage.removeItem(0);
            await browser.pause(500);

            // Go back to inventory and check badge
            await CartPage.continueShopping();
            await InventoryPage.inventoryContainer.waitForDisplayed({ timeout: TIMEOUTS.ELEMENT_WAIT });

            badgeCount = await InventoryPage.getCartBadgeCount();
            assert.strictEqual(badgeCount, 1, 'Badge should show 1 after removal');
        });
    });
});
