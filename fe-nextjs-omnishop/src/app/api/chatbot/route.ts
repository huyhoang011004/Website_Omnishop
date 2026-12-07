import { checkFAQ } from '@/features/chatbot/server/chatbot-faq';
import { getSettingsFromDB } from '@/features/chatbot/server/chatbot-cache';
import { processMessage } from '@/features/chatbot/server/chatbot-parser';

export async function POST(request: Request) {
  try {
    const { message } = await request.json();
    if (!message || typeof message !== 'string') {
      return Response.json({ success: false, error: 'Tin nhắn không hợp lệ' }, { status: 400 });
    }

    const settings = await getSettingsFromDB();
    const faqCheck = checkFAQ(
      message,
      settings.storeName,
      settings.freeShippingThreshold,
    );
    if (faqCheck) {
      return Response.json({ success: true, data: faqCheck });
    }

    const result = await processMessage(message);
    return Response.json({ success: true, data: result });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Lỗi xử lý tin nhắn';
    console.error('Chatbot API error:', message);
    return Response.json(
      {
        success: false,
        error: message,
        data: {
          intent: 'UNKNOWN',
          reply: 'Dạ, hiện tại hệ thống đang bận. Bạn vui lòng thử lại sau ạ! 🙏',
          filters: { brand: null, price_min: null, price_max: null, feature: null },
          faq_type: null,
          suggested_buttons: ['Thử lại', 'Gặp nhân viên'],
          products: [],
        },
      },
      { status: 200 },
    );
  }
}
