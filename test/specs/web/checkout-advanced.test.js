const LoginPage = require('../../pageobjects/web/login.page');
const InventoryPage = require('../../pageobjects/web/inventory.page');
const CartPage = require('../../pageobjects/web/cart.page');
const CheckoutPage = require('../../pageobjects/web/checkout.page');
const assert = require('assert');
const { WEB_CREDENTIALS, TIMEOUTS } = require('../../constants');

/**
 * Advanced Checkout Tests
 *
 * Tests for multi-item checkout, pricing calculations, and edge cases
 * Credentials: standard_user / secret_sauce
 */
describe('Advanced Checkout Tests', () => {
    describe('Multi-Item Pricing', () => {
        beforeEach(async () => {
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

        it('should calculate correct subtotal for multiple items', async () => {
            // Get prices of first 3 products (in display order)
            const allPrices = await InventoryPage.getProductPrices();
            const expectedSubtotal = allPrices[0] + allPrices[1] + allPrices[2];

            // Add 3 products to cart - always click first available button
            // (buttons change to "Remove" after clicking, so index 0 is always next product)
            await InventoryPage.addProductToCart(0);
            await InventoryPage.addProductToCart(0);
            await InventoryPage.addProductToCart(0);

            // Go to checkout
            await InventoryPage.goToCart();
            await CartPage.checkout();

            // Fill shipping info and continue
            await CheckoutPage.fillShippingInfo('Test', 'User', '12345');
            await CheckoutPage.continue();

            // Verify subtotal
            const actualSubtotal = await CheckoutPage.getSubtotal();
            assert.strictEqual(
                actualSubtotal.toFixed(2),
                expectedSubtotal.toFixed(2),
                `Subtotal should be $${expectedSubtotal.toFixed(2)}, got $${actualSubtotal.toFixed(2)}`
            );
        });

        it('should calculate tax correctly (8% of subtotal)', async () => {
            // Add 2 products
            await InventoryPage.addProductToCart(0);
            await InventoryPage.addProductToCart(1);

            // Go to checkout overview
            await InventoryPage.goToCart();
            await CartPage.checkout();
            await CheckoutPage.fillShippingInfo('Test', 'User', '12345');
            await CheckoutPage.continue();

            // Get values
            const subtotal = await CheckoutPage.getSubtotal();
            const tax = await CheckoutPage.getTax();

            // SauceDemo uses 8% tax rate
            const expectedTax = subtotal * 0.08;

            assert.strictEqual(
                tax.toFixed(2),
                expectedTax.toFixed(2),
                `Tax should be $${expectedTax.toFixed(2)} (8% of $${subtotal}), got $${tax.toFixed(2)}`
            );
        });

        it('should have total equal to subtotal plus tax', async () => {
            // Add 2 products
            await InventoryPage.addProductToCart(0);
            await InventoryPage.addProductToCart(1);

            // Go to checkout overview
            await InventoryPage.goToCart();
            await CartPage.checkout();
            await CheckoutPage.fillShippingInfo('Test', 'User', '12345');
            await CheckoutPage.continue();

            // Get all values
            const subtotal = await CheckoutPage.getSubtotal();
            const tax = await CheckoutPage.getTax();
            const total = await CheckoutPage.getOrderTotal();

            const expectedTotal = subtotal + tax;

            assert.strictEqual(
                total.toFixed(2),
                expectedTotal.toFixed(2),
                `Total should be $${expectedTotal.toFixed(2)} ($${subtotal} + $${tax}), got $${total.toFixed(2)}`
            );
        });
    });

    describe('Full Inventory Checkout', () => {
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

        it('should checkout with all 6 products', async () => {
            // Get total product count and all prices
            const productCount = await InventoryPage.getProductCount();
            const allPrices = await InventoryPage.getProductPrices();
            const expectedSubtotal = allPrices.reduce((sum, price) => sum + price, 0);

            // Add all products to cart - always click first available button
            // (buttons change to "Remove" after clicking)
            for (let i = 0; i < productCount; i++) {
                await InventoryPage.addProductToCart(0);
            }

            // Verify cart badge shows all items
            const badgeCount = await InventoryPage.getCartBadgeCount();
            assert.strictEqual(badgeCount, productCount, `Cart should have ${productCount} items`);

            // Go to checkout
            await InventoryPage.goToCart();
            await CartPage.checkout();

            // Fill shipping info
            await CheckoutPage.fillShippingInfo('Bulk', 'Buyer', '90210');
            await CheckoutPage.continue();

            // Verify item count on overview
            const itemCount = await CheckoutPage.getItemCount();
            assert.strictEqual(itemCount, productCount, `Overview should show ${productCount} items`);

            // Verify subtotal matches sum of all prices
            const actualSubtotal = await CheckoutPage.getSubtotal();
            assert.strictEqual(
                actualSubtotal.toFixed(2),
                expectedSubtotal.toFixed(2),
                `Subtotal should be $${expectedSubtotal.toFixed(2)}`
            );

            // Complete checkout
            await CheckoutPage.finish();

            // Verify success
            const onComplete = await CheckoutPage.isOnCompleteStep();
            assert.strictEqual(onComplete, true, 'Should reach checkout complete page');

            const message = await CheckoutPage.getCompletionMessage();
            assert.ok(
                message.toLowerCase().includes('thank you'),
                'Completion message should contain "thank you"'
            );
        });
    });
});
