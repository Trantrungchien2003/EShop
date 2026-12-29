import type { SiteContentBundle } from "./types";

const LAST_UPDATED_VI = "Cập nhật lần cuối: 29/12/2026";

export const CONTENT_VI: SiteContentBundle = {
  contactLabels: {
    address: "Địa chỉ",
    phone: "Điện thoại",
    zalo: "Zalo",
    whatsApp: "WhatsApp",
    email: "Email",
    taxCode: "Mã số thuế",
    chatZalo: "Nhắn Zalo",
    chatWhatsApp: "Nhắn WhatsApp",
  },
  policies: {
    warranty: {
      slug: "warranty",
      title: "Chính sách bảo hành",
      description:
        "Thông tin về thời hạn bảo hành theo từng sản phẩm tại ACHOEN: thiết bị bán hàng và phụ kiện công nghệ.",
      breadcrumb: "Chính sách bảo hành",
      intro:
        "Máy POS, máy in, máy quét mã vạch, ngăn kéo đựng tiền, tai nghe, loa, bàn phím, chuột và phụ kiện sạc tại cửa hàng đều có thông tin bảo hành riêng theo từng sản phẩm.",
      sections: [
        {
          heading: "Thời hạn bảo hành",
          paragraphs: [
            "Thời hạn bảo hành khác nhau tùy từng sản phẩm và được ghi rõ trên trang chi tiết của sản phẩm đó.",
            "Thời hạn bảo hành bắt đầu tính từ ngày giao hàng.",
          ],
        },
        {
          heading: "Tiếp nhận yêu cầu bảo hành",
          paragraphs: [
            "Khi sản phẩm phát sinh sự cố trong thời hạn bảo hành, quý khách vui lòng liên hệ với cửa hàng và cung cấp mã đơn hàng, số điện thoại đặt hàng cùng mô tả tình trạng sản phẩm.",
            "Nhân viên cửa hàng sẽ kiểm tra thông tin đơn hàng và hướng dẫn cụ thể các bước gửi kiểm tra, bảo hành.",
          ],
        },
        {
          heading: "Tra cứu thông tin đơn hàng",
          paragraphs: [
            "Quý khách có thể kiểm tra lại mã sản phẩm và trạng thái đơn hàng bất cứ lúc nào bằng mã đơn hàng và số điện thoại tại trang Tra cứu đơn hàng.",
          ],
        },
      ],
      relatedLinks: [
        { subPath: "/order-tracking", label: "Tra cứu đơn hàng" },
        { subPath: "/contact", label: "Liên hệ cửa hàng" },
      ],
      contactHeading: "Liên hệ hỗ trợ bảo hành",
      contactIntro:
        "Nếu cần hỗ trợ kiểm tra bảo hành, quý khách vui lòng liên hệ cửa hàng qua các kênh dưới đây.",
      contactPageLinkLabel: "Mở trang liên hệ",
      lastUpdated: LAST_UPDATED_VI,
    },
    returns: {
      slug: "returns",
      title: "Chính sách đổi trả",
      description:
        "Quy trình tiếp nhận và xác nhận điều kiện đổi trả sản phẩm khi khách hàng liên hệ với ACHOEN.",
      breadcrumb: "Chính sách đổi trả",
      intro:
        "Nếu sản phẩm nhận được gặp vấn đề hoặc quý khách có nhu cầu đổi trả, cửa hàng sẽ tiếp nhận và xem xét từng trường hợp cụ thể.",
      sections: [
        {
          heading: "Xem xét từng yêu cầu",
          paragraphs: [
            "Cửa hàng kiểm tra từng yêu cầu đổi trả dựa trên tình trạng thực tế của sản phẩm và thông tin đơn hàng.",
            "Điều kiện áp dụng cũng như phương án xử lý cụ thể sẽ được nhân viên xác nhận trực tiếp khi quý khách liên hệ với cửa hàng.",
          ],
        },
        {
          heading: "Cách gửi yêu cầu đổi trả",
          paragraphs: [
            "Để cửa hàng hỗ trợ nhanh, quý khách vui lòng chuẩn bị các thông tin sau khi liên hệ:",
          ],
          items: [
            "Mã đơn hàng và số điện thoại đã dùng khi đặt hàng.",
            "Tên hoặc mã sản phẩm (SKU) cần đổi trả.",
            "Mô tả ngắn gọn tình trạng sản phẩm hoặc lý do yêu cầu.",
          ],
        },
      ],
      relatedLinks: [
        { subPath: "/contact", label: "Gửi yêu cầu qua trang Liên hệ" },
        { subPath: "/order-tracking", label: "Tra cứu đơn hàng" },
      ],
      contactHeading: "Thông tin liên hệ cửa hàng",
      contactIntro:
        "Quý khách có thể liên hệ trực tiếp với cửa hàng qua các kênh dưới đây hoặc gửi yêu cầu tại trang Liên hệ.",
      contactPageLinkLabel: "Mở trang liên hệ",
      lastUpdated: LAST_UPDATED_VI,
    },
    "shipping-payment": {
      slug: "shipping-payment",
      title: "Chính sách vận chuyển và thanh toán",
      description:
        "Quy định đặt hàng trực tuyến tại Việt Nam, phí vận chuyển, thanh toán COD/VietQR, báo giá quốc tế và tra cứu đơn hàng.",
      breadcrumb: "Vận chuyển & thanh toán",
      intro:
        "Trang này giải thích cách đặt hàng trực tuyến, thanh toán, báo giá cho sản phẩm đặc thù hoặc đơn giao quốc tế, và cách theo dõi đơn hàng.",
      sections: [
        {
          heading: "Đặt hàng trực tuyến tại Việt Nam",
          paragraphs: [
            "Đặt hàng trực tuyến trên website áp dụng cho khách hàng có tài khoản đã xác nhận email, với các sản phẩm có giá niêm yết và địa chỉ giao hàng tại Việt Nam.",
            "Sau khi quý khách đặt hàng, cửa hàng sẽ liên hệ để xác nhận đơn hàng trước khi gửi hàng.",
          ],
        },
        {
          heading: "Phí vận chuyển",
          paragraphs: [
            "Phí vận chuyển chưa bao gồm trong tạm tính trên giỏ hàng và sẽ được nhân viên thông báo khi cửa hàng liên hệ xác nhận đơn hàng.",
          ],
        },
        {
          heading: "Phương thức thanh toán",
          paragraphs: [
            "Khách hàng đặt hàng giao tại Việt Nam có thể chọn phương thức thanh toán phù hợp khi đặt hàng:",
          ],
          items: [
            "Thanh toán khi nhận hàng (COD): thanh toán trực tiếp cho đơn vị giao hàng khi nhận kiện hàng.",
            "Chuyển khoản ngân hàng qua mã QR (VietQR): quét mã QR hiển thị sau khi đặt hàng và giữ nguyên nội dung chuyển khoản; cửa hàng xác nhận thanh toán sau khi nhận được tiền.",
          ],
        },
        {
          heading: "Sản phẩm báo giá theo ngày và khách hàng ở nước ngoài",
          paragraphs: [
            "Một số sản phẩm có giá thay đổi theo ngày nên không đặt trực tiếp qua giỏ hàng. Quý khách gửi yêu cầu báo giá để nhân viên xác nhận mức giá tại thời điểm đặt mua.",
            "Khách hàng có nhu cầu giao hàng ngoài Việt Nam vui lòng gửi yêu cầu báo giá để cửa hàng trao đổi phương án vận chuyển và chi phí phù hợp.",
          ],
        },
        {
          heading: "Tra cứu đơn hàng",
          paragraphs: [
            "Quý khách có thể theo dõi trạng thái xử lý, giao hàng và thông tin thanh toán bất cứ lúc nào bằng mã đơn hàng và số điện thoại tại trang Tra cứu đơn hàng.",
          ],
        },
      ],
      relatedLinks: [
        { subPath: "/order-tracking", label: "Tra cứu đơn hàng" },
        { subPath: "/quote-request", label: "Yêu cầu báo giá" },
      ],
      contactHeading: "Cần giải đáp về giao hàng hoặc thanh toán?",
      contactIntro:
        "Nếu cần hỗ trợ thêm về đơn hàng, phí vận chuyển hoặc phương thức thanh toán, quý khách vui lòng liên hệ cửa hàng.",
      contactPageLinkLabel: "Mở trang liên hệ",
      lastUpdated: LAST_UPDATED_VI,
    },
    privacy: {
      slug: "privacy",
      title: "Chính sách bảo mật thông tin",
      description:
        "Thông tin về việc thu thập, sử dụng, lưu trữ, bảo vệ dữ liệu cá nhân và quyền của khách hàng theo quy định bảo vệ dữ liệu cá nhân tại Việt Nam.",
      breadcrumb: "Chính sách bảo mật",
      intro:
        "Chính sách này giải thích cách cửa hàng thu thập, sử dụng, lưu trữ và bảo vệ dữ liệu cá nhân của khách hàng khi tạo tài khoản, đặt hàng, gửi yêu cầu tư vấn, báo giá hoặc trò chuyện với Trợ lý AI trên website.",
      sections: [
        {
          heading: "Dữ liệu cá nhân được thu thập",
          paragraphs: [
            "Khi quý khách tạo tài khoản, đặt hàng trực tuyến, gửi yêu cầu báo giá hoặc gửi yêu cầu tư vấn, cửa hàng thu thập các thông tin do quý khách chủ động cung cấp trên biểu mẫu:",
          ],
          items: [
            "Họ tên, số điện thoại và địa chỉ email.",
            "Địa chỉ giao hàng (tỉnh/thành phố, địa chỉ chi tiết) hoặc quốc gia nhận hàng.",
            "Ghi chú đơn hàng, nội dung yêu cầu tư vấn hoặc báo giá.",
            "Danh sách sản phẩm và số lượng trong đơn hàng hoặc yêu cầu báo giá.",
            "Mật khẩu đăng nhập, nếu quý khách tạo tài khoản. Mật khẩu chỉ được lưu ở dạng mã hóa một chiều, nhân viên cửa hàng cũng không xem được.",
          ],
        },
        {
          heading: "Mục đích thu thập và sử dụng dữ liệu",
          paragraphs: [
            "Cửa hàng chỉ sử dụng dữ liệu cá nhân cho các mục đích trực tiếp liên quan đến giao dịch và yêu cầu của quý khách:",
          ],
          items: [
            "Xử lý, xác nhận và giao đơn hàng.",
            "Lập báo giá, tư vấn lựa chọn sản phẩm và liên hệ phản hồi yêu cầu của quý khách.",
            "Hỗ trợ bảo hành, giải quyết thắc mắc sau bán hàng và thực hiện nghĩa vụ kế toán theo quy định.",
            "Quản lý tài khoản: cho quý khách xem lại các đơn đã đặt khi đăng nhập và điền sẵn thông tin khi đặt hàng.",
          ],
        },
        {
          heading: "Sự đồng ý của khách hàng",
          paragraphs: [
            "Trước khi tạo tài khoản, gửi đơn hàng, yêu cầu báo giá hoặc yêu cầu tư vấn, hệ thống yêu cầu quý khách đánh dấu vào ô xác nhận đồng ý để cửa hàng lưu trữ và sử dụng thông tin cho mục đích quản lý tài khoản, xử lý đơn hàng hoặc liên hệ tư vấn.",
          ],
        },
        {
          heading: "Đối tượng được tiếp cận thông tin",
          paragraphs: [
            "Dữ liệu cá nhân của quý khách chỉ được tiếp cận bởi nhân viên cửa hàng có trách nhiệm xử lý đơn hàng, báo giá và hỗ trợ khách hàng.",
            "Khi giao hàng, đơn vị vận chuyển chỉ nhận những thông tin cần thiết để thực hiện việc giao nhận (như tên người nhận, số điện thoại và địa chỉ giao hàng).",
            "Nội dung trò chuyện với Trợ lý AI được gửi tới Google để tạo câu trả lời, như nêu ở mục Trợ lý AI trên website bên dưới.",
          ],
        },
        {
          heading: "Trợ lý AI trên website",
          paragraphs: [
            "Trợ lý AI trả lời câu hỏi về sản phẩm, giá và chính sách dựa trên dữ liệu của cửa hàng. Để tạo câu trả lời, nội dung quý khách nhập vào khung chat được gửi tới dịch vụ Gemini của Google.",
            "Cửa hàng đang dùng gói miễn phí của dịch vụ này. Theo điều khoản của Google, Google được dùng nội dung trò chuyện để cải thiện các sản phẩm của Google, và người đánh giá của Google có thể đọc nội dung đó. Vì vậy, quý khách vui lòng không nhập họ tên, số điện thoại, địa chỉ, mật khẩu, số thẻ hay thông tin cá nhân khác vào khung chat. Khi cần nhân viên liên hệ, quý khách bấm nút gửi yêu cầu và điền thông tin vào biểu mẫu.",
            "Cửa hàng lưu các cuộc trò chuyện để nhân viên xem lại và cải thiện cách tư vấn. Cuộc trò chuyện không có tin nhắn mới trong 90 ngày sẽ được xóa.",
            "Câu trả lời của trợ lý có thể chưa chính xác. Giá, tình trạng hàng và khuyến mãi được tính lại khi quý khách đặt hàng; báo giá, chiết khấu và đơn số lượng lớn do nhân viên xác nhận.",
          ],
        },
        {
          heading: "Thời gian lưu trữ dữ liệu",
          paragraphs: [
            "Thông tin đơn hàng và yêu cầu của khách hàng được lưu trữ trong thời gian cần thiết để hoàn tất đơn hàng, phục vụ nghĩa vụ bảo hành và đáp ứng yêu cầu lưu trữ chứng từ kế toán theo quy định pháp luật.",
            "Thông tin tài khoản được lưu cho đến khi quý khách xóa tài khoản.",
            "Cuộc trò chuyện với Trợ lý AI được xóa khi không có tin nhắn mới trong 90 ngày.",
          ],
        },
        {
          heading: "Cookie và lưu trữ trên trình duyệt",
          paragraphs: [
            "Website sử dụng cookie và bộ nhớ trình duyệt cho các chức năng thiết yếu sau:",
          ],
          items: [
            "Ghi nhớ lựa chọn ngôn ngữ hiển thị và khu vực giao hàng (Việt Nam hoặc Quốc tế).",
            "Lưu giỏ hàng ngay trên trình duyệt của khách hàng.",
            "Duy trì phiên đăng nhập an toàn cho khách hàng có tài khoản và cho nhân viên quản trị hệ thống.",
            "Giữ cuộc trò chuyện với Trợ lý AI trong thẻ trình duyệt đang mở cho đến khi quý khách đóng thẻ.",
          ],
        },
        {
          heading: "Quyền của khách hàng đối với dữ liệu cá nhân",
          paragraphs: [
            "Theo quy định về bảo vệ dữ liệu cá nhân tại Việt Nam, quý khách có quyền yêu cầu xem, chỉnh sửa, xóa dữ liệu cá nhân của mình hoặc rút lại sự đồng ý đã cấp.",
            "Khách hàng có tài khoản có thể tự sửa họ tên, số điện thoại và tự xóa tài khoản trong trang Tài khoản của tôi. Khi xóa tài khoản, cửa hàng xóa họ tên, email, số điện thoại và mật khẩu của tài khoản; các đơn hàng đã đặt vẫn được giữ, cùng thông tin giao hàng đã nhập lúc đặt, cho mục đích bảo hành và lưu trữ chứng từ nêu trên.",
            "Để thực hiện các quyền khác, quý khách vui lòng liên hệ trực tiếp với cửa hàng theo thông tin liên hệ bên dưới.",
          ],
        },
      ],
      relatedLinks: [{ subPath: "/contact", label: "Liên hệ cửa hàng" }],
      contactHeading: "Liên hệ về dữ liệu cá nhân",
      contactIntro:
        "Mọi yêu cầu xem, chỉnh sửa, xóa thông tin hoặc rút lại sự đồng ý, quý khách vui lòng liên hệ cửa hàng qua các kênh dưới đây.",
      contactPageLinkLabel: "Mở trang liên hệ",
      lastUpdated: LAST_UPDATED_VI,
    },
  },
  about: {
    title: "Giới thiệu",
    description:
      "Tìm hiểu về ACHOEN — cửa hàng bán máy POS, máy in nhiệt, máy quét mã vạch, ngăn kéo đựng tiền và phụ kiện công nghệ.",
    breadcrumb: "Giới thiệu",
    intro:
      "ACHOEN bán thiết bị cho quầy thu ngân, nhà hàng, kho hàng và phụ kiện công nghệ cho góc làm việc, giờ giải trí.",
    sections: [
      {
        heading: "Sản phẩm cửa hàng cung cấp",
        paragraphs: [
          "Cửa hàng có hai nhóm hàng: thiết bị phục vụ bán hàng, quản lý kho và phụ kiện dùng hằng ngày với máy tính, điện thoại:",
        ],
        items: [
          "Máy POS cảm ứng, máy POS để bàn và máy POS cầm tay.",
          "Máy quét mã vạch có dây, không dây và để bàn.",
          "Máy in nhiệt in hóa đơn, máy in tem nhãn và ngăn kéo đựng tiền.",
          "Tai nghe chụp tai, tai nghe không dây, tai nghe chơi game và thể thao.",
          "Loa di động, loa để bàn và loa thanh cho máy tính.",
          "Bàn phím cơ, bàn phím không dây và chuột máy tính.",
          "Củ sạc nhanh, pin dự phòng và cáp sạc.",
        ],
      },
      {
        heading: "Cách đặt mua và nhận tư vấn",
        paragraphs: [
          "Với các sản phẩm có giá niêm yết giao tại Việt Nam, quý khách có thể thêm vào giỏ hàng và đặt mua trực tiếp trên website, chọn thanh toán khi nhận hàng hoặc chuyển khoản qua mã QR. Phí vận chuyển sẽ được nhân viên thông báo khi xác nhận đơn hàng.",
          "Với sản phẩm báo giá theo ngày hoặc đơn hàng giao ngoài Việt Nam, quý khách có thể gửi yêu cầu báo giá hoặc liên hệ trực tiếp để nhân viên kiểm tra hàng và báo giá phù hợp.",
        ],
      },
    ],
    categoriesHeading: "Danh mục sản phẩm",
    categoriesDescription:
      "Xem các sản phẩm đang có trên cửa hàng theo từng danh mục.",
    categoriesNavLabel: "Xem theo danh mục",
    contactHeading: "Cần tư vấn chọn sản phẩm?",
    contactDescription:
      "Cho chúng tôi biết mô hình cửa hàng hoặc thiết bị bạn đang dùng và sản phẩm cần tìm để nhân viên hỗ trợ tư vấn.",
    contactLinkLabel: "Liên hệ tư vấn",
    quoteLinkLabel: "Yêu cầu báo giá",
  },
  contact: {
    title: "Liên hệ",
    description:
      "Thông tin liên hệ cửa hàng ACHOEN và biểu mẫu gửi yêu cầu tư vấn chọn sản phẩm.",
    breadcrumb: "Liên hệ",
    intro:
      "Liên hệ trực tiếp với cửa hàng qua các kênh bên dưới hoặc để lại thông tin để nhân viên tư vấn sản phẩm phù hợp với nhu cầu của bạn.",
    detailsHeading: "Thông tin cửa hàng",
    emptyStoreNotice:
      "Quý khách có thể gửi yêu cầu qua biểu mẫu bên cạnh để nhân viên cửa hàng liên hệ lại.",
    formHeading: "Gửi yêu cầu tư vấn",
    formDescription:
      "Để lại thông tin liên hệ và sản phẩm bạn cần, nhân viên cửa hàng sẽ xem và phản hồi lại cho bạn.",
    quoteLinkLabel: "Cần báo giá cụ thể? Mở trang yêu cầu báo giá",
  },
};
