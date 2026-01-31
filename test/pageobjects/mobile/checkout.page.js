const MobilePage = require('./base.page');

/**
 * Mobile App Checkout Page Object
 *
 * Configured for SauceLabs My Demo App RN
 * https://github.com/saucelabs/my-demo-app-rn
 *
 * Handles both Android and iOS with platform-specific selectors
 * Checkout flow: Shipping Info -> Payment -> Review -> Complete
 */
class CheckoutPage extends MobilePage {
    // Shipping Address Screen
    get fullNameInput() {
        return $('~Full Name* input field');
    }

    get addressLine1Input() {
        return $('~Address Line 1* input field');
    }

    get addressLine2Input() {
        return $('~Address Line 2 input field');
    }

    get cityInput() {
        return $('~City* input field');
    }

    get stateInput() {
        return $('~State/Region input field');
    }

    get zipCodeInput() {
        return $('~Zip Code* input field');
    }

    get countryInput() {
        return $('~Country* input field');
    }

    get toPaymentButton() {
        return $('~To Payment button');
    }

    // Payment Screen
    get paymentFullNameInput() {
        return $('~Full Name* input field');
    }

    get cardNumberInput() {
        return $('~Card Number* input field');
    }

    get expirationDateInput() {
        return $('~Expiration Date* input field');
    }

    get securityCodeInput() {
        return $('~Security Code* input field');
    }

    get reviewOrderButton() {
        // Try multiple selectors - the accessibility ID might vary
        return $('~Review Order button');
    }

    /**
     * Find Review Order button with fallback selectors
     */
    async findReviewOrderButton() {
        // Try primary selector
        let button = await $('~Review Order button');
        if (await button.isDisplayed().catch(() => false)) {
            return button;
        }

        // Try without "button" suffix
        button = await $('~Review Order');
        if (await button.isDisplayed().catch(() => false)) {
            return button;
        }

        // Try by text on Android
        if (this.isAndroid) {
            button = await $('android=new UiSelector().text("Review Order")');
            if (await button.isDisplayed().catch(() => false)) {
                return button;
            }
        }

        // Try by text on iOS
        if (this.isIOS) {
            button = await $('-ios predicate string:label == "Review Order"');
            if (await button.isDisplayed().catch(() => false)) {
                return button;
            }
        }

        // Fallback to original
        return $('~Review Order button');
    }

    // Review Screen
    get placeOrderButton() {
        return $('~Place Order button');
    }

    // Checkout Complete Screen
    get checkoutCompleteScreen() {
        return $('~checkout complete screen');
    }

    get continueShoppingButton() {
        return $('~Continue Shopping button');
    }

    /**
     * Dismiss keyboard (platform-specific)
     */
    async dismissKeyboard() {
        try {
            if (this.isIOS) {
                // iOS: Use W3C Actions to tap outside keyboard area
                const { width, height } = await driver.getWindowSize();
                const tapX = Math.floor(width / 2);
                const tapY = Math.floor(height * 0.2); // Tap near top to dismiss

                await driver.performActions([{
                    type: 'pointer',
                    id: 'finger1',
                    parameters: { pointerType: 'touch' },
                    actions: [
                        { type: 'pointerMove', duration: 0, x: tapX, y: tapY },
                        { type: 'pointerDown', button: 0 },
                        { type: 'pause', duration: 50 },
                        { type: 'pointerUp', button: 0 }
                    ]
                }]);
                try { await driver.releaseActions(); } catch (e) {}
                await driver.pause(300);
            } else {
                // Android: Use standard hideKeyboard
                if (await driver.isKeyboardShown()) {
                    await driver.hideKeyboard();
                }
            }
        } catch (e) {
            // Keyboard might not be shown or already dismissed
        }
    }

    /**
     * Fill shipping address form
     */
    async fillShippingAddress(address) {
        await this.fullNameInput.waitForDisplayed({ timeout: 10000 });
        await this.fullNameInput.setValue(address.fullName || 'Test User');
        await this.addressLine1Input.setValue(address.addressLine1 || '123 Test Street');
        await this.cityInput.setValue(address.city || 'Test City');
        await this.zipCodeInput.setValue(address.zipCode || '12345');
        await this.countryInput.setValue(address.country || 'United States');

        // Hide keyboard
        await this.dismissKeyboard();
    }

    /**
     * Scroll down to reveal content below (platform-specific)
     */
    async scrollDown() {
        const { height, width } = await driver.getWindowSize();

        if (this.isIOS) {
            // iOS: Use W3C Actions API for reliable swipe
            const startX = Math.floor(width / 2);
            const startY = Math.floor(height * 0.7);
            const endY = Math.floor(height * 0.3);

            await driver.performActions([{
                type: 'pointer',
                id: 'finger1',
                parameters: { pointerType: 'touch' },
                actions: [
                    { type: 'pointerMove', duration: 0, x: startX, y: startY },
                    { type: 'pointerDown', button: 0 },
                    { type: 'pause', duration: 100 },
                    { type: 'pointerMove', duration: 300, x: startX, y: endY },
                    { type: 'pointerUp', button: 0 }
                ]
            }]);
            // releaseActions may not be supported on older Appium versions
            try { await driver.releaseActions(); } catch (e) {}
        } else {
            // Android: Use mobile: scrollGesture
            await driver.execute('mobile: scrollGesture', {
                left: Math.floor(width * 0.1),
                top: Math.floor(height * 0.5),
                width: Math.floor(width * 0.8),
                height: Math.floor(height * 0.4),
                direction: 'down',
                percent: 0.75
            });
        }
    }

    /**
     * Scroll until element is displayed (max attempts to prevent infinite loop)
     */
    async scrollToElement(element, maxScrolls = 8) {
        for (let i = 0; i < maxScrolls; i++) {
            try {
                if (await element.isDisplayed()) {
                    // Wait a moment to ensure element is fully visible
                    await driver.pause(300);
                    return true;
                }
            } catch (e) {
                // Element not found yet
            }
            await this.scrollDown();
            await driver.pause(800);
        }

        // Final check
        return await element.isDisplayed().catch(() => false);
    }

    /**
     * Proceed to payment screen
     */
    async goToPayment() {
        const button = await this.toPaymentButton;
        await this.scrollToElement(button);
        await button.waitForDisplayed({ timeout: 5000 });
        await button.click();
    }

    /**
     * Fill payment details
     */
    async fillPaymentDetails(payment) {
        // Fill cardholder name first (required field)
        await this.paymentFullNameInput.waitForDisplayed({ timeout: 10000 });
        await this.paymentFullNameInput.clearValue();
        await this.paymentFullNameInput.setValue(payment.fullName || 'Test User');

        // Fill card details
        await this.cardNumberInput.setValue(payment.cardNumber || '1234567890123456');
        await this.expirationDateInput.setValue(payment.expiration || '12/25');
        await this.securityCodeInput.setValue(payment.securityCode || '123');

        // Hide keyboard
        await this.dismissKeyboard();
    }

    /**
     * Proceed to review order
     */
    async goToReview() {
        // Dismiss keyboard first
        await this.dismissKeyboard();
        await driver.pause(500);

        // Find button and scroll until it's visible
        const button = await this.findReviewOrderButton();
        const scrolled = await this.scrollToElement(button);
        console.log(`Review Order button scrolled into view: ${scrolled}`);
        await driver.pause(500);

        // Try standard click first
        try {
            await button.waitForDisplayed({ timeout: 5000 });
            console.log('Attempting standard click on Review Order button');
            await button.click();
            await driver.pause(2000);

            // Check if we navigated (Place Order should be findable)
            const placeOrder = await $('~Place Order button');
            if (await placeOrder.isDisplayed().catch(() => false)) {
                console.log('Navigation successful via standard click');
                return;
            }
        } catch (e) {
            console.log(`Standard click failed: ${e.message}`);
        }

        // Fallback: scroll down more and try again
        console.log('Trying additional scroll and click');
        await this.scrollDown();
        await driver.pause(500);

        const button2 = await this.findReviewOrderButton();
        await button2.waitForDisplayed({ timeout: 5000 });
        await button2.click();
        await driver.pause(2000);
    }

    /**
     * Place the order
     */
    async placeOrder() {
        const button = await this.placeOrderButton;
        await this.scrollToElement(button);
        await button.waitForDisplayed({ timeout: 5000 });
        await button.click();
    }

    /**
     * Check if checkout is complete
     */
    async isCheckoutComplete() {
        try {
            await this.checkoutCompleteScreen.waitForDisplayed({ timeout: 10000 });
            return true;
        } catch (error) {
            return false;
        }
    }

    /**
     * Continue shopping after checkout
     */
    async continueShopping() {
        await this.continueShoppingButton.waitForDisplayed({ timeout: 5000 });
        await this.continueShoppingButton.click();
    }

    /**
     * Complete full checkout flow
     */
    async completeCheckout(shippingAddress = {}, paymentDetails = {}) {
        await this.fillShippingAddress(shippingAddress);
        await this.goToPayment();
        await driver.pause(1000);

        await this.fillPaymentDetails(paymentDetails);
        await this.goToReview();
        await driver.pause(1000);

        await this.placeOrder();
        await driver.pause(1000);

        return await this.isCheckoutComplete();
    }
}

module.exports = new CheckoutPage();
