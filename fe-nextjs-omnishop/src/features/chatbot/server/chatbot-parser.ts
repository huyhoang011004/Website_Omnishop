import {
  getBlogsFromDB,
  getCategoriesFromDB,
  getProductsFromDB,
  getSettingsFromDB,
} from './chatbot-cache';
import type { ChatbotResponseData } from './chatbot-faq';
import {
  filterByBrand,
  filterByCategory,
  filterByKeywords,
  filterByPrice,
  formatProductList,
  matchBrandFromMessage,
  matchCategoryFromMessage,
} from './chatbot-matcher';
import type { Product } from '@/types/product';

function extractPrice(message: string): { min: number | null; max: number | null } {
  const millionPatterns: Array<{
    regex: RegExp;
    offset: (a: number, b: number) => { min: number | null; max: number | null };
  }> = [
    { regex: /(\d+(?:\.\d+)?)\s*(?:-|đến)\s*(\d+(?:\.\d+)?)\s*(?:triệu|tr)/i, offset: (a, b) => ({ min: a * 1_000_000, max: b * 1_000_000 }) },
    { regex: /(?:dưới|dươi|trong tầm|không quá)\s*(\d+(?:\.\d+)?)\s*(?:triệu|tr)/i, offset: (v) => ({ min: null, max: v * 1_000_000 }) },
    { regex: /(?:trên|hơn|nhiều hơn)\s*(\d+(?:\.\d+)?)\s*(?:triệu|tr)/i, offset: (v) => ({ min: v * 1_000_000, max: null }) },
    { regex: /(\d+(?:\.\d+)?)\s*(?:triệu|tr)\b/i, offset: (v) => ({ min: Math.max(0, (v - 1) * 1_000_000), max: (v + 1) * 1_000_000 }) },
  ];

  for (const p of millionPatterns) {
    const match = message.match(p.regex);
    if (match) {
      return p.offset(Number(match[1]), match[2] ? Number(match[2]) : 0);
    }
  }

  const thousandPatterns: Array<{
    regex: RegExp;
    offset: (a: number, b: number) => { min: number | null; max: number | null };
  }> = [
    { regex: /(\d+)\s*(?:-|đến)\s*(\d+)\s*(?:k|nghìn|ngàn)\b/i, offset: (a, b) => ({ min: a * 1_000, max: b * 1_000 }) },
    { regex: /(?:dưới|dươi|trong tầm|không quá)\s*(\d+)\s*(?:k|nghìn|ngàn)\b/i, offset: (v) => ({ min: null, max: v * 1_000 }) },
    { regex: /(?:trên|hơn|nhiều hơn)\s*(\d+)\s*(?:k|nghìn|ngàn)\b/i, offset: (v) => ({ min: v * 1_000, max: null }) },
    { regex: /(\d+)\s*(?:k|nghìn|ngàn)\b/i, offset: (v) => ({ min: Math.max(0, (v - 100) * 1_000), max: (v + 100) * 1_000 }) },
  ];

  for (const p of thousandPatterns) {
    const match = message.match(p.regex);
    if (match) {
      return p.offset(Number(match[1]), match[2] ? Number(match[2]) : 0);
    }
  }

  return { min: null, max: null };
}

export async function processMessage(message: string): Promise<ChatbotResponseData> {
  const msg = message.toLowerCase().trim();
  const [settings, categories, allProducts] = await Promise.all([
    getSettingsFromDB(),
    getCategoriesFromDB(),
    getProductsFromDB(),
  ]);

  const storeName = settings.storeName || 'OmniShop';
  const topCategories = categories.filter((c) => !c.parentCategory).slice(0, 4);

  if (/gặp nhân viên|tư vấn trực tiếp|gọi điện|hotline|số điện thoại|liên hệ/i.test(msg)) {
    return {
      intent: 'HANDOVER',
      reply: `Dạ, bạn có thể liên hệ hotline **${settings.hotline}** hoặc chọn kênh hỗ trợ bên dưới ạ:`,
      filters: { brand: null, price_min: null, price_max: null, feature: null },
      faq_type: null,
      suggested_buttons: ['💬 Chat Messenger', '💬 Chat Zalo'],
      products: [],
    };
  }

  if (/^(chào|hello|hi|hey|alo|ê|chao|helo)/i.test(msg)) {
    const catBullets =
      topCategories.length > 0
        ? topCategories.map((c) => `• ${c.name}`).join('\n')
        : '• Sản phẩm nổi bật\n• Ưu đãi & Khuyến mãi';
    const catButtons =
      topCategories.length > 0
        ? [...topCategories.slice(0, 3).map((c) => c.name), 'Chính sách bảo hành']
        : ['Xem sản phẩm', 'Chính sách bảo hành', 'Vận chuyển'];

    return {
      intent: 'GREETING',
      reply:
        `Chào bạn! Chào mừng bạn đến với **${storeName}** ạ! 🌟\n\nEm có thể giúp gì cho bạn hôm nay?\n${catBullets}\n\nHãy cho em biết nhu cầu của bạn nhé!`,
      filters: { brand: null, price_min: null, price_max: null, feature: null },
      faq_type: null,
      suggested_buttons: catButtons,
      products: [],
    };
  }

  if (/tin tức|bài viết|blog|đánh giá|review|khuyến mãi/i.test(msg)) {
    const blogs = await getBlogsFromDB();
    if (blogs.length > 0) {
      const blogList = blogs
        .slice(0, 5)
        .map((b) => `📰 **${b.title}**`)
        .join('\n');
      return {
        intent: 'SEARCH_PRODUCT',
        reply: `Dạ, đây là các bài viết mới nhất tại ${storeName}:\n\n${blogList}\n\n👉 Bạn muốn tìm hiểu thêm sản phẩm nào ạ?`,
        filters: { brand: null, price_min: null, price_max: null, feature: null },
        faq_type: null,
        suggested_buttons: ['Xem sản phẩm', 'Gặp nhân viên'],
        products: [],
      };
    }
  }

  const price = extractPrice(msg);
  const hasPrice = price.min !== null || price.max !== null;
  const matchedCategory = matchCategoryFromMessage(msg, categories);
  const matchedBrand = matchBrandFromMessage(msg, allProducts);

  let matchedProducts: Product[] = [...allProducts];
  if (matchedCategory) {
    matchedProducts = filterByCategory(matchedProducts, matchedCategory);
  }
  if (matchedBrand) {
    matchedProducts = filterByBrand(matchedProducts, matchedBrand);
  }
  if (hasPrice) {
    matchedProducts = filterByPrice(matchedProducts, price.min, price.max);
  }
  if (!matchedCategory && !matchedBrand) {
    const kwMatched = filterByKeywords(matchedProducts, msg);
    if (kwMatched.length > 0) {
      matchedProducts = kwMatched;
    } else if (!hasPrice) {
      matchedProducts = [];
    }
  }

  if (matchedProducts.length === 0) {
    return {
      intent: 'SEARCH_PRODUCT',
      reply:
        `Dạ, hiện tại ${storeName} chưa tìm thấy sản phẩm phù hợp với yêu cầu của bạn. Bạn vui lòng mô tả rõ hơn hoặc liên hệ nhân viên để được tư vấn trực tiếp ạ!`,
      filters: { brand: matchedBrand, price_min: price.min, price_max: price.max, feature: matchedCategory?.name || null },
      faq_type: null,
      suggested_buttons: ['Gặp nhân viên', 'Xem sản phẩm'],
      products: [],
    };
  }

  const topProducts = matchedProducts.slice(0, 3);
  const productList = formatProductList(topProducts);
  const productSlugs = topProducts.map((p) => p.slug || p._id);

  return {
    intent: 'SEARCH_PRODUCT',
    reply: `Dạ, các sản phẩm phù hợp tại **${storeName}**:\n\n${productList}\n\nBạn muốn xem chi tiết sản phẩm nào ạ?`,
    filters: {
      brand: matchedBrand,
      price_min: price.min,
      price_max: price.max,
      feature: matchedCategory?.name || null,
    },
    faq_type: null,
    suggested_buttons: ['Xem chi tiết', 'Gặp nhân viên'],
    products: productSlugs,
  };
}
