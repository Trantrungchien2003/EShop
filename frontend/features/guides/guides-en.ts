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
  "headphones-setup": {
    slug: "headphones-setup",
    title: "Set up wired and wireless headphones",
    description:
      "Charge your headphones, pair over Bluetooth, get a comfortable fit or plug in a 3.5 mm jack, adjust the mic and volume, and store them safely.",
    intro:
      "This guide covers over-ear headphones, wireless earbuds and wired models. Follow the steps in order. Button layouts vary by model, so check the manual that came with it when needed.",
    kicker: "Headphones",
    needs: [
      "Headphones and charging case, if wireless",
      "Supplied charging cable or a compatible USB-C cable",
      "Included ear tips in different sizes for in-ear models",
      "Phone or computer with Bluetooth or a 3.5 mm audio jack",
    ],
    steps: [
      {
        heading: "Charge fully before first use",
        text: "For wireless models, charge both the headphones and the charging case fully with the supplied cable before you use them.\nThe indicator light usually changes colour or turns off when charging finishes. Check the manual that came with it to see what each light means.",
        image: "/images/guides/headphones-setup/step-1.svg",
        imageAlt:
          "Over-ear headphones plugged into a USB-C charging cable beside an earbuds case and a charging battery icon",
      },
      {
        heading: "Pair over Bluetooth",
        text: "Turn on the headphones and put them in pairing mode, usually by holding the power button or opening the charging case. Check the manual that came with it if your model differs.\nTurn on Bluetooth on your Android phone, iPhone, Windows PC or macOS computer, then choose your headphones from the list.",
        image: "/images/guides/headphones-setup/step-2.svg",
        imageAlt:
          "Over-ear headphones pairing over Bluetooth with a laptop and a smartphone",
      },
      {
        heading: "Get the right fit or plug in",
        text: "Match the left (L) and right (R) sides. For over-ear headphones, adjust the headband so the earcups sit evenly around your ears without pinching.\nFor earbuds, try the included ear tips until you get a snug, comfortable seal. For wired headphones, push the 3.5 mm plug all the way into the audio port.",
        image: "/images/guides/headphones-setup/step-3.svg",
        imageAlt:
          "Diagram showing how to wear over-ear headphones, choose an earbud tip size and plug in a 3.5 mm jack",
      },
      {
        heading: "Adjust the mic, volume and storage",
        text: "Play audio or make a test call to set a comfortable volume. If your headset has a boom mic, position it toward your mouth without touching your lips.\nWhen you finish, turn the headphones off or return earbuds to their case, and store them in a dry protective pouch or case.",
        image: "/images/guides/headphones-setup/step-4.svg",
        imageAlt:
          "Headset with an adjustable boom mic and volume buttons beside a protective zip carrying case",
      },
    ],
    tips: [
      "If the headphones do not appear in your Bluetooth list, restart pairing mode or disconnect them from a previously paired device.",
      "If the sound is quiet or uneven, make sure the 3.5 mm plug is pushed in firmly, clean the mesh gently and try a better-fitting ear tip.",
      "Avoid listening at high volume for long stretches to protect your hearing.",
      "Always pull by the plug rather than yanking the cable.",
    ],
  },
  "speaker-setup": {
    slug: "speaker-setup",
    title: "Set up and connect a speaker",
    description:
      "Place your speaker properly, power or charge it, connect via Bluetooth, USB or 3.5 mm, test the sound and care for water-resistant models.",
    intro:
      "This guide covers portable Bluetooth speakers and desktop speakers. Port layouts and buttons vary, so check the manual that came with it if your model differs.",
    kicker: "Speakers",
    needs: [
      "Speaker and the supplied power cord or charging cable",
      "A compatible charger for battery-powered models",
      "USB or 3.5 mm audio cable if you prefer a wired connection",
      "Phone or computer to play audio",
    ],
    steps: [
      {
        heading: "Place the speaker properly",
        text: "Set the speaker on a flat, sturdy table or shelf so it does not vibrate or slide while playing.\nLeave open space behind and around the speaker for balanced sound, and keep it away from heat sources and direct sunlight.",
        image: "/images/guides/speaker-setup/step-1.svg",
        imageAlt:
          "Speaker resting on a flat desk with clearance from the wall and a no-direct-sunlight symbol",
      },
      {
        heading: "Power or charge the speaker",
        text: "Plug a desktop speaker securely into a wall outlet. For a portable speaker, charge the battery fully with the supplied cable before first use.\nInsert the charging plug straight into the port and avoid pulling the cord tight.",
        image: "/images/guides/speaker-setup/step-2.svg",
        imageAlt:
          "Speaker plugged into a wall charger via USB-C with a charging battery icon above",
      },
      {
        heading: "Connect over Bluetooth or cable",
        text: "For Bluetooth, turn on the speaker and enter pairing mode (check the manual that came with it), then select the speaker on your Android phone, iPhone, Windows PC or macOS computer.\nFor a wired setup, plug in a USB or 3.5 mm cable and switch the speaker to that input if it has a mode button.",
        image: "/images/guides/speaker-setup/step-3.svg",
        imageAlt:
          "Speaker pairing over Bluetooth with a smartphone alongside USB and 3.5 mm cable plugs",
      },
      {
        heading: "Test playback and water-resistant care",
        text: "Play a track and raise the volume gradually on both the speaker and your device so the sound stays clear without distortion.\nIf your speaker is water-resistant, seal the rubber port flap tightly near water and dry the speaker completely before charging it again.",
        image: "/images/guides/speaker-setup/step-4.svg",
        imageAlt:
          "Speaker playing sound with volume buttons highlighted, plus water droplets and a rubber USB-C port flap closing",
      },
    ],
    tips: [
      "If Bluetooth audio cuts out, move your phone closer and clear thick obstacles between them.",
      "If a wired speaker is silent, verify the selected input on the speaker and choose the right audio output on your computer.",
      "Avoid running the speaker at maximum volume continuously to prevent distortion and wear.",
      "Even on water-resistant models, avoid saltwater or soapy water. Rinse gently with clean water if needed and dry it according to the manual that came with it.",
    ],
  },
  "keyboard-setup": {
    slug: "keyboard-setup",
    title: "Set up and clean a keyboard",
    description:
      "Connect your keyboard via USB-C, a 2.4G receiver or Bluetooth, switch between Windows and macOS modes, test the keys and clean it safely.",
    intro:
      "This guide covers wired, 2.4G wireless and Bluetooth keyboards. Key combinations for switching modes vary by model, so check the manual that came with it when needed.",
    kicker: "Keyboards",
    needs: [
      "Keyboard and the supplied USB-C cable or 2.4G USB receiver",
      "Batteries or charging cable for wireless models",
      "Windows or macOS computer, phone or tablet",
      "Soft brush and dry microfiber cloth for routine cleaning",
    ],
    steps: [
      {
        heading: "Connect via USB-C or 2.4G receiver",
        text: "For a wired connection, plug the USB-C cable into the keyboard and your computer, and switch the keyboard to wired mode if it has a mode switch.\nFor 2.4G wireless, switch the keyboard to 2.4G mode and plug the supplied USB receiver into your computer. It usually works within seconds.",
        image: "/images/guides/keyboard-setup/step-1.svg",
        imageAlt:
          "Keyboard connected to a laptop with a USB-C cable or a 2.4G USB receiver",
      },
      {
        heading: "Pair over Bluetooth",
        text: "Switch the keyboard to Bluetooth mode and start pairing according to the manual that came with it. Many keyboards can store multiple device channels.\nOpen Bluetooth settings on your Windows PC, macOS computer, Android phone or iPhone and pick the keyboard from the list.",
        image: "/images/guides/keyboard-setup/step-2.svg",
        imageAlt:
          "Wireless keyboard pairing over Bluetooth with a laptop and a smartphone",
      },
      {
        heading: "Choose Windows/macOS mode and test keys",
        text: "If your keyboard has a Windows and macOS switch or shortcut, select the operating system you use so modifier keys match (check the manual that came with it).\nOpen a text editor and type across the letters, numbers, spacebar and arrow keys to make sure every key responds cleanly.",
        image: "/images/guides/keyboard-setup/step-3.svg",
        imageAlt:
          "Close-up of a keyboard mode switch beside a monitor testing key presses",
      },
      {
        heading: "Clean the keyboard",
        text: "Turn off or unplug the keyboard before cleaning. Tilt it gently to shake out loose crumbs, then sweep between the keys with a soft brush.\nWipe the keycaps with a dry or barely damp soft cloth. Never spray liquid directly onto the keyboard.",
        image: "/images/guides/keyboard-setup/step-4.svg",
        imageAlt:
          "Soft brush sweeping dust off a keyboard beside a folded cloth and a no-spray symbol",
      },
    ],
    tips: [
      "If the keyboard does not type, check the power switch, battery level and whether the active mode matches wired, 2.4G or Bluetooth.",
      "If modifier or function keys behave unexpectedly, check the Windows/macOS switch on the keyboard.",
      "Out of the box, the 2.4G USB receiver is often tucked inside a slot on the underside of the keyboard.",
      "Only remove keycaps for deep cleaning if your model supports it, and follow the manual that came with it.",
    ],
  },
  "mouse-setup": {
    slug: "mouse-setup",
    title: "Set up and use a mouse",
    description:
      "Connect your mouse via a 2.4G receiver, cable or Bluetooth, rest your hand properly, adjust DPI and pointer speed, clean the sensor and manage power.",
    intro:
      "This guide covers wired, 2.4G wireless and Bluetooth mice. Switch locations and DPI buttons vary by model, so check the manual that came with it when needed.",
    kicker: "Mice",
    needs: [
      "Mouse and the supplied 2.4G USB receiver or cable",
      "AA/AAA battery or charging cable for wireless models",
      "Flat, non-reflective mouse pad",
      "Dry cotton swab to clean the optical sensor",
    ],
    steps: [
      {
        heading: "Connect via 2.4G, cable or Bluetooth",
        text: "Insert the battery or charge the mouse, then turn on the power switch underneath. For a wired mouse, simply plug the USB cable into your computer.\nFor 2.4G, plug in the USB receiver. For Bluetooth, enter pairing mode following the manual that came with it, then select the mouse on Windows, macOS, Android or iPhone.",
        image: "/images/guides/mouse-setup/step-1.svg",
        imageAlt:
          "Mouse connecting to a laptop via Bluetooth, a 2.4G USB receiver or a USB-C cable",
      },
      {
        heading: "Position your hand and surface",
        text: "Rest your palm lightly on the mouse and keep your wrist straight and relaxed instead of bending it upward or pressing it against the desk edge.\nUse a mouse pad or a flat matte surface. Avoid clear glass and glossy, reflective desks.",
        image: "/images/guides/mouse-setup/step-2.svg",
        imageAlt:
          "Hand resting on a mouse on a mouse pad with a straight wrist guide beside a no-glass-surface symbol",
      },
      {
        heading: "Adjust DPI and pointer speed",
        text: "If your mouse has a DPI button, usually behind the scroll wheel or underneath, press it to cycle through sensitivity levels until movement feels comfortable. Check the manual that came with it for the preset levels.\nYou can fine-tune pointer speed further in Windows or macOS mouse settings.",
        image: "/images/guides/mouse-setup/step-3.svg",
        imageAlt:
          "Top view of a mouse highlighting the DPI button and sensitivity levels beside a monitor with a pointer speed slider",
      },
      {
        heading: "Clean the sensor and replace or charge power",
        text: "If the cursor stutters or skips, turn the mouse off and gently wipe dust from the optical sensor opening and glide feet with a dry cotton swab.\nWhen the low-battery light appears, replace disposable batteries matching the (+) and (-) marks or plug in the charging cable for rechargeable models.",
        image: "/images/guides/mouse-setup/step-4.svg",
        imageAlt:
          "Cotton swab cleaning a mouse optical sensor with a battery sliding in, beside a rechargeable mouse plugged into USB-C",
      },
    ],
    tips: [
      "If tracking lags or drops, move the 2.4G receiver to a closer USB port and check the battery.",
      "Avoid looking directly into the optical sensor while the mouse is powered on.",
      "Switch the mouse off before packing it in a bag to save battery and prevent accidental clicks.",
      "If your mouse supports custom buttons or DPI software, check Drivers and documents on the product page or the manual that came with it.",
    ],
  },
  "safe-charging": {
    slug: "safe-charging",
    title: "Charge devices and use power banks safely",
    description:
      "Pick the right charger and cable, charge phones and laptops safely, use a power bank properly and follow heat, moisture, battery and flight rules.",
    intro:
      "This guide covers wall chargers, cables and power banks for phones, laptops and accessories. Always match the power ratings printed on your device or in the manual that came with it.",
    kicker: "Chargers & power banks",
    needs: [
      "Intact, certified wall charger with clearly printed output ratings",
      "Compatible charging cable with no fraying or cracks",
      "Power bank for charging on the go, if used",
      "Dry, sturdy wall outlet in a well-ventilated spot",
    ],
    steps: [
      {
        heading: "Choose the right charger and cable",
        text: "Check the charging wattage and standard your phone or laptop supports in the manual that came with it, then match it with a suitable charger.\nUse an intact cable rated for that power output with snug connectors. Stop using any cable that is frayed, kinked or loose.",
        image: "/images/guides/safe-charging/step-1.svg",
        imageAlt:
          "USB-C wall charger beside an intact coiled cable with a check mark and a frayed cable crossed out",
      },
      {
        heading: "Charge your phone and laptop",
        text: "Plug the charger firmly into the wall outlet first, then insert the cable straight into your Android phone, iPhone or laptop.\nOn multi-port chargers, check each port’s output label and plug your laptop into the higher-wattage port. Always pull by the plug body when disconnecting.",
        image: "/images/guides/safe-charging/step-2.svg",
        imageAlt:
          "Dual-port USB-C wall charger plugged into an outlet, charging a smartphone and a laptop at the same time",
      },
      {
        heading: "Recharge and use a power bank",
        text: "Recharge the power bank through its input port, usually USB-C, with a compatible charger and watch the LEDs or display to see when it is full.\nUse the matching output port to charge your phone or accessories. Avoid charging and discharging the power bank at the same time unless the manual that came with it says it supports pass-through charging.",
        image: "/images/guides/safe-charging/step-3.svg",
        imageAlt:
          "Wall charger recharging a power bank while the power bank charges a smartphone via USB-C",
      },
      {
        heading: "Follow safety and flight rules",
        text: "Charge in a cool, ventilated spot away from direct sun, heat sources, moisture and pillows or blankets.\nStop using any battery or power bank immediately if it swells, warps, leaks or overheats. When flying, always pack power banks in carry-on luggage, never in checked bags, and follow your airline’s capacity limits.",
        image: "/images/guides/safe-charging/step-4.svg",
        imageAlt:
          "Four safety panels: avoid heat, avoid moisture, do not use a swollen battery and pack power banks in carry-on luggage on flights",
      },
    ],
    tips: [
      "If charging feels unusually slow, check the charger’s wattage, test another cable and clear lint gently from the charging port.",
      "Mild warmth during fast charging is normal, but unplug immediately if the charger feels too hot to hold or smells burnt.",
      "Do not use a charger or power bank with a cracked shell after a hard drop.",
      "If you store a power bank for months, leave it around half charged and top it up every few months.",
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
      "ACHOEN staff can help you install printer and scanner drivers or set up headphones, a keyboard or a mouse on your computer remotely using UltraViewer. This remote control software runs on Windows and has a free version.",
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
