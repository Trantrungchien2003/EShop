import type { Guides } from "./types";

export const GUIDES_EN: Guides = {
  "printer-setup": {
    slug: "printer-setup",
    video: {
      youTubeId: "tK3H3MXlsm0",
      title: "OCOM OCBP-T4201 T4301 Print Guide for Labels with Gaps",
      channel: "OCOM Technologies Limited",
    },
    title: "Set up a thermal receipt or label printer",
    description:
      "Load paper, connect the cables, run a test print, install the driver and select your receipt or label printer in your POS software.",
    intro:
      "This guide covers 58 mm and 80 mm thermal receipt printers and thermal label printers. Follow the steps in order. If your model differs, check the manual that came with it.",
    kicker: "Thermal printers",
    needs: [
      "Printer and the supplied power cord or adapter",
      "USB or LAN cable, depending on the ports on your printer",
      "A roll of thermal paper or labels that fits your printer",
      "Computer or POS terminal with POS software installed",
    ],
    steps: [
      {
        heading: "Check the box contents",
        text: "Unpack the printer and check for the power cord or adapter, connection cable, sample roll and warranty card. Keep the box and warranty card until the warranty expires.",
        image: "/images/guides/printer-setup/step-1.svg",
        imageAlt:
          "Open box beside a printer, adapter, USB cable, paper roll and warranty card",
      },
      {
        heading: "Load the roll",
        text: "Open the cover and place the roll inside with the thermal side facing the print head. Pull out about 2–3 cm of paper and close the cover until it clicks. To find the thermal side, lightly scratch the paper with a fingernail. The thermal side will show a dark mark.\nFor a label printer, slide the roll onto the holder and adjust the guides to fit snugly against the edges of the labels. Follow the printer manual to calibrate the label size.",
        image: "/images/guides/printer-setup/step-2.svg",
        imageAlt:
          "Open printer with a paper roll in place and an arrow showing which way to pull the paper",
      },
      {
        heading: "Connect the power and data cables",
        text: "Plug the adapter into the printer and a power outlet. Connect the USB cable to your computer or POS terminal, or use a LAN cable to join the same network as your POS terminal. For a Bluetooth printer, pair it in your terminal’s Bluetooth settings.",
        image: "/images/guides/printer-setup/step-3.svg",
        imageAlt:
          "Power, USB and LAN cables being plugged into the back of a printer",
      },
      {
        heading: "Print a self-test page",
        text: "On most thermal printers, turn the printer off, hold down FEED and turn it back on. Release the button when printing starts. The page confirms the printer is working and lists connection details. Network printers also print their IP address. Keep the page for driver setup.",
        image: "/images/guides/printer-setup/step-4.svg",
        imageAlt:
          "Finger holding the FEED button as the printer prints a self-test page with an IP address",
      },
      {
        heading: "Install the driver",
        text: "Download the driver from “Drivers and documents” on the product page. Run the installer and select USB or enter the IP address printed in step 4. Print a test page from Windows when the installation finishes.",
        image: "/images/guides/printer-setup/step-5.svg",
        imageAlt: "Laptop showing the printer driver installer running",
      },
      {
        heading: "Select the printer in your POS software",
        text: "Select the printer you just installed and the correct paper size (58 mm, 80 mm or your label size). Print a test receipt. If you have a cash drawer connected to the printer, see the cash drawer setup guide.",
        image: "/images/guides/printer-setup/step-6.svg",
        imageAlt:
          "POS software on screen beside a printer with a freshly printed receipt",
      },
    ],
    tips: [
      "If the paper comes out blank, turn the roll over so the thermal side faces the print head.",
      "An error light or beep usually means the paper has run out or the cover is still open.",
      "If the print looks faint, switch off the printer and let it cool. Clean the print head with a cotton swab moistened with alcohol.",
      "Avoid touching the print head after a large print job. It may be hot.",
      "Heat, humidity and direct sunlight make thermal paper fade faster.",
    ],
  },
  "barcode-scanner-setup": {
    slug: "barcode-scanner-setup",
    video: {
      youTubeId: "aAZ5E2L0qqs",
      title: "How to use a barcode scanner with a computer",
      channel: "Jepower Guangzhou",
    },
    title: "Set up a barcode scanner",
    description:
      "Connect a wired or wireless scanner, test a barcode and adjust the settings using the configuration codes in the manual.",
    intro:
      "A barcode scanner enters codes into your computer like a keyboard, so it usually works as soon as you plug it in. This guide covers both wired and wireless scanners.",
    kicker: "Barcode scanners",
    needs: [
      "Scanner and the supplied USB cable or wireless receiver",
      "Charging cradle or cable for wireless scanners",
      "Scanner manual with configuration codes",
    ],
    steps: [
      {
        heading: "Plug in a wired scanner",
        text: "Connect the scanner’s USB cable to your computer or POS terminal. The scanner beeps when it’s ready. You usually won’t need to install a driver.",
        image: "/images/guides/barcode-scanner-setup/step-1.svg",
        imageAlt: "Wired scanner connected to a laptop’s USB port",
      },
      {
        heading: "Connect a wireless scanner",
        text: "Fully charge the battery before first use. Plug the supplied USB receiver into your computer or pair the scanner over Bluetooth using the configuration code in its manual.",
        image: "/images/guides/barcode-scanner-setup/step-2.svg",
        imageAlt:
          "Wireless scanner on a charging cradle with the USB receiver plugged into a laptop",
      },
      {
        heading: "Test a barcode",
        text: "Open Notepad or the search box in your POS software and scan a product barcode. If the digits appear and the cursor moves to the next line, the scanner is working correctly.",
        image: "/images/guides/barcode-scanner-setup/step-3.svg",
        imageAlt:
          "Scanner aimed at a barcode on a box with the digits shown on screen",
      },
      {
        heading: "Scan configuration codes",
        text: "To change how the scanner works, scan the configuration codes printed in the supplied manual. For example, you can add Enter after each code or turn on continuous scanning.",
        image: "/images/guides/barcode-scanner-setup/step-4.svg",
        imageAlt: "Scanner aimed at a configuration code in the manual",
      },
    ],
    tips: [
      "If characters are wrong or missing, turn off Vietnamese input tools (Unikey, EVKey and similar tools) while scanning and use an English keyboard layout.",
      "Use a 2D scanner for QR codes and codes on phone screens. A 1D scanner cannot read them.",
      "If a wireless scanner stops responding, charge the battery and plug the receiver back in.",
    ],
  },
  "pos-terminal-setup": {
    slug: "pos-terminal-setup",
    video: {
      youTubeId: "JxqqoO4yiJA",
      title: "How to install the self-service kiosk",
      channel: "OCOM Technologies Limited",
    },
    title: "Set up a POS terminal",
    description:
      "Position the terminal, connect the printer, scanner and cash drawer, complete the initial setup, install your POS software and print a test receipt.",
    intro:
      "This guide covers countertop touchscreen POS terminals running Windows or Android.",
    kicker: "POS terminals",
    needs: [
      "POS terminal and power adapter",
      "Receipt printer, barcode scanner and cash drawer, if used",
      "Wi‑Fi network or network cable",
      "Your store’s POS software account",
    ],
    steps: [
      {
        heading: "Position the terminal",
        text: "Choose a flat, dry spot on the counter away from direct sunlight. Leave room behind the terminal for cables. If the stand came separately, follow the manual to attach it.",
        image: "/images/guides/pos-terminal-setup/step-1.svg",
        imageAlt:
          "POS terminal on its stand with space behind it on the counter",
      },
      {
        heading: "Connect your devices",
        text: "Connect the receipt printer via USB or LAN and the barcode scanner via USB to the POS terminal. The cash drawer usually plugs into the DK port on the back of the printer or the terminal’s cash drawer port, if available.",
        image: "/images/guides/pos-terminal-setup/step-2.svg",
        imageAlt:
          "Back of a POS terminal with cables running to a printer, scanner and cash drawer",
      },
      {
        heading: "Turn on the terminal for the first time",
        text: "Plug in the adapter and press the power button. Follow the Windows or Android setup screens to select your language, set the time zone to Vietnam (GMT+7) and connect to the network.",
        image: "/images/guides/pos-terminal-setup/step-3.svg",
        imageAlt:
          "POS terminal showing the initial setup screen and a Wi‑Fi icon",
      },
      {
        heading: "Install your POS software",
        text: "Install the Windows or Android version of your store’s POS software and sign in with the store account.",
        image: "/images/guides/pos-terminal-setup/step-4.svg",
        imageAlt: "POS terminal downloading the sales app",
      },
      {
        heading: "Set up and test the printer",
        text: "Select the receipt printer and paper size in your POS software. Scan a barcode, print a test receipt and check that the cash drawer opens.",
        image: "/images/guides/pos-terminal-setup/step-5.svg",
        imageAlt:
          "POS terminal beside a freshly printed receipt and an open cash drawer",
      },
    ],
    tips: [
      "Wipe the screen with a soft, dry or slightly damp cloth. Never spray water directly onto the terminal.",
      "Shut down the terminal through the operating system before unplugging it.",
      "If the terminal doesn’t recognize a device, try another USB port and check your POS software settings.",
    ],
  },
  "handheld-pos-setup": {
    slug: "handheld-pos-setup",
    title: "Set up a handheld POS terminal or PDA",
    description:
      "Insert the battery and SIM, charge the device, turn it on, connect to a network, load paper if needed, install the app and print a test receipt.",
    intro:
      "This guide covers Android handheld POS devices with or without a built-in printer. If your model differs, check the manual that came with it.",
    kicker: "Handheld POS devices",
    needs: [
      "Handheld device, battery and supplied charger",
      "4G SIM card if you sell outside Wi‑Fi coverage",
      "Thermal paper roll that fits your device if it has a printer",
      "Google account to download apps",
    ],
    steps: [
      {
        heading: "Insert the battery and SIM",
        text: "Turn off the device and open the back cover. Insert the SIM and optional memory card into their slots. Fit the battery the right way round and close the cover.",
        image: "/images/guides/handheld-pos-setup/step-1.svg",
        imageAlt:
          "Handheld device with the back cover open as the SIM and battery are inserted",
      },
      {
        heading: "Fully charge the battery",
        text: "Use the supplied charger to fully charge the battery before first use.",
        image: "/images/guides/handheld-pos-setup/step-2.svg",
        imageAlt:
          "Handheld device plugged in with the battery indicator filling up",
      },
      {
        heading: "Turn on the device and connect to a network",
        text: "Hold down the power button to turn on the device. Follow the Android setup screens to select your language, connect to Wi‑Fi or 4G and sign in to your Google account.",
        image: "/images/guides/handheld-pos-setup/step-3.svg",
        imageAlt: "Handheld screen listing available Wi‑Fi networks",
      },
      {
        heading: "Load the paper",
        text: "If your device has a built-in printer, open the paper compartment and insert the roll with the end sticking out. Close the cover. Use the correct paper width for your model, usually 58 mm.",
        image: "/images/guides/handheld-pos-setup/step-4.svg",
        imageAlt:
          "Paper roll being placed in the open compartment at the top of the device",
      },
      {
        heading: "Install the app and print a test receipt",
        text: "Install your store’s sales or inventory app. If your device has a built-in printer, select it in the app settings and print a test receipt.",
        image: "/images/guides/handheld-pos-setup/step-5.svg",
        imageAlt: "Handheld device printing a short receipt",
      },
    ],
    tips: [
      "If the device gets hot or the battery drains quickly, close unused background apps.",
      "If the printer won’t print, check that the paper faces the right way and the cover is firmly closed.",
      "Keep the device dry and protect it from drops and impacts.",
    ],
  },
  "cash-drawer-setup": {
    slug: "cash-drawer-setup",
    title: "Set up a cash drawer",
    description:
      "Connect the drawer to a receipt printer, set it to open automatically when printing, print a test receipt and learn how to use the lock.",
    intro:
      "Most cash drawers connect to a receipt printer and open automatically when you print a receipt.",
    kicker: "Cash drawers",
    needs: [
      "Cash drawer, keys and supplied cable",
      "Receipt printer with a cash drawer port, usually marked DK",
    ],
    steps: [
      {
        heading: "Connect the cable to the printer",
        text: "Plug the drawer cable, which looks like a phone cord, into the port marked DK or Cash drawer on the back of the receipt printer. Never plug it into the LAN port.",
        image: "/images/guides/cash-drawer-setup/step-1.svg",
        imageAlt:
          "Drawer cable plugged into the printer’s DK port with the adjacent LAN port crossed out",
      },
      {
        heading: "Enable automatic opening",
        text: "In the printer driver settings or your POS software, turn on the option to open the cash drawer when printing a receipt.",
        image: "/images/guides/cash-drawer-setup/step-2.svg",
        imageAlt: "Settings window with the cash drawer switch turned on",
      },
      {
        heading: "Print a test receipt",
        text: "Print a receipt to check that the drawer opens. If it stays closed, make sure the cable is plugged in firmly and the drawer is unlocked.",
        image: "/images/guides/cash-drawer-setup/step-3.svg",
        imageAlt: "Cash drawer opening as the printer finishes a receipt",
      },
      {
        heading: "Use the lock",
        text: "Most locks have positions for locking the drawer, opening it automatically when printing and opening it manually. Check the drawer manual and keep the spare key somewhere safe.",
        image: "/images/guides/cash-drawer-setup/step-4.svg",
        imageAlt:
          "Cash drawer lock with three positions for locked, automatic and manual opening",
      },
    ],
    tips: [
      "If the drawer stays closed, try printing again. Check the cable and the drawer setting in your software.",
      "Too many coins can jam the tray.",
    ],
  },
  ultraviewer: {
    slug: "ultraviewer",
    video: {
      youTubeId: "FgSgdTMWg4E",
      title:
        "How to install and use UltraViewer for remote control (in Vietnamese)",
      channel: "Kiến thức Tin học",
    },
    title: "Install UltraViewer for remote support",
    description:
      "Download and install UltraViewer from the official website and share your ID and password with ACHOEN staff for remote setup help.",
    intro:
      "ACHOEN staff can help you install drivers or set up a printer remotely using UltraViewer. This remote control software runs on Windows and has a free version.",
    kicker: "Remote support",
    needs: [
      "Windows computer with an internet connection",
      "The store’s phone number or Zalo contact, listed on the Contact page",
    ],
    steps: [
      {
        heading: "Download from the official website",
        text: "Go to ultraviewer.net (English download page at ultraviewer.net/en/download.html) and download the installer. Only download UltraViewer from its official website.",
        image: "/images/guides/ultraviewer/step-1.svg",
        imageAlt: "Browser window with a large download button",
      },
      {
        heading: "Install UltraViewer",
        text: "Open the downloaded file. Its name starts with UltraViewer_setup. If Windows asks for permission to make changes, select Yes. Follow the on-screen instructions to finish installation.",
        image: "/images/guides/ultraviewer/step-2.svg",
        imageAlt: "Installer window with a progress bar",
      },
      {
        heading: "Find your ID and password",
        text: "Open UltraViewer. The main window shows your computer’s ID and password. The password changes each time you reopen the program.",
        image: "/images/guides/ultraviewer/step-3.svg",
        imageAlt: "UltraViewer window showing an ID and password",
      },
      {
        heading: "Share the details with ACHOEN staff",
        text: "Give your ID and password to ACHOEN staff using the store’s Zalo or phone number on the Contact page. Anyone with both details can control your computer, so never share them with strangers.",
        image: "/images/guides/ultraviewer/step-4.svg",
        imageAlt: "Phone sending a message with an ID and password",
      },
      {
        heading: "Follow the support session",
        text: "The staff member controls your computer to install a driver or set up a device. You can see each action on screen and take control back with your mouse at any point. Press F1 to open the chat window.",
        image: "/images/guides/ultraviewer/step-5.svg",
        imageAlt:
          "Computer screen showing the support agent’s cursor and a chat window",
      },
      {
        heading: "End the session",
        text: "Close UltraViewer to disconnect when you’re done. You’ll get a new password the next time you open it.",
        image: "/images/guides/ultraviewer/step-6.svg",
        imageAlt: "Window close button and a check mark indicating completion",
      },
    ],
    tips: [
      "If you can’t see your ID, check your internet connection and reopen UltraViewer.",
      "When you no longer need UltraViewer, uninstall it under Control Panel → Programs and Features.",
    ],
    notes: [
      "Only let people you trust control your computer.",
      "If you suspect a scam involving UltraViewer, report it to UltraViewer at ultraviewer.net/report-scam.aspx.",
    ],
  },
};
