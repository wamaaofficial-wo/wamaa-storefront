# WAMAA Handbag Storefront

WAMAA is a static e-commerce university project. The storefront uses plain HTML, CSS, and JavaScript. There is no build step, package installation, or paid service.

## Run locally

1. Extract the ZIP and open the `WAMAA` folder in Visual Studio Code. Open the folder that contains `index.html`.
2. With the free Live Server extension installed, right-click `index.html` and choose **Open with Live Server**.
3. Open the local HTTP address that Live Server shows. Serve the project over HTTP so the invoice canvas can read the project images from the same origin.

If you already have Python 3, you can also open a terminal in the project folder, run `python -m http.server 8000 --bind 127.0.0.1`, and visit `http://127.0.0.1:8000/`.

## Free order emails with FormSubmit

Use Live Server or the published HTTPS website. Opening the HTML as a file can prevent delivery. The shop recipient is in `js/settings.js`. No Gmail password, API key, Google Apps Script or paid subscription is required.

1. Before opening checkout to customers, submit a sample order from the site using fictitious details and the note **TEST ONLY – do not dispatch**. This makes a real request.
2. Check the WAMAA Gmail inbox and Spam for a FormSubmit activation message. Select **Activate Form** if prompted. Only the shop owner needs to do this.
3. Submit a fresh sample order after activation. Match the Order ID with the email subject, verify the delivery details, item quantities, colours and total, then download the customer PNG. Repeat this check from the published site before launch.

FormSubmit receives the order text and forwards it to the configured address. See [AJAX documentation](https://formsubmit.co/ajax-documentation) and [activation and 30-day retention](https://formsubmit.co/help). The recipient address is visible in the storefront settings. FormSubmit can apply spam limits. The customer receives a confirmation after FormSubmit accepts the request. Inbox arrival is a separate check. If a request fails, checkout keeps the cart. Retries of identical details on the same page reuse the order ID so you can spot a duplicate after an interrupted response. The invoice is generated locally and is never attached to the email. Direct Payment still simulates payment.

## Source guide

| File or folder | Purpose |
| --- | --- |
| `index.html` | Page structure for the collection, product dialog, checkout, and order confirmation. |
| `css/style.css` | Theme, shared showroom background, responsive layouts, rail and gallery styling, and checkout feedback. |
| `js/settings.js` | Delivery fees, payment labels, and storefront messages. |
| `js/products.js` | Product names, IDs, prices, primary photos, and ordered lists of additional gallery photos. |
| `js/collection.js` | Infinite collection rail, scrolling, dragging, bag movement, and product opening. |
| `js/product-dialog.js` | Product descriptions, photo galleries, colour selection, wishlist, checklist, and purchase controls. |
| `js/cart.js` | Shared cart state, browser storage, and price and delivery totals. |
| `js/checkout.js` | Checkout rendering, quantity controls, required field feedback, optional birthday and notes, and payment selection. |
| `js/orders.js` | Validates checkout, assigns the order ID and sends the text details to FormSubmit. |
| `js/invoice.js` | Captures the confirmed order details and draws the branded PNG from that order. |
| `js/main.js` | Startup and navigation among the main storefront views. |
| `js/icons.js` | Local inline icon definitions. |
| `assets/display/` | Original primary product photos, shared by the hanging rail and each product gallery. |
| `assets/gallery/` | Additional photos grouped by product ID and numbered in slide order. |
| `assets/logo.png` (header, browser tab and invoice), `assets/showroom.png` | WAMAA branding and the shared background. |

The script tags in `index.html` load the JavaScript files in dependency order. Asset paths in `js/products.js` are relative to `index.html`. The background path in the stylesheet is relative to `css/style.css`. The site uses system fonts and needs no external font downloads.

## Demonstrate the project

- Browse the rail in both directions and open a bag. The first gallery slide uses the original product image.
- Add a bag, open the cart, then select **＋ Add More Bags** to return to the collection without clearing the cart.
- Test checkout with sample details. Confirm Order requires a full name, an 11-digit mobile number starting with `01`, and a delivery address.
- Complete the sample checkout. On the Thank You page, select **Download Your Invoice** and open the downloaded PNG to check the customer details, products, prices, and totals.

The checkout sends real order emails once activated. Payments are simulated. The invoice snapshot remains in memory on the confirmation page. The cart, wishlist, and checklist use local browser storage.
