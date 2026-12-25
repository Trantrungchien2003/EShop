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
      "Khi cần cài driver hoặc thiết lập máy in, nhân viên ACHOEN có thể hỗ trợ bạn từ xa qua UltraViewer, phần mềm điều khiển máy tính từ xa có bản miễn phí. UltraViewer chạy trên Windows.",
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
