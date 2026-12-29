import type { SiteContentBundle } from "./types";

const LAST_UPDATED_EN = "Last updated: 25/12/2026";

export const CONTENT_EN: SiteContentBundle = {
  contactLabels: {
    address: "Address",
    phone: "Phone",
    zalo: "Zalo",
    whatsApp: "WhatsApp",
    email: "Email",
    taxCode: "Tax code",
    chatZalo: "Chat on Zalo",
    chatWhatsApp: "Chat on WhatsApp",
  },
  policies: {
    warranty: {
      slug: "warranty",
      title: "Warranty policy",
      description:
        "Warranty coverage details for point-of-sale equipment and tech accessories at ACHOEN.",
      breadcrumb: "Warranty policy",
      intro:
        "Warranty terms apply to POS machines, printers, barcode scanners, cash drawers, headphones, speakers, keyboards, mice, and charging accessories purchased from our store, with the duration specified per product.",
      sections: [
        {
          heading: "Warranty duration",
          paragraphs: [
            "Warranty length differs by product and is shown on each product page.",
            "The warranty period starts on the delivery date.",
          ],
        },
        {
          heading: "How to request warranty support",
          paragraphs: [
            "If a product develops a technical issue within its warranty period, please contact our store with your order code, the phone number used to order, and a brief description of the issue.",
            "Our staff will verify your order details and guide you through the inspection and warranty process.",
          ],
        },
        {
          heading: "Checking your order",
          paragraphs: [
            "You can check your ordered items and order status anytime using your order code and phone number on the Track order page.",
          ],
        },
      ],
      relatedLinks: [
        { subPath: "/order-tracking", label: "Track order" },
        { subPath: "/contact", label: "Contact the store" },
      ],
      contactHeading: "Warranty support contact",
      contactIntro:
        "To request warranty assistance, reach out to our store using the contact details below.",
      contactPageLinkLabel: "Open contact page",
      lastUpdated: LAST_UPDATED_EN,
    },
    returns: {
      slug: "returns",
      title: "Returns policy",
      description:
        "How return requests are reviewed and confirmed when you contact ACHOEN.",
      breadcrumb: "Returns policy",
      intro:
        "If you have an issue with an item you received or would like to request a return, our store reviews each request individually.",
      sections: [
        {
          heading: "How requests are handled",
          paragraphs: [
            "The store checks each return request based on the product condition and order details.",
            "Applicable conditions and next steps are confirmed by our staff when you contact the store.",
          ],
        },
        {
          heading: "Information to share when contacting us",
          paragraphs: [
            "To help us review your request faster, please include:",
          ],
          items: [
            "Your order code and the phone number used when placing the order.",
            "The product name or SKU.",
            "A short description of the item condition or reason for your request.",
          ],
        },
      ],
      relatedLinks: [
        { subPath: "/contact", label: "Contact the store" },
        { subPath: "/order-tracking", label: "Track order" },
      ],
      contactHeading: "How to contact the store",
      contactIntro:
        "Please reach out through any of the channels below or send us a message on the Contact page.",
      contactPageLinkLabel: "Open contact page",
      lastUpdated: LAST_UPDATED_EN,
    },
    "shipping-payment": {
      slug: "shipping-payment",
      title: "Shipping and payment policy",
      description:
        "Online ordering for delivery in Vietnam, shipping fees, COD and VietQR bank transfer, international quotes, and order tracking.",
      breadcrumb: "Shipping & payment",
      intro:
        "This page explains how online orders, payment methods, quote requests for daily-priced or international orders, and order tracking work.",
      sections: [
        {
          heading: "Online ordering in Vietnam",
          paragraphs: [
            "Online checkout on the website requires an account with a confirmed email address and is available for fixed-price products delivered within Vietnam.",
            "After you place an order, our store will contact you to confirm the order before dispatch.",
          ],
        },
        {
          heading: "Shipping fee",
          paragraphs: [
            "The shipping fee is not included in the cart subtotal and is provided when our store contacts you to confirm the order.",
          ],
        },
        {
          heading: "Payment methods",
          paragraphs: [
            "For deliveries in Vietnam, you can choose between the payment options available at checkout:",
          ],
          items: [
            "Cash on delivery (COD): pay the courier directly when your order arrives.",
            "Bank transfer by QR code (VietQR): scan the QR code shown after placing your order and keep the transfer reference unchanged; the store confirms payment once funds are received.",
          ],
        },
        {
          heading: "Quote-only products and international orders",
          paragraphs: [
            "Quote-only products have prices that change daily and cannot be ordered directly online. Please submit a quote request so our staff can confirm current pricing.",
            "Customers requesting delivery outside Vietnam can submit a quote request so we can arrange shipping options and pricing.",
          ],
        },
        {
          heading: "Order tracking",
          paragraphs: [
            "You can check your order status, items, and payment details anytime using your order code and phone number on the Track order page.",
          ],
        },
      ],
      relatedLinks: [
        { subPath: "/order-tracking", label: "Track order" },
        { subPath: "/quote-request", label: "Request a quote" },
      ],
      contactHeading: "Questions about shipping or payment?",
      contactIntro:
        "Contact our store using the details below if you need help with an order, delivery fee, or payment.",
      contactPageLinkLabel: "Open contact page",
      lastUpdated: LAST_UPDATED_EN,
    },
    privacy: {
      slug: "privacy",
      title: "Privacy policy",
      description:
        "How ACHOEN collects, uses, stores, and protects personal data, and how you can exercise your data rights under Vietnamese personal data protection rules.",
      breadcrumb: "Privacy policy",
      intro:
        "This policy explains what personal data we collect when you create an account, place an order, submit a quote or consultation request or chat with the AI assistant, how we use and store it, and how you can exercise your rights.",
      sections: [
        {
          heading: "Personal data we collect",
          paragraphs: [
            "When you create an account, place an order or submit a quote or consultation request, we collect only the details you provide on the form:",
          ],
          items: [
            "Full name, phone number, and email address.",
            "Delivery address (province/city and street address) or delivery country.",
            "Order notes and consultation or quote request messages.",
            "Products and quantities included in your order or quote request.",
            "Your password, if you create an account. It is stored only in a one-way encrypted form that store staff cannot read either.",
          ],
        },
        {
          heading: "Why we collect your data",
          paragraphs: [
            "We use your personal data strictly to handle your request or transaction:",
          ],
          items: [
            "To process, confirm, and deliver your order.",
            "To prepare quotes, recommend suitable products, and contact you about your request.",
            "To provide warranty support and meet accounting record obligations.",
            "To run your account: showing the orders you placed while signed in and filling in your details when you order.",
          ],
        },
        {
          heading: "Your consent",
          paragraphs: [
            "Before creating an account or submitting an order, quote request, or consultation form, you confirm your consent via the consent checkbox so the store may save and use your details to run your account, handle the order or contact you.",
          ],
        },
        {
          heading: "Who can see your data",
          paragraphs: [
            "Your information is accessed only by store staff who handle orders, quotes, and customer support.",
            "Delivery carriers receive only the details needed to deliver your shipment (such as recipient name, phone number, and delivery address).",
            "What you type to the AI assistant is sent to Google to produce answers, as described under AI assistant on this website below.",
          ],
        },
        {
          heading: "AI assistant on this website",
          paragraphs: [
            "The AI assistant answers questions about products, prices and policies from the store's own data. To produce an answer, what you type in the chat is sent to Google's Gemini service.",
            "We currently use the free tier of this service. Under Google's terms, Google may use chat content to improve its products, and Google's human reviewers may read it. Please do not type your name, phone number, address, passwords, card numbers or other personal information in the chat. When you want staff to contact you, press the request button and fill in the form.",
            "We keep conversations so staff can review them and improve our advice. A conversation with no new message for 90 days is deleted.",
            "The assistant's answers may be inaccurate. Prices, availability and sales are recalculated when you order; quotes, discounts and large orders are confirmed by staff.",
          ],
        },
        {
          heading: "How long we keep your data",
          paragraphs: [
            "We retain personal data for as long as needed to complete your order, fulfill warranty obligations, and meet accounting requirements.",
            "Account details are kept until you delete your account.",
            "AI assistant conversations are deleted after 90 days without a new message.",
          ],
        },
        {
          heading: "Cookies and browser storage",
          paragraphs: [
            "Our website uses cookies and browser storage for essential functionality:",
          ],
          items: [
            "Remembering your language and delivery region choice (Vietnam or International).",
            "Storing your shopping cart locally in your browser.",
            "Maintaining secure sign-in sessions for customers with an account and for store staff.",
            "Keeping your AI assistant conversation in the open browser tab until you close it.",
          ],
        },
        {
          heading: "Your personal data rights",
          paragraphs: [
            "Under Vietnamese personal data protection rules, you have the right to request access to, correction of, or deletion of your personal data, and to withdraw consent you previously gave.",
            "If you have an account, you can change your name and phone number and delete the account yourself on the My account page. Deleting the account removes its name, email, phone number and password; orders you placed stay, with the delivery details given when ordering, for the warranty and record-keeping purposes above.",
            "To exercise your other rights, please contact the store using the details below.",
          ],
        },
      ],
      relatedLinks: [{ subPath: "/contact", label: "Contact the store" }],
      contactHeading: "Personal data inquiries",
      contactIntro:
        "To access, correct, or delete your personal data or withdraw consent, please contact the store using the details below.",
      contactPageLinkLabel: "Open contact page",
      lastUpdated: LAST_UPDATED_EN,
    },
  },
  about: {
    title: "About us",
    description:
      "Learn about ACHOEN — a store selling POS machines, thermal printers, barcode scanners, cash drawers, and tech accessories.",
    breadcrumb: "About us",
    intro:
      "ACHOEN sells equipment for checkout counters, restaurants, and warehouses, and tech accessories for your desk and your free time.",
    sections: [
      {
        heading: "What we sell",
        paragraphs: [
          "We sell two kinds of goods: equipment for selling and stock keeping, and accessories you use every day with your computer and phone:",
        ],
        items: [
          "Touch, tabletop, and handheld POS machines.",
          "Corded, wireless, and desktop barcode scanners.",
          "Thermal receipt printers, label printers, and cash drawers.",
          "Over-ear, wireless, gaming, and sport headphones.",
          "Portable and tabletop speakers, and soundbars for computers.",
          "Mechanical and wireless keyboards, and computer mice.",
          "Fast chargers, power banks, and charging cables.",
        ],
      },
      {
        heading: "Ordering and quotes",
        paragraphs: [
          "Fixed-price products can be ordered online for delivery in Vietnam with cash on delivery or VietQR bank transfer. Our store confirms the shipping fee when confirming your order.",
          "For quote-only products whose prices change daily or orders delivered outside Vietnam, please submit a quote request or contact us so our staff can confirm availability and pricing.",
        ],
      },
    ],
    categoriesHeading: "Browse by category",
    categoriesDescription:
      "Explore the product categories currently available in our catalog.",
    categoriesNavLabel: "Product categories",
    contactHeading: "Need help choosing?",
    contactDescription:
      "Tell us about your store or the devices you use, and our staff will recommend suitable products.",
    contactLinkLabel: "Contact us",
    quoteLinkLabel: "Request a quote",
  },
  contact: {
    title: "Contact",
    description:
      "Store contact details and consultation request form for ACHOEN.",
    breadcrumb: "Contact",
    intro:
      "Reach out using the store contact channels below or send a consultation request and our staff will get back to you.",
    detailsHeading: "Store contact details",
    emptyStoreNotice:
      "Use the consultation form to leave your details and our store staff will follow up with you.",
    formHeading: "Send a consultation request",
    formDescription:
      "Share your contact details and what you are looking for so our staff can follow up.",
    quoteLinkLabel: "Need a detailed quote? Open the quote request page",
  },
};
