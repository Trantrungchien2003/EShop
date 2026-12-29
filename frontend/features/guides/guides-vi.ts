import type { Guides } from "./types";

export const GUIDES_VI: Guides = {
  "printer-setup": {
    slug: "printer-setup",
    video: {
      youTubeId: "tK3H3MXlsm0",
      title: "Hướng dẫn in tem có khe hở trên máy OCOM OCBP-T4201 và T4301",
      channel: "OCOM Technologies Limited",
    },
    title: "Lắp đặt máy in nhiệt (hóa đơn và tem nhãn)",
    description:
      "Các bước lắp giấy, nối cáp, in thử, cài driver và chọn máy in trong phần mềm bán hàng cho máy in hóa đơn và máy in tem nhãn.",
    intro:
      "Hướng dẫn chung cho máy in nhiệt in hóa đơn khổ 58 mm, 80 mm và máy in tem nhãn. Làm lần lượt từng bước; nếu máy của bạn khác ở bước nào, xem sách hướng dẫn đi kèm máy.",
    kicker: "Máy in nhiệt",
    needs: [
      "Máy in, dây nguồn hoặc adapter đi kèm",
      "Cáp USB hoặc cáp mạng LAN (tùy cổng máy hỗ trợ)",
      "Cuộn giấy in nhiệt hoặc cuộn tem đúng khổ của máy",
      "Máy tính hoặc máy POS đã cài phần mềm bán hàng",
    ],
    steps: [
      {
        heading: "Kiểm tra hộp máy",
        text: "Mở hộp và kiểm tra đủ máy in, dây nguồn hoặc adapter, cáp kết nối, cuộn giấy mẫu và phiếu bảo hành. Giữ hộp và phiếu bảo hành đến khi hết thời hạn bảo hành.",
        image: "/images/guides/printer-setup/step-1.svg",
        imageAlt:
          "Hộp máy mở, bên cạnh là máy in, adapter, cáp USB, cuộn giấy và phiếu bảo hành",
      },
      {
        heading: "Lắp cuộn giấy",
        text: "Mở nắp máy, đặt cuộn giấy vào khoang sao cho mặt nhiệt hướng về phía đầu in, kéo dư giấy ra ngoài khoảng 2–3 cm rồi đóng nắp đến khi khớp. Mẹo: cào nhẹ móng tay lên giấy, mặt nào hiện vệt đen là mặt nhiệt.\nVới máy in tem nhãn: luồn cuộn tem qua thanh giữ, chỉnh thanh dẫn ôm sát mép tem, rồi hiệu chỉnh khổ tem theo sách hướng dẫn của máy.",
        image: "/images/guides/printer-setup/step-2.svg",
        imageAlt:
          "Máy in mở nắp, cuộn giấy được đặt vào khoang, mũi tên chỉ chiều kéo giấy ra",
      },
      {
        heading: "Cắm nguồn và cáp kết nối",
        text: "Cắm adapter vào máy và ổ điện. Nối cáp USB vào máy tính hoặc máy POS, hoặc cắm cáp LAN vào cùng mạng với máy bán hàng. Máy in Bluetooth thì ghép đôi trong phần cài đặt Bluetooth của máy bán hàng.",
        image: "/images/guides/printer-setup/step-3.svg",
        imageAlt:
          "Mặt sau máy in với các cổng nguồn, USB và LAN đang được cắm cáp",
      },
      {
        heading: "In trang tự kiểm tra",
        text: "Trên phần lớn máy in nhiệt: tắt máy, giữ nút FEED rồi bật nguồn, thả nút khi máy bắt đầu in. Trang in ra cho biết máy hoạt động tốt và thông tin cổng kết nối; máy in mạng in kèm địa chỉ IP, hãy giữ lại trang này cho bước cài driver.",
        image: "/images/guides/printer-setup/step-4.svg",
        imageAlt:
          "Ngón tay giữ nút FEED, máy in nhả ra trang tự kiểm tra có địa chỉ IP",
      },
      {
        heading: "Cài driver",
        text: 'Tải driver trong mục "Driver và tài liệu" trên trang sản phẩm, chạy file cài đặt và chọn đúng cổng: USB, hoặc nhập địa chỉ IP in ở bước 4. Cài xong, in thử một trang từ Windows để kiểm tra.',
        image: "/images/guides/printer-setup/step-5.svg",
        imageAlt: "Laptop hiển thị cửa sổ cài đặt driver máy in đang chạy",
      },
      {
        heading: "Chọn máy in trong phần mềm bán hàng",
        text: "Trong phần mềm bán hàng, chọn máy in vừa cài và đúng khổ giấy (58 mm, 80 mm hoặc cỡ tem), rồi in thử một hóa đơn. Nếu có ngăn kéo đựng tiền nối vào máy in, xem thêm hướng dẫn lắp ngăn kéo.",
        image: "/images/guides/printer-setup/step-6.svg",
        imageAlt: "Màn hình phần mềm bán hàng và máy in vừa in xong hóa đơn",
      },
    ],
    tips: [
      "In ra giấy trắng: cuộn giấy bị lắp ngược mặt, lật lại cuộn giấy.",
      "Đèn báo lỗi sáng hoặc máy kêu bíp: thường do hết giấy hoặc nắp chưa đóng chặt.",
      "Bản in mờ: vệ sinh đầu in bằng tăm bông thấm cồn khi máy đã tắt và nguội.",
      "Không chạm vào đầu in ngay sau khi in nhiều, đầu in có thể nóng.",
      "Giấy in nhiệt phai nhanh ở nơi nóng, ẩm hoặc nắng trực tiếp.",
    ],
  },
  "barcode-scanner-setup": {
    slug: "barcode-scanner-setup",
    video: {
      youTubeId: "aAZ5E2L0qqs",
      title: "Cách dùng máy quét mã vạch với máy tính",
      channel: "Jepower Guangzhou",
    },
    title: "Lắp đặt máy quét mã vạch",
    description:
      "Cắm máy quét có dây hoặc không dây, quét thử và cài đặt bằng mã cấu hình trong sách hướng dẫn.",
    intro:
      "Máy quét mã vạch nhập mã vào máy tính như một bàn phím, nên thường cắm vào là dùng được. Các bước dưới đây áp dụng cho cả máy có dây và không dây.",
    kicker: "Máy quét mã vạch",
    needs: [
      "Máy quét và cáp USB hoặc đầu thu không dây đi kèm",
      "Đế sạc hoặc cáp sạc (máy không dây)",
      "Sách hướng dẫn đi kèm máy (có các mã cấu hình)",
    ],
    steps: [
      {
        heading: "Cắm máy quét có dây",
        text: "Cắm cáp USB của máy quét vào máy tính hoặc máy POS. Máy kêu bíp khi sẵn sàng; thường không cần cài driver.",
        image: "/images/guides/barcode-scanner-setup/step-1.svg",
        imageAlt: "Máy quét có dây nối cáp vào cổng USB của laptop",
      },
      {
        heading: "Kết nối máy quét không dây",
        text: "Sạc đầy pin trước lần dùng đầu. Cắm đầu thu USB đi kèm vào máy tính, hoặc ghép đôi Bluetooth bằng mã cấu hình trong sách hướng dẫn của máy.",
        image: "/images/guides/barcode-scanner-setup/step-2.svg",
        imageAlt:
          "Máy quét không dây trên đế sạc và đầu thu USB cắm vào laptop",
      },
      {
        heading: "Quét thử",
        text: "Mở Notepad hoặc ô tìm kiếm trong phần mềm bán hàng rồi quét một mã vạch trên sản phẩm. Dãy số hiện ra và tự xuống dòng là máy hoạt động đúng.",
        image: "/images/guides/barcode-scanner-setup/step-3.svg",
        imageAlt:
          "Máy quét chiếu tia vào mã vạch trên hộp, màn hình hiện dãy số",
      },
      {
        heading: "Cài đặt bằng mã cấu hình",
        text: "Muốn đổi cách hoạt động, ví dụ thêm Enter sau mỗi mã hoặc bật quét liên tục, hãy quét các mã cấu hình in trong sách hướng dẫn đi kèm máy.",
        image: "/images/guides/barcode-scanner-setup/step-4.svg",
        imageAlt: "Máy quét chiếu tia vào mã cấu hình trong sách hướng dẫn",
      },
    ],
    tips: [
      "Ra ký tự sai hoặc thiếu chữ: tắt bộ gõ tiếng Việt (Unikey, EVKey…) khi quét và để bàn phím ở kiểu tiếng Anh.",
      "Máy quét 1D không đọc được mã QR và mã trên màn hình điện thoại; cần máy quét 2D.",
      "Máy không dây không phản hồi: sạc pin, rồi cắm lại đầu thu.",
    ],
  },
  "pos-terminal-setup": {
    slug: "pos-terminal-setup",
    video: {
      youTubeId: "JxqqoO4yiJA",
      title: "Cách lắp máy kiosk tự phục vụ",
      channel: "OCOM Technologies Limited",
    },
    title: "Lắp đặt máy POS bán hàng",
    description:
      "Đặt máy, nối máy in, máy quét và ngăn kéo, bật máy lần đầu, cài phần mềm bán hàng và in thử.",
    intro:
      "Hướng dẫn chung cho máy POS màn hình cảm ứng để quầy, chạy Windows hoặc Android.",
    kicker: "Máy POS bán hàng",
    needs: [
      "Máy POS và adapter nguồn",
      "Máy in hóa đơn, máy quét mã vạch, ngăn kéo đựng tiền (nếu dùng)",
      "Mạng Wi‑Fi hoặc cáp mạng",
      "Tài khoản phần mềm bán hàng của cửa hàng",
    ],
    steps: [
      {
        heading: "Đặt máy",
        text: "Đặt máy trên mặt quầy phẳng, khô ráo, tránh nắng trực tiếp; chừa khoảng trống phía sau để đi dây. Lắp chân đế theo sách hướng dẫn nếu chân đế được tháo rời.",
        image: "/images/guides/pos-terminal-setup/step-1.svg",
        imageAlt:
          "Máy POS trên chân đế đặt trên quầy, chừa khoảng trống phía sau",
      },
      {
        heading: "Nối các thiết bị",
        text: "Cắm máy in hóa đơn (USB hoặc LAN) và máy quét mã vạch (USB) vào máy POS. Ngăn kéo đựng tiền thường nối vào cổng DK phía sau máy in, hoặc vào cổng ngăn kéo của máy POS nếu máy có.",
        image: "/images/guides/pos-terminal-setup/step-2.svg",
        imageAlt:
          "Mặt sau máy POS nối dây tới máy in, máy quét và ngăn kéo đựng tiền",
      },
      {
        heading: "Bật máy lần đầu",
        text: "Cắm adapter và bấm nút nguồn. Làm theo màn hình cài đặt của Windows hoặc Android: chọn ngôn ngữ, múi giờ Việt Nam (GMT+7) và kết nối mạng.",
        image: "/images/guides/pos-terminal-setup/step-3.svg",
        imageAlt:
          "Màn hình máy POS hiện bước cài đặt ban đầu và biểu tượng Wi‑Fi",
      },
      {
        heading: "Cài phần mềm bán hàng",
        text: "Cài phần mềm bán hàng cửa hàng đang dùng, bản cho Windows hoặc Android, rồi đăng nhập tài khoản cửa hàng.",
        image: "/images/guides/pos-terminal-setup/step-4.svg",
        imageAlt: "Màn hình máy POS đang tải ứng dụng bán hàng",
      },
      {
        heading: "Thiết lập và in thử",
        text: "Trong phần mềm, chọn máy in hóa đơn và khổ giấy, quét thử một mã vạch, in thử một hóa đơn và kiểm tra ngăn kéo có bật ra.",
        image: "/images/guides/pos-terminal-setup/step-5.svg",
        imageAlt:
          "Máy POS, máy in vừa in hóa đơn và ngăn kéo đựng tiền đang mở",
      },
    ],
    tips: [
      "Lau màn hình bằng khăn mềm khô hoặc hơi ẩm, không xịt nước trực tiếp lên máy.",
      "Tắt máy từ hệ điều hành trước khi rút điện.",
      "Thiết bị cắm vào không nhận: thử cổng USB khác và kiểm tra trong phần cài đặt của phần mềm bán hàng.",
    ],
  },
  "handheld-pos-setup": {
    slug: "handheld-pos-setup",
    title: "Lắp đặt máy POS cầm tay và PDA",
    description:
      "Lắp pin và SIM, sạc pin, bật máy và kết nối mạng, lắp giấy cho máy có máy in, cài ứng dụng và in thử.",
    intro:
      "Áp dụng cho máy POS cầm tay chạy Android, có hoặc không có máy in tích hợp. Nếu máy của bạn khác ở bước nào, xem sách hướng dẫn đi kèm máy.",
    kicker: "Máy POS cầm tay",
    needs: [
      "Máy cầm tay, pin và bộ sạc đi kèm",
      "SIM 4G (nếu bán hàng ngoài vùng Wi‑Fi)",
      "Cuộn giấy in nhiệt đúng khổ của máy (máy có máy in)",
      "Tài khoản Google để tải ứng dụng",
    ],
    steps: [
      {
        heading: "Lắp pin và SIM",
        text: "Tắt máy, mở nắp lưng, lắp SIM và thẻ nhớ (nếu dùng) vào đúng khe, đặt pin đúng chiều rồi đóng nắp.",
        image: "/images/guides/handheld-pos-setup/step-1.svg",
        imageAlt:
          "Mặt lưng máy cầm tay mở nắp, thẻ SIM và pin đang được lắp vào",
      },
      {
        heading: "Sạc đầy pin",
        text: "Sạc đầy pin bằng bộ sạc đi kèm trước lần dùng đầu tiên.",
        image: "/images/guides/handheld-pos-setup/step-2.svg",
        imageAlt: "Máy cầm tay đang cắm sạc, màn hình hiện pin đang đầy dần",
      },
      {
        heading: "Bật máy và kết nối mạng",
        text: "Giữ nút nguồn để bật máy, làm theo màn hình cài đặt Android: chọn ngôn ngữ, kết nối Wi‑Fi hoặc 4G và đăng nhập tài khoản Google.",
        image: "/images/guides/handheld-pos-setup/step-3.svg",
        imageAlt: "Màn hình máy cầm tay hiện danh sách mạng Wi‑Fi",
      },
      {
        heading: "Lắp giấy in",
        text: "Với máy có máy in tích hợp: mở nắp khoang giấy, đặt cuộn giấy với đầu giấy kéo ra ngoài rồi đóng nắp. Dùng giấy đúng khổ của máy, thường là 58 mm.",
        image: "/images/guides/handheld-pos-setup/step-4.svg",
        imageAlt:
          "Khoang giấy trên đầu máy cầm tay mở, cuộn giấy đang được đặt vào",
      },
      {
        heading: "Cài ứng dụng và in thử",
        text: "Cài ứng dụng bán hàng hoặc kiểm kho cửa hàng đang dùng. Nếu máy có máy in tích hợp, chọn máy in đó trong phần cài đặt của ứng dụng và in thử một hóa đơn.",
        image: "/images/guides/handheld-pos-setup/step-5.svg",
        imageAlt: "Máy cầm tay in ra một hóa đơn ngắn",
      },
    ],
    tips: [
      "Máy nóng hoặc hao pin nhanh: tắt các ứng dụng chạy nền không dùng đến.",
      "Không in được: kiểm tra giấy đã lắp đúng mặt và nắp khoang giấy đã đóng chặt.",
      "Để máy nơi khô ráo, tránh rơi và va đập.",
    ],
  },
  "cash-drawer-setup": {
    slug: "cash-drawer-setup",
    title: "Lắp đặt ngăn kéo đựng tiền",
    description:
      "Nối ngăn kéo vào máy in hóa đơn, bật tự mở khi in, in thử và dùng ổ khóa đúng cách.",
    intro:
      "Phần lớn ngăn kéo đựng tiền nối vào máy in hóa đơn và tự bật ra khi in hóa đơn.",
    kicker: "Ngăn kéo đựng tiền",
    needs: [
      "Ngăn kéo, chìa khóa và cáp đi kèm",
      "Máy in hóa đơn có cổng ngăn kéo (thường ghi DK)",
    ],
    steps: [
      {
        heading: "Nối cáp vào máy in",
        text: "Cắm đầu cáp của ngăn kéo (giống dây điện thoại) vào cổng ghi DK hoặc Cash drawer phía sau máy in hóa đơn. Không cắm vào cổng mạng LAN.",
        image: "/images/guides/cash-drawer-setup/step-1.svg",
        imageAlt:
          "Cáp ngăn kéo cắm vào cổng DK sau máy in, cổng LAN bên cạnh bị gạch chéo",
      },
      {
        heading: "Bật tự mở ngăn kéo",
        text: "Trong phần cài đặt driver máy in hoặc trong phần mềm bán hàng, bật tùy chọn mở ngăn kéo khi in hóa đơn.",
        image: "/images/guides/cash-drawer-setup/step-2.svg",
        imageAlt: "Cửa sổ cài đặt có công tắc mở ngăn kéo đang bật",
      },
      {
        heading: "In thử",
        text: "In thử một hóa đơn: ngăn kéo phải bật ra. Nếu không, kiểm tra cáp đã cắm chặt và ổ khóa không ở vị trí khóa.",
        image: "/images/guides/cash-drawer-setup/step-3.svg",
        imageAlt: "Máy in vừa in hóa đơn và ngăn kéo đồng thời bật ra",
      },
      {
        heading: "Dùng ổ khóa",
        text: "Ổ khóa thường có các vị trí khóa hẳn, mở tự động khi in và mở bằng tay; xem sách hướng dẫn của máy. Cất chìa dự phòng ở nơi an toàn.",
        image: "/images/guides/cash-drawer-setup/step-4.svg",
        imageAlt:
          "Ổ khóa trên mặt ngăn kéo với ba vị trí: khóa, mở tự động, mở bằng tay",
      },
    ],
    tips: [
      "Ngăn kéo không bật: thử in lại, kiểm tra cáp và tùy chọn mở ngăn kéo trong phần mềm.",
      "Không chất quá nhiều tiền xu làm kẹt khay.",
    ],
  },
  "headphones-setup": {
    slug: "headphones-setup",
    title: "Hướng dẫn dùng tai nghe có dây và không dây",
    description:
      "Cách sạc lần đầu, ghép đôi Bluetooth, đeo tai nghe và chọn cỡ đệm tai, cắm giắc 3.5 mm, chỉnh micro, âm lượng và bảo quản tai nghe.",
    intro:
      "Hướng dẫn chung cho tai nghe chụp tai, tai nghe nhét tai không dây và tai nghe có dây. Làm lần lượt từng bước; nếu nút bấm trên tai nghe của bạn khác, xem sách hướng dẫn đi kèm.",
    kicker: "Tai nghe",
    needs: [
      "Tai nghe và hộp sạc (nếu là tai nghe không dây)",
      "Cáp sạc đi kèm hoặc cáp USB-C phù hợp",
      "Bộ đệm tai nhiều cỡ đi kèm (với tai nghe nhét tai)",
      "Điện thoại hoặc máy tính có Bluetooth hoặc cổng 3.5 mm",
    ],
    steps: [
      {
        heading: "Sạc đầy pin lần đầu",
        text: "Với tai nghe không dây, bạn nên sạc đầy pin cho tai nghe và hộp sạc trước lần dùng đầu tiên bằng cáp đi kèm.\nĐèn báo trên tai nghe hoặc hộp sạc thường đổi màu hoặc tắt khi pin đầy; xem sách hướng dẫn đi kèm để biết ý nghĩa màu đèn.",
        image: "/images/guides/headphones-setup/step-1.svg",
        imageAlt:
          "Tai nghe chụp tai cắm cáp sạc USB-C bên cạnh hộp sạc tai nghe nhét tai và biểu tượng pin đang sạc",
      },
      {
        heading: "Ghép đôi Bluetooth",
        text: "Bật tai nghe và đưa về chế độ ghép đôi (thường bằng cách giữ nút nguồn hoặc mở nắp hộp sạc; xem sách hướng dẫn đi kèm).\nTrên điện thoại Android, iPhone hoặc máy tính Windows, macOS, bật Bluetooth rồi chọn tên tai nghe trong danh sách để kết nối.",
        image: "/images/guides/headphones-setup/step-2.svg",
        imageAlt:
          "Tai nghe chụp tai đang kết nối Bluetooth với laptop và điện thoại",
      },
      {
        heading: "Đeo đúng và chọn cỡ đệm tai",
        text: "Đeo đúng bên trái (L) và phải (R). Với tai nghe chụp tai, chỉnh khung choàng đầu vừa vặn để chụp ôm đều tai mà không ép chặt.\nVới tai nghe nhét tai, thử các cỡ đệm đi kèm để chọn cỡ kín tai và êm nhất. Với tai nghe có dây, cắm thẳng giắc 3.5 mm hết cỡ vào cổng âm thanh.",
        image: "/images/guides/headphones-setup/step-3.svg",
        imageAlt:
          "Minh họa đeo tai nghe chụp tai, chọn cỡ đệm tai cho tai nghe nhét tai và cắm giắc 3.5 mm",
      },
      {
        heading: "Chỉnh micro, âm lượng và cất giữ",
        text: "Mở nhạc hoặc gọi thử để chỉnh âm lượng ở mức vừa tai. Nếu tai nghe có cần micro, gạt cần micro về phía miệng nhưng không chạm sát môi.\nKhi dùng xong, tắt nguồn (hoặc cho tai nghe nhét tai vào hộp sạc) và cất vào túi hoặc hộp bảo vệ nơi khô ráo.",
        image: "/images/guides/headphones-setup/step-4.svg",
        imageAlt:
          "Tai nghe có cần micro với nút tăng giảm âm lượng và hộp đựng bảo vệ có khóa kéo",
      },
    ],
    tips: [
      "Không thấy tai nghe trong danh sách Bluetooth: tắt rồi bật lại chế độ ghép đôi, hoặc ngắt kết nối khỏi thiết bị đã ghép trước đó.",
      "Nghe nhỏ hoặc lệch một bên: kiểm tra giắc 3.5 mm đã cắm hết cỡ, vệ sinh nhẹ màng loa và thử cỡ đệm tai khít hơn.",
      "Tránh nghe âm lượng quá lớn trong thời gian dài để bảo vệ thính giác.",
      "Không kéo mạnh dây cáp khi rút; cầm vào phần đầu giắc cắm.",
    ],
  },
  "speaker-setup": {
    slug: "speaker-setup",
    title: "Hướng dẫn đặt và kết nối loa",
    description:
      "Cách đặt loa đúng vị trí, cấp nguồn hoặc sạc pin, kết nối Bluetooth hay cáp USB/3.5 mm, phát thử và giữ bền loa kháng nước.",
    intro:
      "Hướng dẫn chung cho loa Bluetooth di động và loa để bàn. Nếu vị trí nút hoặc cổng trên loa của bạn khác, xem sách hướng dẫn đi kèm.",
    kicker: "Loa",
    needs: [
      "Loa và dây nguồn hoặc cáp sạc đi kèm",
      "Củ sạc phù hợp (với loa dùng pin sạc)",
      "Cáp USB hoặc cáp âm thanh 3.5 mm (nếu dùng kết nối có dây)",
      "Điện thoại hoặc máy tính để phát nhạc",
    ],
    steps: [
      {
        heading: "Đặt loa đúng chỗ",
        text: "Đặt loa trên mặt bàn hoặc kệ phẳng, chắc chắn để tránh rung trượt khi phát nhạc.\nChừa khoảng thoáng phía sau và quanh loa để âm thanh thoát đều; tránh đặt sát nguồn nhiệt hoặc dưới nắng trực tiếp.",
        image: "/images/guides/speaker-setup/step-1.svg",
        imageAlt:
          "Loa đặt trên mặt bàn phẳng, cách tường một khoảng thoáng và tránh nguồn nhiệt trực tiếp",
      },
      {
        heading: "Cấp nguồn hoặc sạc pin",
        text: "Với loa để bàn, cắm dây nguồn chắc chắn vào ổ điện. Với loa di động, sạc đầy pin bằng cáp đi kèm trước lần dùng đầu.\nCắm đầu cáp thẳng vào cổng sạc; không kéo căng dây nguồn khi đặt loa.",
        image: "/images/guides/speaker-setup/step-2.svg",
        imageAlt:
          "Loa đang cắm cáp sạc USB-C từ củ sạc trên ổ điện, phía trên là biểu tượng pin đang sạc",
      },
      {
        heading: "Kết nối Bluetooth hoặc cáp",
        text: "Để dùng Bluetooth, bật loa và kích hoạt chế độ ghép đôi (xem sách hướng dẫn đi kèm), rồi chọn tên loa trên điện thoại Android, iPhone hoặc máy tính Windows, macOS.\nNếu dùng dây, cắm cáp USB hoặc cáp 3.5 mm vào đúng cổng trên loa và chọn nguồn phát tương ứng nếu loa có nút chuyển chế độ.",
        image: "/images/guides/speaker-setup/step-3.svg",
        imageAlt:
          "Loa kết nối Bluetooth với điện thoại và minh họa cắm cáp vào cổng USB và 3.5 mm",
      },
      {
        heading: "Phát thử và lưu ý loa kháng nước",
        text: "Phát thử một bản nhạc, chỉnh âm lượng từ nhỏ lên vừa nghe trên cả loa và thiết bị phát để tránh tiếng bị rè.\nVới loa có chuẩn kháng nước, luôn đóng kín nắp cao su che cổng sạc trước khi dùng gần nước, và lau khô hoàn toàn trước khi cắm sạc lại.",
        image: "/images/guides/speaker-setup/step-4.svg",
        imageAlt:
          "Loa đang phát âm thanh với nút tăng giảm âm lượng, bên cạnh là minh họa giọt nước và đóng kín nắp che cổng USB-C",
      },
    ],
    tips: [
      "Âm thanh bị ngắt quãng qua Bluetooth: đặt điện thoại gần loa hơn và tránh vật cản dày ở giữa.",
      "Loa có dây không ra tiếng: kiểm tra đã chọn đúng ngõ vào trên loa và chọn đúng thiết bị âm thanh trên máy tính.",
      "Không mở hết cỡ âm lượng liên tục để loa bền và giữ âm thanh rõ.",
      "Ngay cả với loa kháng nước, tránh ngâm nước mặn hoặc nước xà phòng; nếu dính bẩn hãy xả nhẹ nước sạch rồi lau khô theo sách hướng dẫn đi kèm.",
    ],
  },
  "keyboard-setup": {
    slug: "keyboard-setup",
    title: "Hướng dẫn kết nối và vệ sinh bàn phím",
    description:
      "Cách nối bàn phím qua cáp USB-C, đầu thu 2.4G hoặc Bluetooth, chọn chế độ Windows/macOS, kiểm tra phím và vệ sinh đúng cách.",
    intro:
      "Hướng dẫn chung cho bàn phím có dây, bàn phím không dây 2.4G và Bluetooth. Tổ hợp phím chuyển chế độ khác nhau tùy mẫu, hãy xem sách hướng dẫn đi kèm khi cần.",
    kicker: "Bàn phím",
    needs: [
      "Bàn phím và cáp USB-C hoặc đầu thu USB 2.4G đi kèm",
      "Pin rời hoặc cáp sạc (với bàn phím không dây)",
      "Máy tính Windows, macOS hoặc điện thoại, máy tính bảng",
      "Cọ mềm và khăn khô mềm để vệ sinh định kỳ",
    ],
    steps: [
      {
        heading: "Nối cáp USB-C hoặc cắm đầu thu 2.4G",
        text: "Để dùng có dây, cắm cáp USB-C vào bàn phím và đầu còn lại vào cổng USB của máy tính; chuyển công tắc bàn phím sang chế độ có dây nếu có.\nĐể dùng không dây 2.4G, bật công tắc sang chế độ 2.4G rồi cắm đầu thu USB đi kèm vào máy tính. Máy thường tự nhận ngay sau vài giây.",
        image: "/images/guides/keyboard-setup/step-1.svg",
        imageAlt:
          "Bàn phím kết nối với laptop bằng cáp USB-C hoặc đầu thu USB 2.4G",
      },
      {
        heading: "Ghép đôi Bluetooth",
        text: "Bật công tắc bàn phím sang chế độ Bluetooth và kích hoạt ghép đôi theo sách hướng dẫn đi kèm (nhiều mẫu hỗ trợ lưu nhiều kênh thiết bị).\nTrên máy tính Windows, macOS hoặc điện thoại Android, iPhone, mở cài đặt Bluetooth rồi chọn tên bàn phím để hoàn tất.",
        image: "/images/guides/keyboard-setup/step-2.svg",
        imageAlt:
          "Bàn phím không dây ghép đôi Bluetooth với laptop và điện thoại",
      },
      {
        heading: "Chọn chế độ Windows/macOS và kiểm tra phím",
        text: "Nếu bàn phím có công tắc hoặc phím chuyển giữa Windows và macOS, gạt đúng hệ điều hành bạn đang dùng để các phím chức năng hoạt động khớp (xem sách hướng dẫn đi kèm).\nMở trình soạn thảo văn bản và gõ thử các hàng phím chữ, số, phím cách và phím mũi tên để chắc chắn mọi phím phản hồi đều.",
        image: "/images/guides/keyboard-setup/step-3.svg",
        imageAlt:
          "Công tắc chuyển chế độ trên bàn phím cùng màn hình máy tính đang kiểm tra các phím",
      },
      {
        heading: "Vệ sinh bàn phím",
        text: "Trước khi vệ sinh, tắt nguồn hoặc rút cáp bàn phím. Lật nhẹ hoặc nghiêng bàn phím để bụi vụn rơi ra, rồi dùng cọ mềm quét sạch khe phím.\nLau bề mặt phím bằng khăn mềm khô hoặc hơi ẩm vắt kỹ; tuyệt đối không xịt dung dịch trực tiếp lên bàn phím.",
        image: "/images/guides/keyboard-setup/step-4.svg",
        imageAlt:
          "Cọ mềm quét bụi trên bàn phím cùng khăn mềm và biểu tượng không xịt nước trực tiếp",
      },
    ],
    tips: [
      "Gõ không ra chữ: kiểm tra công tắc nguồn, mức pin và bàn phím đang ở đúng chế độ có dây, 2.4G hay Bluetooth.",
      "Phím chức năng hoặc phím lệnh bị đảo: kiểm tra lại chế độ Windows/macOS trên bàn phím.",
      "Đầu thu USB 2.4G thường cất trong khe nhỏ dưới đáy bàn phím khi mới mở hộp.",
      "Chỉ tháo nắp phím để vệ sinh sâu khi bàn phím hỗ trợ tháo nắp và làm theo sách hướng dẫn đi kèm.",
    ],
  },
  "mouse-setup": {
    slug: "mouse-setup",
    title: "Hướng dẫn kết nối và sử dụng chuột",
    description:
      "Cách kết nối chuột qua đầu thu 2.4G, cáp hoặc Bluetooth, đặt tay và lót chuột đúng, chỉnh DPI và vệ sinh cảm biến, thay hoặc sạc pin.",
    intro:
      "Hướng dẫn chung cho chuột có dây, chuột không dây 2.4G và Bluetooth. Vị trí nút chuyển chế độ hoặc nút DPI khác nhau theo từng mẫu, hãy xem sách hướng dẫn đi kèm khi cần.",
    kicker: "Chuột máy tính",
    needs: [
      "Chuột và đầu thu USB 2.4G hoặc cáp đi kèm",
      "Pin AA/AAA hoặc cáp sạc (với chuột không dây)",
      "Tấm lót chuột mặt phẳng, không bóng",
      "Tăm bông khô mềm để vệ sinh mắt cảm biến",
    ],
    steps: [
      {
        heading: "Kết nối đầu thu 2.4G, cáp hoặc Bluetooth",
        text: "Lắp pin hoặc sạc chuột, rồi bật công tắc nguồn ở mặt dưới. Với chuột có dây, chỉ cần cắm cáp USB vào máy tính.\nVới 2.4G, cắm đầu thu USB vào máy. Với Bluetooth, đưa chuột vào chế độ ghép đôi theo sách hướng dẫn đi kèm rồi chọn tên chuột trên Windows, macOS, Android hoặc iPhone.",
        image: "/images/guides/mouse-setup/step-1.svg",
        imageAlt:
          "Chuột kết nối với laptop qua Bluetooth, đầu thu USB 2.4G hoặc cáp USB-C",
      },
      {
        heading: "Đặt tay và bề mặt di chuột đúng",
        text: "Đặt lòng bàn tay ôm nhẹ thân chuột, giữ cổ tay thẳng và thả lỏng thay vì gập cao hoặc tì mạnh cạnh bàn.\nDùng chuột trên tấm lót chuột hoặc mặt bàn phẳng, mịn và mờ. Tránh di trực tiếp trên mặt kính trong suốt hoặc bề mặt phản chiếu mạnh.",
        image: "/images/guides/mouse-setup/step-2.svg",
        imageAlt:
          "Bàn tay đặt thẳng cổ tay lên chuột trên tấm lót chuột, bên cạnh là biểu tượng tránh dùng trên mặt kính bóng",
      },
      {
        heading: "Chỉnh DPI và tốc độ con trỏ",
        text: "Nếu chuột có nút chỉnh DPI (thường nằm sau con lăn hoặc dưới đáy), bấm để chuyển từng mức độ nhạy cho đến khi con trỏ di chuyển vừa tay; xem sách hướng dẫn đi kèm để biết các mức của chuột.\nBạn cũng có thể tinh chỉnh thêm tốc độ con trỏ trong phần cài đặt chuột của Windows hoặc macOS.",
        image: "/images/guides/mouse-setup/step-3.svg",
        imageAlt:
          "Chuột đánh dấu nút DPI với các mức độ nhạy và màn hình có thanh chỉnh tốc độ con trỏ",
      },
      {
        heading: "Vệ sinh cảm biến và thay hoặc sạc pin",
        text: "Khi con trỏ bị khựng hoặc nhảy bất thường, tắt chuột rồi dùng tăm bông khô lau nhẹ bụi quanh mắt cảm biến và chân đế trượt ở mặt dưới.\nThay pin mới đúng chiều cực (+) (-) với chuột dùng pin rời, hoặc cắm cáp sạc với chuột pin sạc khi đèn báo pin yếu.",
        image: "/images/guides/mouse-setup/step-4.svg",
        imageAlt:
          "Tăm bông lau mắt cảm biến và lắp pin ở mặt dưới chuột, bên cạnh là chuột sạc pin bằng cáp USB-C",
      },
    ],
    tips: [
      "Con trỏ giật hoặc chậm phản hồi: cắm đầu thu 2.4G vào cổng USB gần chuột hơn và kiểm tra pin.",
      "Không nhìn trực tiếp vào mắt cảm biến quang học khi chuột đang bật.",
      "Tắt công tắc nguồn dưới đáy chuột khi bỏ vào balo để tiết kiệm pin và tránh bấm nhầm.",
      "Nếu chuột có phần mềm tùy chỉnh nút hoặc DPI, kiểm tra mục Driver và tài liệu trên trang sản phẩm hoặc sách hướng dẫn đi kèm.",
    ],
  },
  "safe-charging": {
    slug: "safe-charging",
    title: "Hướng dẫn sạc và dùng pin dự phòng an toàn",
    description:
      "Cách chọn củ sạc và cáp đúng công suất, sạc điện thoại và laptop, dùng pin dự phòng đúng cách và các nguyên tắc an toàn, đi máy bay.",
    intro:
      "Hướng dẫn sử dụng củ sạc, cáp sạc và pin dự phòng an toàn cho điện thoại, laptop và phụ kiện. Luôn đối chiếu thông số nguồn ghi trên thiết bị hoặc sách hướng dẫn đi kèm.",
    kicker: "Sạc và pin dự phòng",
    needs: [
      "Củ sạc đạt chuẩn, nguyên vẹn, có thông số công suất rõ ràng",
      "Cáp sạc tương thích và còn lành lặn, không nứt vỏ",
      "Pin dự phòng (nếu cần sạc di động)",
      "Ổ cắm điện chắc chắn, khô ráo và thoáng mát",
    ],
    steps: [
      {
        heading: "Chọn củ sạc và cáp đúng công suất",
        text: "Kiểm tra mức công suất và chuẩn sạc mà điện thoại hoặc laptop hỗ trợ (xem sách hướng dẫn đi kèm thiết bị) để chọn củ sạc tương ứng.\nDùng cáp có mức chịu tải phù hợp với củ sạc, đầu cắm chắc chắn và vỏ dây nguyên vẹn. Ngừng dùng ngay cáp bị sờn, gãy cổ hoặc lỏng đầu cắm.",
        image: "/images/guides/safe-charging/step-1.svg",
        imageAlt:
          "Củ sạc USB-C, cuộn cáp sạc nguyên vẹn được đánh dấu đạt chuẩn và dây cáp bị đứt sờn bị gạch chéo",
      },
      {
        heading: "Cắm sạc điện thoại và laptop",
        text: "Cắm củ sạc chắc chắn vào ổ điện trước, rồi cắm thẳng đầu cáp vào cổng sạc của điện thoại Android, iPhone hoặc laptop.\nNếu củ sạc có nhiều cổng, kiểm tra nhãn công suất của từng cổng để cắm laptop vào cổng công suất cao hơn. Khi rút sạc, cầm vào phần thân đầu cắm.",
        image: "/images/guides/safe-charging/step-2.svg",
        imageAlt:
          "Củ sạc hai cổng USB-C cắm trên ổ điện đang sạc đồng thời cho điện thoại và laptop",
      },
      {
        heading: "Sạc và dùng pin dự phòng",
        text: "Sạc pin dự phòng qua cổng vào (thường là USB-C) bằng củ sạc phù hợp; theo dõi đèn hoặc màn hình báo mức pin để biết khi đầy.\nKhi sạc cho điện thoại hoặc phụ kiện, chọn đúng cổng ra phù hợp và hạn chế vừa sạc vào vừa xả ra liên tục nếu pin không ghi rõ hỗ trợ tính năng này trong sách hướng dẫn đi kèm.",
        image: "/images/guides/safe-charging/step-3.svg",
        imageAlt:
          "Củ sạc nạp điện vào pin dự phòng và pin dự phòng đang sạc điện cho điện thoại qua cáp USB-C",
      },
      {
        heading: "Nguyên tắc an toàn và mang đi máy bay",
        text: "Đặt thiết bị và củ sạc nơi thoáng mát, tránh nắng gắt, nguồn nhiệt, nước ẩm hoặc che phủ bằng chăn gối khi đang sạc.\nNgừng dùng ngay nếu pin bị phồng, biến dạng, rò rỉ hoặc nóng bất thường. Khi đi máy bay, luôn mang pin dự phòng trong hành lý xách tay, không ký gửi, và tuân theo quy định dung lượng của hãng hàng không.",
        image: "/images/guides/safe-charging/step-4.svg",
        imageAlt:
          "Bốn biểu tượng an toàn: tránh nhiệt độ cao, tránh nước ẩm, không dùng pin phồng và mang pin dự phòng theo hành lý xách tay khi đi máy bay",
      },
    ],
    tips: [
      "Máy sạc chậm hơn bình thường: kiểm tra lại công suất củ sạc, thử cáp khác và vệ sinh bụi nhẹ trong cổng sạc.",
      "Củ sạc ấm nhẹ khi sạc nhanh là bình thường, nhưng nếu nóng rát tay hoặc có mùi khét hãy rút điện ngay.",
      "Không dùng pin dự phòng hoặc củ sạc vừa bị rơi mạnh, nứt vỏ.",
      "Nếu ít dùng pin dự phòng trong thời gian dài, giữ mức pin khoảng một nửa và sạc bổ sung định kỳ vài tháng một lần.",
    ],
  },
  ultraviewer: {
    slug: "ultraviewer",
    video: {
      youTubeId: "FgSgdTMWg4E",
      title: "Cách cài và sử dụng UltraViewer điều khiển máy tính từ xa",
      channel: "Kiến thức Tin học",
    },
    title: "Cài UltraViewer để được hỗ trợ từ xa",
    description:
      "Tải và cài UltraViewer từ trang chính thức, gửi ID và mật khẩu cho nhân viên ACHOEN để được hỗ trợ cài đặt từ xa.",
    intro:
      "Khi cần cài driver máy in, máy quét hoặc thiết lập tai nghe, bàn phím, chuột trên máy tính, nhân viên ACHOEN có thể hỗ trợ bạn từ xa qua UltraViewer, phần mềm điều khiển máy tính từ xa có bản miễn phí. UltraViewer chạy trên Windows.",
    kicker: "Hỗ trợ từ xa",
    needs: [
      "Máy tính Windows có kết nối Internet",
      "Số điện thoại hoặc Zalo của cửa hàng (trên trang Liên hệ)",
    ],
    steps: [
      {
        heading: "Tải từ trang chính thức",
        text: "Vào ultraviewer.net (trang tiếng Việt: ultraviewer.net/vi/download.html) và bấm tải bản cài đặt. Chỉ tải từ trang chính thức của UltraViewer.",
        image: "/images/guides/ultraviewer/step-1.svg",
        imageAlt: "Cửa sổ trình duyệt với nút tải xuống lớn",
      },
      {
        heading: "Cài đặt",
        text: "Mở file vừa tải (tên bắt đầu bằng UltraViewer_setup). Nếu Windows hỏi cho phép thay đổi, bấm Có (Yes), rồi làm theo các bước trên màn hình đến khi cài xong.",
        image: "/images/guides/ultraviewer/step-2.svg",
        imageAlt: "Cửa sổ cài đặt phần mềm với thanh tiến trình",
      },
      {
        heading: "Xem ID và mật khẩu",
        text: "Mở UltraViewer. Màn hình chính hiện ID và mật khẩu của máy bạn; mật khẩu đổi mỗi lần mở lại phần mềm.",
        image: "/images/guides/ultraviewer/step-3.svg",
        imageAlt: "Cửa sổ phần mềm hiện ID và mật khẩu",
      },
      {
        heading: "Gửi cho nhân viên ACHOEN",
        text: "Gửi ID và mật khẩu cho nhân viên ACHOEN qua Zalo hoặc điện thoại của cửa hàng ghi trên trang Liên hệ. Ai có hai thông tin này đều điều khiển được máy bạn, nên đừng gửi cho người lạ.",
        image: "/images/guides/ultraviewer/step-4.svg",
        imageAlt: "Điện thoại gửi tin nhắn chứa ID và mật khẩu",
      },
      {
        heading: "Trong khi được hỗ trợ",
        text: "Nhân viên điều khiển máy để cài driver hoặc thiết lập thiết bị. Bạn thấy mọi thao tác trên màn hình và có thể dùng chuột lấy lại quyền điều khiển bất cứ lúc nào. Bấm F1 để mở khung chat.",
        image: "/images/guides/ultraviewer/step-5.svg",
        imageAlt: "Màn hình máy tính có con trỏ của người hỗ trợ và khung chat",
      },
      {
        heading: "Kết thúc",
        text: "Khi xong việc, đóng UltraViewer để ngắt kết nối. Lần mở sau sẽ có mật khẩu mới.",
        image: "/images/guides/ultraviewer/step-6.svg",
        imageAlt: "Nút đóng cửa sổ phần mềm và dấu tick hoàn tất",
      },
    ],
    tips: [
      "Không thấy ID: kiểm tra kết nối Internet rồi mở lại UltraViewer.",
      "Gỡ UltraViewer khi không cần: Control Panel → Programs and Features.",
    ],
    notes: [
      "Chỉ cho người bạn tin tưởng điều khiển máy tính của bạn.",
      "Nếu nghi bị lừa đảo qua UltraViewer, báo cho UltraViewer tại ultraviewer.net/report-scam.aspx.",
    ],
  },
};
