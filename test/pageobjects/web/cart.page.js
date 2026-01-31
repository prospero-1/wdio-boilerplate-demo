/**
 * Web Cart Page Object
 *
 * SauceDemo shopping cart page
 */
class CartPage {
    // Container
    get cartContainer() { return $('#cart_contents_container'); }
    get cartList() { return $('.cart_list'); }

    // Cart items
    get cartItems() { return $$('.cart_item'); }
    get cartItemNames() { return $$('.inventory_item_name'); }
    get cartItemPrices() { return $$('.inventory_item_price'); }
    get cartItemQuantities() { return $$('.cart_quantity'); }

    // Remove buttons
    get removeButtons() { return $$('[data-test^="remove"]'); }

    // Navigation buttons
    get continueShoppingButton() { return $('[data-test="continue-shopping"]'); }
    get checkoutButton() { return $('[data-test="checkout"]'); }

    /**
     * Check if cart page is displayed
     */
    async isDisplayed() {
        try {
            await this.cartContainer.waitForDisplayed({ timeout: 10000 });
            return true;
        } catch (error) {
            return false;
        }
    }

    /**
     * Get number of items in cart
     */
    async getItemCount() {
        const items = await this.cartItems;
        return items.length;
    }

    /**
     * Get all item names in cart
     */
    async getItemNames() {
        const names = await this.cartItemNames;
        const nameTexts = [];
        for (const name of names) {
            nameTexts.push(await name.getText());
        }
        return nameTexts;
    }

    /**
     * Remove item by index
     */
    async removeItem(index = 0) {
        const buttons = await this.removeButtons;
        if (buttons[index]) {
            await buttons[index].click();
        }
    }

    /**
     * Continue shopping (go back to inventory)
     */
    async continueShopping() {
        await this.continueShoppingButton.click();
    }

    /**
     * Proceed to checkout
     */
    async checkout() {
        await this.checkoutButton.click();
    }

    /**
     * Remove all items from cart
     */
    async removeAllItems() {
        let buttons = await this.removeButtons;
        while (buttons.length > 0) {
            await buttons[0].click();
            await browser.pause(300);
            buttons = await this.removeButtons;
        }
    }
}

module.exports = new CartPage();
