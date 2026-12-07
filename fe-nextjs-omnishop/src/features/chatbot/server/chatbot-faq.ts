export interface ChatbotFilters {
  brand: string | null;
  price_min: number | null;
  price_max: number | null;
  feature: string | null;
}

export interface ChatbotResponseData {
  intent: string;
  faq_type: string | null;
  reply: string;
  filters: ChatbotFilters;
  suggested_buttons: string[];
  products?: string[];
}

const EMPTY_FILTERS: ChatbotFilters = {
  brand: null,
  price_min: null,
  price_max: null,
  feature: null,
};

export function checkFAQ(
  message: string,
  storeName = 'OmniShop',
  freeShippingThreshold = 500000,
): ChatbotResponseData | null {
  const msg = message.toLowerCase();
  if (/bảo hành|đổi trả|1 đổi 1|bao hành|lỗi|hỏng|sửa chữa|bảo trì/i.test(msg)) {
    return {
      intent: 'FAQ',
      faq_type: 'warranty',
      reply:
        `📜 **Chính sách bảo hành & đổi trả tại ${storeName}:**\n\n` +
        '• Cam kết sản phẩm chính hãng, hỗ trợ đổi trả theo chính sách cửa hàng.\n' +
        '• Hỗ trợ kiểm tra và xử lý nhanh chóng khi có lỗi từ nhà sản xuất.\n\n' +
        '👉 Bạn cần hỗ trợ thêm thông tin gì không ạ?',
      filters: EMPTY_FILTERS,
      suggested_buttons: ['Xem sản phẩm', 'Địa chỉ cửa hàng', 'Vận chuyển', 'Gặp nhân viên'],
    };
  }
  if (/địa chỉ|cửa hàng|chi nhánh|ở đâu|đến.*mua|đường.*tới|map|bản đồ/i.test(msg)) {
    return {
      intent: 'FAQ',
      faq_type: 'address',
      reply:
        `📍 **Thông tin cửa hàng ${storeName}:**\n\n` +
        '• Bạn có thể đặt hàng trực tuyến 24/7 hoặc xem danh sách chi nhánh tại trang Liên hệ.\n\n' +
        '👉 Bạn muốn kết nối với nhân viên tư vấn không ạ?',
      filters: EMPTY_FILTERS,
      suggested_buttons: ['Xem sản phẩm', 'Bảo hành', 'Vận chuyển', 'Gặp nhân viên'],
    };
  }
  if (/vận chuyển|ship|giao hàng|cod|vận chuyễn|phí ship|bao lâu.*nhận|khi nào.*đến/i.test(msg)) {
    const thresholdText = new Intl.NumberFormat('vi-VN').format(freeShippingThreshold);
    return {
      intent: 'FAQ',
      faq_type: 'shipping',
      reply:
        `🚚 **Chính sách vận chuyển tại ${storeName}:**\n\n` +
        '• **Giao hàng COD** toàn quốc (Nhận hàng - Kiểm tra - Thanh toán).\n' +
        `• **Miễn phí vận chuyển** cho đơn hàng từ **${thresholdText}đ**.\n` +
        '• Thời gian giao hàng dự kiến 1–4 ngày làm việc tùy khu vực.\n\n' +
        '👉 Bạn muốn đặt hàng ngay không ạ?',
      filters: EMPTY_FILTERS,
      suggested_buttons: ['Xem sản phẩm', 'Địa chỉ cửa hàng', 'Bảo hành', 'Gặp nhân viên'],
    };
  }
  return null;
}
