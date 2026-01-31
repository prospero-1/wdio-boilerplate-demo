/**
 * Web Checkout Page Object
 *
 * SauceDemo checkout flow (info -> overview -> complete)
 */
class CheckoutPage {
    // Step 1: Your Information
    get checkoutInfoContainer() { return $('#checkout_info_container'); }
    get firstNameInput() { return $('[data-test="firstName"]'); }
    get lastNameInput() { return $('[data-test="lastName"]'); }
    get postalCodeInput() { return $('[data-test="postalCode"]'); }
    get continueButton() { return $('[data-test="continue"]'); }
    get cancelButton() { return $('[data-test="cancel"]'); }
    get errorMessage() { return $('[data-test="error"]'); }

    // Step 2: Overview
    get checkoutOverviewContainer() { return $('#checkout_summary_container'); }
    get summaryInfo() { return $('.summary_info'); }
    get summarySubtotal() { return $('.summary_subtotal_label'); }
    get summaryTax() { return $('.summary_tax_label'); }
    get summaryTotal() { return $('.summary_total_label'); }
    get finishButton() { return $('[data-test="finish"]'); }

    // Step 3: Complete
    get checkoutCompleteContainer() { return $('#checkout_complete_container'); }
    get completeHeader() { return $('.complete-header'); }
    get completeText() { return $('.complete-text'); }
    get backHomeButton() { return $('[data-test="back-to-products"]'); }

    /**
     * Check if on checkout info step
     */
    async isOnInfoStep() {
        try {
            await this.checkoutInfoContainer.waitForDisplayed({ timeout: 5000 });
            return true;
        } catch (error) {
            return false;
        }
    }

    /**
     * Check if on checkout overview step
     */
    async isOnOverviewStep() {
        try {
            await this.checkoutOverviewContainer.waitForDisplayed({ timeout: 5000 });
            return true;
        } catch (error) {
            return false;
        }
    }

    /**
     * Check if on checkout complete step
     */
    async isOnCompleteStep() {
        try {
            await this.checkoutCompleteContainer.waitForDisplayed({ timeout: 5000 });
            return true;
        } catch (error) {
            return false;
        }
    }

    /**
     * Fill in shipping information
     */
    async fillShippingInfo(firstName, lastName, postalCode) {
        await this.firstNameInput.waitForDisplayed({ timeout: 5000 });
        await this.firstNameInput.setValue(firstName);
        await this.lastNameInput.setValue(lastName);
        await this.postalCodeInput.setValue(postalCode);
    }

    /**
     * Continue to next step
     */
    async continue() {
        await this.continueButton.click();
    }

    /**
     * Finish checkout
     */
    async finish() {
        await this.finishButton.click();
    }

    /**
     * Get completion message
     */
    async getCompletionMessage() {
        await this.completeHeader.waitForDisplayed({ timeout: 5000 });
        return await this.completeHeader.getText();
    }

    /**
     * Get order total from overview
     */
    async getOrderTotal() {
        const totalText = await this.summaryTotal.getText();
        // Extract number from "Total: $XX.XX"
        const match = totalText.match(/\$[\d.]+/);
        return match ? parseFloat(match[0].replace('$', '')) : 0;
    }

    /**
     * Get subtotal from overview (before tax)
     */
    async getSubtotal() {
        const subtotalText = await this.summarySubtotal.getText();
        const match = subtotalText.match(/\$[\d.]+/);
        return match ? parseFloat(match[0].replace('$', '')) : 0;
    }

    /**
     * Get tax amount from overview
     */
    async getTax() {
        const taxText = await this.summaryTax.getText();
        const match = taxText.match(/\$[\d.]+/);
        return match ? parseFloat(match[0].replace('$', '')) : 0;
    }

    /**
     * Get item count from overview
     */
    async getItemCount() {
        const items = await $$('.cart_item');
        return items.length;
    }

    /**
     * Go back to products from complete page
     */
    async backToProducts() {
        await this.backHomeButton.click();
    }

    /**
     * Check if validation error is displayed
     * @returns {Promise<boolean>}
     */
    async isValidationErrorDisplayed() {
        try {
            await this.errorMessage.waitForDisplayed({ timeout: 5000 });
            return await this.errorMessage.isDisplayed();
        } catch (error) {
            return false;
        }
    }

    /**
     * Get validation error text
     * @returns {Promise<string>}
     */
    async getValidationError() {
        await this.errorMessage.waitForDisplayed({ timeout: 5000 });
        return await this.errorMessage.getText();
    }

    /**
     * Submit form without filling fields (to trigger validation)
     */
    async submitEmpty() {
        await this.continueButton.click();
    }

    /**
     * Clear all form fields
     */
    async clearForm() {
        await this.firstNameInput.clearValue();
        await this.lastNameInput.clearValue();
        await this.postalCodeInput.clearValue();
    }
}

module.exports = new CheckoutPage();
