---
version: 1
slug: "frontend-app-shop-lang-page-tsx"
primary_target: "frontend/app/(shop)/[lang]/page.tsx"
related_targets: ["frontend/features/shop-layout/components/shop-header.tsx","frontend/components/product-card.tsx"]
---

# Home page (customer storefront)

- Scope: home page `/vi`, `/en`; the shop header and product card change with it, so every customer page takes the new look.
- Mode: Persuade.
- Audience: owners and buyers for cafés and restaurants, mini-marts and retail, warehouses and businesses, and resellers and installers; some abroad (USD, quote).
- Job: find the right machine and order it, or ask for advice, with equal weight.
- Proof: real products with photos, real prices, real sale percentages and end times, warranty per product, payment by cash on delivery or a bank transfer with a QR code, Zalo advice.
- Constraints: no invented claims, counts or promotions; a sale countdown only from a real `endAt`; currency from the delivery country; avoid a template look, a sale-floor look, emptiness, and a long repetitive page.

## Direction contract

THESIS: A Vietnamese electronics-retailer storefront where everything sits in one dense first screen: search, categories, a main banner, side banners, then deals and products. It is painted in pale sky blue, and the devices have real depth: cut-out machines stand on lit pedestals in a perspective stage, and cards tilt toward the pointer. It refuses both the flat template hero over a same-size card grid and the red sale-floor look of the category.

OWN-WORLD: The ground is a pale sky blue (#eef6ff); white surfaces have a sky-blue extruded edge and a soft blue shadow. The header is a solid sky-blue bar (#1971c2) with a white search field, and the text is navy ink (#0b2545). Red is used only for a discount badge and a sale price. The face is Be Vietnam Pro, bold for prices and headings with tabular numerals. Shapes are rounded tiles of 14px with a visible thickness, and buttons are pressable blocks that sink when clicked.

STORY: The visitor sees at once that the shop sells genuine POS equipment with clear prices and warranty. They can search, open a category, take a running sale, or ask for advice through Zalo or the form. Then they add a product to the cart or send a request.

FIRST VIEWPORT: Header (blue bar: logo, search, delivery country, order tracking, cart, language; a white category bar below). Below it, a 12-column grid. The main banner takes 8 columns, about 400px tall: the headline and description on the left, two buttons ("Xem sản phẩm", "Đang giảm giá"), and service chips. On the right of the banner, a 3D stage with three cut-out machines on pedestals that tilt with the pointer. Two side banners are stacked in 4 columns: the strongest running sale (product, percentage, end time) and quote-only kiosks (ask for a quote). The service strip and the category tiles begin above the fold.

FORM: User-pinned retailer storefront (reference: a Vietnamese electronics retailer screenshot, layout only, no names or branding), seed: none (pinned) "làm giao diện web như này nhưng có hiệu ứng 3d tông màu xanh dương nhạt".

FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
