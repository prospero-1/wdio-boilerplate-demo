# WDIO Boilerplate Test Plan Expansion

Proposed new tests for the mobile app and website, with justification for each.

---

## Mobile App: SauceLabs My Demo App RN

**Current Coverage:** Login flow (3 tests, 1 skipped)

### Proposed New Tests

#### 1. Product Catalog Display
```javascript
it('should display product catalog on app launch')
```
**Justification:** This is the app's landing screen and core functionality. Verifying products load correctly is critical - if the catalog doesn't work, users can't shop. This also validates the app initializes properly on both Android and iOS.

**What to verify:**
- Products screen is displayed
- At least one product is visible
- Product has title, image, and price

---

#### 2. Add Product to Cart
```javascript
it('should add a product to the cart')
```
**Justification:** The primary e-commerce action. Cart functionality is business-critical - broken "add to cart" = zero sales. This tests the core user journey from browsing to purchasing intent.

**What to verify:**
- Tap on a product
- Tap "Add to Cart" button
- Cart badge shows item count
- Cart contains the added item

---

#### 3. Product Sorting
```javascript
it('should sort products by price (low to high)')
```
**Justification:** Sorting is a key UX feature for e-commerce. Users expect to filter/sort to find what they want. This tests dropdown interactions and verifies the app correctly reorders the product list.

**What to verify:**
- Tap sort/filter button
- Select "Price (low to high)"
- First product has lower price than last product

---

#### 4. Remove Product from Cart
```javascript
it('should remove a product from the cart')
```
**Justification:** Users change their minds - cart modification is essential. This tests the reverse of "add to cart" and ensures the cart state updates correctly. Also validates the cart icon badge updates.

**What to verify:**
- Add a product to cart
- Navigate to cart
- Remove the product
- Cart shows empty state or updated count

---

#### 5. Checkout Flow Navigation
```javascript
it('should navigate through checkout flow')
```
**Justification:** The checkout funnel is the most business-critical path - it's where revenue happens. Even if we don't complete payment (demo app), verifying users can reach checkout screens is essential.

**What to verify:**
- Add product to cart
- Tap checkout button
- Shipping info screen appears
- Can enter shipping details
- Continue to order review

---

## Website: SauceDemo (saucedemo.com)

**Current Coverage:** Login flow (3 tests)

### Proposed New Tests

#### 1. Product Inventory Display
```javascript
it('should display product inventory after login')
```
**Justification:** The inventory page is where users spend most of their time. After login, this is the first thing users see - if products don't load, the site is broken. This validates the post-login experience.

**What to verify:**
- Login with valid credentials
- Inventory container is visible
- At least 6 products displayed (SauceDemo has 6)
- Each product has name, description, price, image

---

#### 2. Product Sorting Functionality
```javascript
it('should sort products by price (high to low)')
```
**Justification:** SauceDemo prominently features a sort dropdown. Sorting is a standard e-commerce feature that improves UX. This tests select/dropdown interactions and verifies the inventory reorders correctly.

**What to verify:**
- Select "Price (high to low)" from dropdown
- First product price > last product price
- All products still visible after sort

---

#### 3. Add to Cart and Cart Badge Update
```javascript
it('should update cart badge when adding products')
```
**Justification:** The cart badge provides immediate feedback that "add to cart" worked. This micro-interaction is crucial for UX - users need visual confirmation. Tests both the add action and UI state update.

**What to verify:**
- Cart badge initially empty/hidden
- Click "Add to cart" on first product
- Cart badge shows "1"
- Add second product
- Cart badge shows "2"

---

#### 4. View Cart Contents
```javascript
it('should display cart with added items')
```
**Justification:** Users need to review their cart before checkout. The cart page must accurately reflect what was added. This validates the cart state persists across navigation and displays correctly.

**What to verify:**
- Add 2 products to cart
- Click cart icon
- Cart page displays both items
- Item names match what was added
- Quantities are correct

---

#### 5. Complete Checkout Flow
```javascript
it('should complete full checkout process')
```
**Justification:** The entire point of an e-commerce site. This end-to-end test validates the happy path from login to order confirmation. If this works, the core business flow is functional.

**What to verify:**
- Login
- Add product to cart
- Go to cart, click checkout
- Enter shipping info (first name, last name, zip)
- Click continue
- Review order, click finish
- Order confirmation message displayed

---

## Test Priority Matrix

| Priority | Mobile Tests | Web Tests |
|----------|--------------|-----------|
| P1 (Critical) | Add to Cart, Checkout Flow | Cart Badge, Complete Checkout |
| P2 (High) | Product Catalog, Remove from Cart | Inventory Display, View Cart |
| P3 (Medium) | Product Sorting | Product Sorting |

---

## Implementation Notes

### Page Objects Needed

**Mobile (new):**
- `product.page.js` - Product catalog and details
- `cart.page.js` - Cart functionality
- `checkout.page.js` - Checkout flow

**Web (new):**
- `inventory.page.js` - Product listing
- `cart.page.js` - Cart page
- `checkout.page.js` - Checkout steps

### Test Data

**SauceDemo credentials:**
- `standard_user` / `secret_sauce` (normal user)
- `problem_user` / `secret_sauce` (intentionally buggy)
- `performance_glitch_user` / `secret_sauce` (slow responses)
- `locked_out_user` / `secret_sauce` (cannot login)

**Mobile app credentials:**
- `bob@example.com` / `10203040`

---

## Recommended Implementation Order

1. **Web: Inventory Display** - Simple, extends existing login test
2. **Web: Add to Cart + Badge** - Core functionality
3. **Mobile: Product Catalog** - Validates app launch
4. **Mobile: Add to Cart** - Core functionality
5. **Web: Complete Checkout** - End-to-end happy path
6. **Mobile: Checkout Flow** - End-to-end happy path
7. **Web: Product Sorting** - UX feature
8. **Mobile: Product Sorting** - UX feature
9. **Web: View Cart** - Supporting test
10. **Mobile: Remove from Cart** - Edge case
