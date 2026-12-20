# RADHYA GEMS — Shopify Operations Guide

This guide covers uploading the theme, adding real catalog content, and maintaining the storefront in Shopify Admin.

## Important before launch

- Uploading this theme changes **theme code only**. It does not create Shopify products, collections, pages, menu entries, policies, or shipping rates.
- The theme should first be uploaded as an **unpublished** theme and previewed. Do not publish until the store's real content and settings are ready.
- Product names, images, descriptions, prices, materials, variants, inventory, address, phone number, and business hours currently include demo content. Verify or replace them before taking orders.
- `preview/shopify-demo-products.csv` is a sample catalog for demonstration, not verified inventory. Do not import it as production data.
- Use product images and copy that RADHYA GEMS owns or is licensed to use.
- The local preview at `http://127.0.0.1:4173/preview/index.html` is static and is not connected to Shopify. Its cart and forms do not submit real orders or messages.

## Current Shopify upload

The theme was uploaded on December 13, 2026 as an unpublished theme:

- **Name:** RADHYA GEMS - Preview
- **Theme ID:** `192897744969`
- **Preview:** [Open the Shopify theme preview](https://wp4tm6-18.myshopify.com/?preview_theme_id=192897744969)
- **Theme editor:** [Open the Shopify theme editor](https://wp4tm6-18.myshopify.com/admin/themes/192897744969/editor)

The storefront currently redirects preview visitors to its password page. If you see that page, sign in as the store owner or use the store's password; do not share the password publicly.

## 1. Upload the theme safely

From PowerShell, in the theme folder (`D:\radhyagems`), run Theme Check and then create a new unpublished theme:

```powershell
npx --yes @shopify/cli theme check --path .
npx --yes @shopify/cli theme push --store wp4tm6-18.myshopify.com --unpublished --theme "RADHYA GEMS - Preview" --strict --path . --ignore "preview/**" --ignore ".shopify/**" --ignore "SHOPIFY_OPERATIONS.md"
```

Sign in through Shopify's browser authorization if prompted. Use a Shopify account with permission to manage Online Store themes. Do not paste passwords or access tokens into this guide or source files.

The CLI prints a theme ID, a preview URL, and an editor URL. Save the theme ID for later updates. The upload is not live until you explicitly publish it.

### Upload later code changes to the same unpublished theme

Update the current preview theme by its ID:

```powershell
npx --yes @shopify/cli theme check --path .
npx --yes @shopify/cli theme push --store wp4tm6-18.myshopify.com --theme 192897744969 --strict --nodelete --path . --ignore "preview/**" --ignore ".shopify/**" --ignore "SHOPIFY_OPERATIONS.md"
```

Using `--unpublished` again creates another unpublished theme; use the saved theme ID to update the existing preview theme. The `--nodelete` option avoids deleting remote files that are not present locally.

### Preview and publish

1. Open the CLI's preview URL and check the home, collection, product, About, Contact, and FAQ pages on desktop and mobile.
2. In Shopify Admin, open **Online Store → Themes** and use **Customize** on the unpublished theme to adjust sections, menus, colors, and contact details.
3. Publish from the Themes page only after completing the launch checklist below. This changes the customer-facing storefront.

## 2. Add real products

In Shopify Admin:

1. Open **Products → Add product**.
2. Enter the real product title and description. Replace all demo copy with confirmed information.
3. Add product photos you have rights to use. Check image order, crop, alt text, and mobile appearance.
4. Set the actual price, compare-at price if applicable, SKU, barcode, and inventory tracking.
5. Add real variants. Common options might be ring size, chain length, or bracelet length; do not keep irrelevant demo options such as Small/Medium/Large for every product.
6. Confirm whether the item is physical, its weight, shipping requirements, tax settings, and fulfillment method.
7. Set product organization fields such as type, vendor, category, and tags. Use consistent tags if automated collections will rely on them.
8. Keep the product as a draft until its details, inventory, and photos are reviewed. Then set it to Active and make it available to the **Online Store** sales channel.
9. Save and preview the product page.

The uploaded theme's product template uses Shopify product data and variants. Add each real product in Admin; editing theme files does not create a product record.

## 3. Create collections

In Shopify Admin, open **Products → Collections → Create collection**:

1. Give the collection a clear title and description.
2. Choose **Manual** to select products yourself, or **Automated** to include products using consistent rules such as tags or product type.
3. Add a collection image where useful, save, and verify that the intended products appear.
4. Repeat for the categories you want to show (for example Rings, Necklaces, Earrings, and Bracelets).

In the theme editor, select the intended collection in the **Featured collection** section and check the homepage category tiles. Some tile links and images are theme settings; update them to point to the real collections and appropriate media.

## 4. Create About, Contact, and FAQ pages

Create these records in **Online Store → Pages**. The page handle and theme template must match:

| Page title | Handle | Theme template |
|---|---|---|
| About / Our story | `about` | `page.about` |
| Contact | `contact` | `page.contact` |
| FAQs | `faq` | `page.faq` |

For each page:

1. Create the page and set its handle in the Search engine listing area if Shopify generated a different one.
2. Select the matching template in the **Theme template** selector and save.
3. Preview the page using the unpublished theme.

The page templates render their layouts from the theme. Do **not** paste Liquid code into the page body. The About and FAQ sections contain starter text that should be reviewed and customized. About page body content is displayed after its built-in content; FAQ questions and answers can be edited in the theme editor's section blocks.

The Contact section uses Shopify's contact form. In the theme editor, replace the sample address, phone number, and business hours. Set the real customer-service email in Shopify store settings and confirm that form submissions reach the correct mailbox.

## 5. Set up navigation

In Shopify Admin, open **Content → Menus** (some Admin versions show **Online Store → Navigation**):

- Update the main menu with Home, the real shop/collection links, About, Contact, and FAQs.
- Update the footer menu with the appropriate shopping and help links.
- Link to Shopify collections and pages rather than the static files in `preview/`.
- Save and test every link from the unpublished theme preview, including the mobile menu.

## 6. Customize the storefront

From **Online Store → Themes → Customize**, select the unpublished theme:

- On the home page, choose a real populated collection in the Featured collection section. The theme can display fallback demo cards when that collection has no products; replace or remove those demo blocks once real products are ready.
- Update home page text, hero media, collection tiles, and section order to match the brand.
- Review logo, heading/body fonts, colors, social links, and page width in Theme settings.
- Review the About and FAQ section copy and the Contact section's business details.
- Check the product template's details and shipping/care accordion copy.

Theme code and page templates live in `sections/`, `templates/`, `snippets/`, and `assets/`. The `preview/` directory contains local-only static demo pages and is intentionally excluded from the Shopify upload.

## 7. Store settings to complete before launch

In Shopify Admin, verify all of the following with the business owner:

- **Settings → Store details:** legal business name, customer-service email, phone, and address.
- **Settings → Payments:** payment provider and test/production mode.
- **Settings → Shipping and delivery:** shipping zones, rates, and delivery expectations.
- **Settings → Taxes and duties:** applicable tax configuration.
- **Settings → Policies:** privacy, terms of service, refund/returns, and shipping policies.
- **Products:** real product facts, prices, variants, inventory, availability, and licensed media.
- **Online Store:** domain, menus, page records, collection links, and theme assignment.

Do not publish while any sample contact details, unverified product claims, demo inventory, or placeholder policies remain.

## 8. Final launch checklist

- [ ] All product information, images, prices, variants, and inventory are verified.
- [ ] Collections contain the intended products and are linked from navigation and the home page.
- [ ] About, Contact, and FAQ pages exist and use their matching templates.
- [ ] Contact details and form delivery are verified.
- [ ] Shipping, taxes, payment settings, and store policies are complete.
- [ ] Desktop and mobile layouts, navigation, product options, and cart flow have been tested in the Shopify preview.
- [ ] No demo-only messages, placeholder content, or sample data remain where customers can see them.
- [ ] The owner approves publishing the theme.
