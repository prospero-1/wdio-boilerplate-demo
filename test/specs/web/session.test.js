const LoginPage = require('../../pageobjects/web/login.page');
const InventoryPage = require('../../pageobjects/web/inventory.page');
const CartPage = require('../../pageobjects/web/cart.page');
const assert = require('assert');
const { WEB_CREDENTIALS, TIMEOUTS } = require('../../constants');

/**
 * Session Persistence Tests
 *
 * Tests for cart state persistence, page refresh handling, and navigation
 * Credentials: standard_user / secret_sauce
 */
describe('Session Persistence Tests', () => {
    describe('Cart State Persistence', () => {
        before(async () => {
            // Fresh login
            await LoginPage.open();
            await LoginPage.login(WEB_CREDENTIALS.STANDARD_USER.username, WEB_CREDENTIALS.STANDARD_USER.password);
            await InventoryPage.inventoryContainer.waitForDisplayed({ timeout: TIMEOUTS.ELEMENT_WAIT });

            // Clear cart
            await InventoryPage.goToCart();
            await CartPage.cartContainer.waitForDisplayed({ timeout: TIMEOUTS.ELEMENT_WAIT });
            await CartPage.removeAllItems();
            await CartPage.continueShopping();
            await InventoryPage.inventoryContainer.waitForDisplayed({ timeout: TIMEOUTS.ELEMENT_WAIT });
        });

        it('should persist cart after page refresh', async () => {
            // Add 2 products
            await InventoryPage.addProductToCart(0);
            await InventoryPage.addProductToCart(0);

            // Verify badge shows 2
            let badgeCount = await InventoryPage.getCartBadgeCount();
            assert.strictEqual(badgeCount, 2, 'Cart should have 2 items before refresh');

            // Refresh page
            await browser.refresh();
            await InventoryPage.inventoryContainer.waitForDisplayed({ timeout: TIMEOUTS.ELEMENT_WAIT });

            // Verify cart still has 2 items
            badgeCount = await InventoryPage.getCartBadgeCount();
            assert.strictEqual(badgeCount, 2, 'Cart should still have 2 items after refresh');
        });

        it('should persist cart when navigating to cart and back', async () => {
            // Go to cart
            await InventoryPage.goToCart();
            await CartPage.cartContainer.waitForDisplayed({ timeout: TIMEOUTS.ELEMENT_WAIT });

            // Verify cart has items
            const itemCount = await CartPage.getItemCount();
            assert.ok(itemCount > 0, 'Cart should have items');

            // Go back to inventory
            await CartPage.continueShopping();
            await InventoryPage.inventoryContainer.waitForDisplayed({ timeout: TIMEOUTS.ELEMENT_WAIT });

            // Verify badge still shows correct count
            const badgeCount = await InventoryPage.getCartBadgeCount();
            assert.strictEqual(badgeCount, itemCount, 'Badge count should match cart item count');
        });

        it('should persist cart across direct URL navigation', async () => {
            // Get current cart count
            const originalCount = await InventoryPage.getCartBadgeCount();

            // Navigate directly to a product detail URL (item 4)
            await browser.url('/inventory-item.html?id=4');
            await browser.pause(500);

            // Navigate directly back to inventory
            await browser.url('/inventory.html');
            await InventoryPage.inventoryContainer.waitForDisplayed({ timeout: TIMEOUTS.ELEMENT_WAIT });

            // Verify cart badge still shows correct count
            const newCount = await InventoryPage.getCartBadgeCount();
            assert.strictEqual(newCount, originalCount, 'Cart should persist across URL navigation');
        });
    });
});
