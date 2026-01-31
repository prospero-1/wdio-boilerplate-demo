const LoginPage = require('../../pageobjects/web/login.page');
const InventoryPage = require('../../pageobjects/web/inventory.page');
const CartPage = require('../../pageobjects/web/cart.page');
const CheckoutPage = require('../../pageobjects/web/checkout.page');
const assert = require('assert');
const { WEB_CREDENTIALS, TIMEOUTS } = require('../../constants');

/**
 * Web Inventory & E-Commerce Tests
 *
 * Tests for SauceDemo product listing, cart, and checkout functionality
 * Credentials: standard_user / secret_sauce
 */
describe('Web Inventory Tests', () => {
    describe('Product Display', () => {
        beforeEach(async () => {
            // Fresh login and navigate to inventory for each test
            await LoginPage.open();
            await LoginPage.login(WEB_CREDENTIALS.STANDARD_USER.username, WEB_CREDENTIALS.STANDARD_USER.password);
            await InventoryPage.inventoryContainer.waitForDisplayed({ timeout: TIMEOUTS.ELEMENT_WAIT });
        });

        it('should display product inventory after login', async () => {
            const isDisplayed = await InventoryPage.isDisplayed();
            assert.strictEqual(isDisplayed, true, 'Inventory page should be displayed');

            const productCount = await InventoryPage.getProductCount();
            assert.ok(productCount >= 6, `Should have at least 6 products, found ${productCount}`);

            // Verify products have names and prices
            const names = await InventoryPage.getProductNames();
            const prices = await InventoryPage.getProductPrices();

            assert.ok(names.length > 0, 'Products should have names');
            assert.ok(prices.length > 0, 'Products should have prices');
            assert.ok(prices.every(p => p > 0), 'All prices should be greater than 0');
        });

        it('should sort products by price (high to low)', async () => {
            // Sort by price high to low
            await InventoryPage.sortBy('hilo');

            const prices = await InventoryPage.getProductPrices();

            // Verify descending order
            for (let i = 0; i < prices.length - 1; i++) {
                assert.ok(
                    prices[i] >= prices[i + 1],
                    `Price at index ${i} ($${prices[i]}) should be >= price at index ${i + 1} ($${prices[i + 1]})`
                );
            }
        });

        it('should sort products by name (A to Z)', async () => {
            // Sort by name A-Z
            await InventoryPage.sortBy('az');

            const names = await InventoryPage.getProductNames();

            // Verify alphabetical order
            for (let i = 0; i < names.length - 1; i++) {
                assert.ok(
                    names[i].toLowerCase() <= names[i + 1].toLowerCase(),
                    `"${names[i]}" should come before "${names[i + 1]}"`
                );
            }
        });
    });

    describe('Cart Functionality', () => {
        beforeEach(async () => {
            // Fresh login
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

        it('should update cart badge when adding products', async () => {
            // Initial badge should be 0 (not visible)
            let badgeCount = await InventoryPage.getCartBadgeCount();
            assert.strictEqual(badgeCount, 0, 'Cart should initially be empty');

            // Add first product
            await InventoryPage.addProductToCart(0);
            badgeCount = await InventoryPage.getCartBadgeCount();
            assert.strictEqual(badgeCount, 1, 'Cart badge should show 1 after adding first product');

            // Add second product
            await InventoryPage.addProductToCart(1);
            badgeCount = await InventoryPage.getCartBadgeCount();
            assert.strictEqual(badgeCount, 2, 'Cart badge should show 2 after adding second product');
        });

        it('should display cart with added items', async () => {
            // Add two products
            await InventoryPage.addProductToCart(0);
            await InventoryPage.addProductToCart(1);

            // Go to cart
            await InventoryPage.goToCart();

            // Verify cart page displayed
            const cartDisplayed = await CartPage.isDisplayed();
            assert.strictEqual(cartDisplayed, true, 'Cart page should be displayed');

            // Verify items in cart
            const cartItemCount = await CartPage.getItemCount();
            assert.strictEqual(cartItemCount, 2, 'Cart should have 2 items');

            // Verify cart has product names
            const cartItemNames = await CartPage.getItemNames();
            assert.strictEqual(cartItemNames.length, 2, 'Cart should have names for 2 items');
            assert.ok(cartItemNames[0].length > 0, 'First item should have a name');
            assert.ok(cartItemNames[1].length > 0, 'Second item should have a name');
        });
    });

    describe('Checkout Flow', () => {
        before(async () => {
            // Fresh login
            await LoginPage.open();
            await LoginPage.login(WEB_CREDENTIALS.STANDARD_USER.username, WEB_CREDENTIALS.STANDARD_USER.password);
            await InventoryPage.inventoryContainer.waitForDisplayed({ timeout: TIMEOUTS.ELEMENT_WAIT });

            // Add a product and go to cart
            await InventoryPage.addProductToCart(0);
            await InventoryPage.goToCart();
        });

        it('should complete full checkout process', async () => {
            // Verify on cart page
            const cartDisplayed = await CartPage.isDisplayed();
            assert.strictEqual(cartDisplayed, true, 'Should be on cart page');

            // Proceed to checkout
            await CartPage.checkout();

            // Step 1: Fill shipping info
            const onInfoStep = await CheckoutPage.isOnInfoStep();
            assert.strictEqual(onInfoStep, true, 'Should be on checkout info step');

            await CheckoutPage.fillShippingInfo('Test', 'User', '12345');
            await CheckoutPage.continue();

            // Step 2: Review order
            const onOverviewStep = await CheckoutPage.isOnOverviewStep();
            assert.strictEqual(onOverviewStep, true, 'Should be on checkout overview step');

            const orderTotal = await CheckoutPage.getOrderTotal();
            assert.ok(orderTotal > 0, 'Order total should be greater than 0');

            // Step 3: Complete order
            await CheckoutPage.finish();

            const onCompleteStep = await CheckoutPage.isOnCompleteStep();
            assert.strictEqual(onCompleteStep, true, 'Should be on checkout complete step');

            const completionMessage = await CheckoutPage.getCompletionMessage();
            assert.ok(
                completionMessage.toLowerCase().includes('thank you'),
                `Completion message should contain "thank you", got: "${completionMessage}"`
            );
        });
    });
});
