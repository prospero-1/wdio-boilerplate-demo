const ProductsPage = require('../../pageobjects/mobile/products.page');
const CartPage = require('../../pageobjects/mobile/cart.page');
const CheckoutPage = require('../../pageobjects/mobile/checkout.page');
const LoginPage = require('../../pageobjects/mobile/login.page');
const assert = require('assert');

/**
 * Mobile Checkout Tests for SauceLabs My Demo App RN
 *
 * Tests the complete checkout flow: login -> add product -> cart -> checkout -> complete
 * Note: App requires login before checkout
 */
describe('Mobile App Checkout Tests', () => {
    before(async () => {
        // Wait for app to load
        await ProductsPage.waitForLoad();

        // Login first (required for checkout)
        await LoginPage.openLoginScreen();
        await LoginPage.login('bob@example.com', '10203040');
        await driver.pause(2000);

        // Verify login succeeded - should be back on products
        await ProductsPage.waitForLoad();

        // Add a product to cart
        await ProductsPage.tapFirstProduct();
        const addToCartButton = await $('~Add To Cart button');
        await addToCartButton.waitForDisplayed({ timeout: 10000 });
        await addToCartButton.click();
        await driver.pause(1000);

        // Navigate to cart
        const cartButton = await ProductsPage.cartBadge;
        await cartButton.click();
        await CartPage.waitForLoad();

        // Proceed to checkout
        await CartPage.proceedToCheckout();
        await driver.pause(2000);
    });

    it('should display shipping address form', async () => {
        const fullNameInput = await CheckoutPage.fullNameInput;
        await fullNameInput.waitForDisplayed({ timeout: 10000 });

        const isDisplayed = await fullNameInput.isDisplayed();
        assert.strictEqual(isDisplayed, true, 'Full name input should be displayed');
    });

    it('should fill shipping address and proceed to payment', async () => {
        await CheckoutPage.fillShippingAddress({
            fullName: 'Test User',
            addressLine1: '123 Test Street',
            city: 'Test City',
            zipCode: '12345',
            country: 'United States'
        });

        await CheckoutPage.goToPayment();
        await driver.pause(1000);

        // Verify we're on payment screen
        const cardNumberInput = await CheckoutPage.cardNumberInput;
        await cardNumberInput.waitForDisplayed({ timeout: 10000 });

        const isDisplayed = await cardNumberInput.isDisplayed();
        assert.strictEqual(isDisplayed, true, 'Card number input should be displayed');
    });

    it('should fill payment details and proceed to review', async () => {
        await CheckoutPage.fillPaymentDetails({
            fullName: 'Test User',
            cardNumber: '1234567890123456',
            expiration: '12/25',
            securityCode: '123'
        });

        await CheckoutPage.goToReview();
        await driver.pause(1000);

        // Verify we're on review screen
        const placeOrderButton = await CheckoutPage.placeOrderButton;
        await placeOrderButton.waitForDisplayed({ timeout: 10000 });

        const isDisplayed = await placeOrderButton.isDisplayed();
        assert.strictEqual(isDisplayed, true, 'Place Order button should be displayed');
    });

    it('should place order and show completion', async () => {
        await CheckoutPage.placeOrder();

        const isComplete = await CheckoutPage.isCheckoutComplete();
        assert.strictEqual(isComplete, true, 'Checkout should be complete');
    });
});
