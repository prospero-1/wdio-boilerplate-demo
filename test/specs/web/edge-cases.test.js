const LoginPage = require('../../pageobjects/web/login.page');
const InventoryPage = require('../../pageobjects/web/inventory.page');
const CartPage = require('../../pageobjects/web/cart.page');
const CheckoutPage = require('../../pageobjects/web/checkout.page');
const assert = require('assert');
const { WEB_CREDENTIALS, TIMEOUTS } = require('../../constants');

/**
 * Edge Cases Tests
 *
 * Tests for boundary conditions and unusual user flows
 * Credentials: standard_user / secret_sauce
 */
describe('Edge Cases Tests', () => {
    describe('Empty Cart Checkout', () => {
        before(async () => {
            await LoginPage.open();
            await LoginPage.login(WEB_CREDENTIALS.STANDARD_USER.username, WEB_CREDENTIALS.STANDARD_USER.password);
            await InventoryPage.inventoryContainer.waitForDisplayed({ timeout: TIMEOUTS.ELEMENT_WAIT });

            // Ensure cart is empty
            await InventoryPage.goToCart();
            await CartPage.cartContainer.waitForDisplayed({ timeout: TIMEOUTS.ELEMENT_WAIT });
            await CartPage.removeAllItems();
        });

        it('should allow checkout button click with empty cart', async () => {
            // Empty cart should still allow navigation to checkout
            await CartPage.checkout();

            // Should reach checkout info page
            const onInfoStep = await CheckoutPage.isOnInfoStep();
            assert.strictEqual(onInfoStep, true, 'Should reach checkout info step even with empty cart');
        });
    });

    describe('Add/Remove Same Product', () => {
        before(async () => {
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

        it('should handle add-remove-add cycle correctly', async () => {
            // Add first product
            await InventoryPage.addProductToCart(0);
            let badgeCount = await InventoryPage.getCartBadgeCount();
            assert.strictEqual(badgeCount, 1, 'Cart should have 1 item after first add');

            // Click remove (button changes to "Remove" after adding)
            const removeButtons = await $$('[data-test^="remove"]');
            if (removeButtons.length > 0) {
                await removeButtons[0].click();
            }
            badgeCount = await InventoryPage.getCartBadgeCount();
            assert.strictEqual(badgeCount, 0, 'Cart should be empty after remove');

            // Add again
            await InventoryPage.addProductToCart(0);
            badgeCount = await InventoryPage.getCartBadgeCount();
            assert.strictEqual(badgeCount, 1, 'Cart should have 1 item after re-adding');
        });
    });

    describe('Direct URL Access', () => {
        it('should redirect to login when accessing cart without auth', async () => {
            // Delete all cookies to clear session
            await browser.deleteCookies();

            // Try to access cart directly
            await browser.url('/cart.html');
            await browser.pause(500);

            // Should be redirected to login
            const currentUrl = await browser.getUrl();
            assert.ok(
                currentUrl.includes('saucedemo.com') && !currentUrl.includes('cart'),
                'Should be redirected away from cart'
            );
        });

        it('should redirect to login when accessing checkout without auth', async () => {
            // Delete all cookies
            await browser.deleteCookies();

            // Try to access checkout directly
            await browser.url('/checkout-step-one.html');
            await browser.pause(500);

            // Should be redirected to login
            const currentUrl = await browser.getUrl();
            assert.ok(
                currentUrl.includes('saucedemo.com') && !currentUrl.includes('checkout'),
                'Should be redirected away from checkout'
            );
        });
    });

    describe('Sorting After Cart Modification', () => {
        before(async () => {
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

        it('should maintain cart state when sorting products', async () => {
            // Add a product
            await InventoryPage.addProductToCart(0);
            let badgeCount = await InventoryPage.getCartBadgeCount();
            assert.strictEqual(badgeCount, 1, 'Cart should have 1 item');

            // Sort by price high to low
            await InventoryPage.sortBy('hilo');

            // Cart should still have 1 item
            badgeCount = await InventoryPage.getCartBadgeCount();
            assert.strictEqual(badgeCount, 1, 'Cart should still have 1 item after sorting');

            // Sort by name Z to A
            await InventoryPage.sortBy('za');

            // Cart should still have 1 item
            badgeCount = await InventoryPage.getCartBadgeCount();
            assert.strictEqual(badgeCount, 1, 'Cart should still have 1 item after second sort');
        });
    });
});
