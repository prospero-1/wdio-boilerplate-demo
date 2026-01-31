const LoginPage = require('../../pageobjects/web/login.page');
const InventoryPage = require('../../pageobjects/web/inventory.page');
const ProductDetailsPage = require('../../pageobjects/web/product-details.page');
const assert = require('assert');
const { WEB_CREDENTIALS, TIMEOUTS } = require('../../constants');

/**
 * Web Product Details Tests
 *
 * Tests for viewing individual product details
 * Target: SauceDemo (saucedemo.com)
 */
describe('Web Product Details Tests', () => {
    before(async () => {
        await LoginPage.open();
        await LoginPage.login(WEB_CREDENTIALS.STANDARD_USER.username, WEB_CREDENTIALS.STANDARD_USER.password);
        await InventoryPage.inventoryContainer.waitForDisplayed({ timeout: TIMEOUTS.ELEMENT_WAIT });
    });

    beforeEach(async () => {
        // Reset to inventory page for each test
        await browser.url('/inventory.html');
        await InventoryPage.inventoryContainer.waitForDisplayed({ timeout: TIMEOUTS.PAGE_LOAD });
        await browser.pause(500); // Allow page to fully render
    });

    describe('Product Details Display', () => {
        it('should display product details when clicking on product', async () => {
            // Get first product name from inventory
            const productNames = await InventoryPage.getProductNames();
            const expectedName = productNames[0];

            // Click on product
            await InventoryPage.clickProductByIndex(0);

            // Verify details page is displayed
            const isDisplayed = await ProductDetailsPage.isDisplayed();
            assert.strictEqual(isDisplayed, true, 'Product details page should be displayed');

            // Verify correct product
            const actualName = await ProductDetailsPage.getProductName();
            assert.strictEqual(actualName, expectedName, 'Product name should match');
        });

        it('should display product image', async () => {
            await InventoryPage.clickProductByIndex(0);

            const isImageDisplayed = await ProductDetailsPage.isImageDisplayed();
            assert.strictEqual(isImageDisplayed, true, 'Product image should be displayed');
        });

        it('should display product description', async () => {
            await InventoryPage.clickProductByIndex(0);

            const description = await ProductDetailsPage.getProductDescription();
            assert.ok(description.length > 0, 'Product should have a description');
        });

        it('should display product price', async () => {
            await InventoryPage.clickProductByIndex(0);

            const price = await ProductDetailsPage.getProductPrice();
            assert.ok(price > 0, 'Product price should be greater than 0');
        });
    });

    describe('Product Details Actions', () => {
        it('should add product to cart from details page', async () => {
            await InventoryPage.clickProductByIndex(0);

            // Verify add to cart button is shown
            const isAddVisible = await ProductDetailsPage.isAddToCartButtonDisplayed();
            assert.strictEqual(isAddVisible, true, 'Add to cart button should be visible');

            // Add to cart
            await ProductDetailsPage.addToCart();
            await browser.pause(500);

            // Verify button changed to Remove
            const isAddVisibleAfter = await ProductDetailsPage.isAddToCartButtonDisplayed();
            assert.strictEqual(isAddVisibleAfter, false, 'Add to cart should change to Remove');
        });

        it('should navigate back to products list', async () => {
            await InventoryPage.clickProductByIndex(0);
            await ProductDetailsPage.goBack();

            // Verify back on inventory
            const isInventoryDisplayed = await InventoryPage.isDisplayed();
            assert.strictEqual(isInventoryDisplayed, true, 'Should be back on inventory page');
        });
    });
});
