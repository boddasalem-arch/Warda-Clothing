export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { name, phone, items, total } = req.body;
    const cleanDigits = (phone || '').replace(/\D/g, '');

    if (cleanDigits.length < 10) {
      return res.status(400).json({ error: 'Valid phone number is required' });
    }

    let waPhone = cleanDigits;
    if (waPhone.startsWith('0')) {
      waPhone = '2' + waPhone;
    } else if (!waPhone.startsWith('20')) {
      waPhone = '20' + waPhone;
    }

    const hasName = name && name.trim().length > 0;
    const customerName = hasName ? name.trim() : 'غير مسجل (كتب رقمه فقط)';
    const greetingName = hasName ? ` ${name.trim()}` : '';

    const messageText = encodeURIComponent(
      `أهلاً${greetingName}، لاحظنا إنك بدأت طلب من WARDA Clothing ومكملتوش. تحب نساعدك في تأكيد المقاس والأوردر؟`
    );
    const whatsappLink = `https://wa.me/${waPhone}?text=${messageText}`;

    const telegramText = [
      `👕 *سلة متروكة - WARDA Clothing*`,
      `📱 *الرقم:* \`${phone.trim()}\``,
      `👤 *الاسم:* ${customerName}`,
      total ? `💰 *الإجمالي:* ${total} EGP` : '',
      items ? `🛍️ *القطع المختارة:* ${items}` : '',
      ``,
      `💬 [اضغط هنا لمراسلة العميل على واتساب فوراً](${whatsappLink})`
    ].filter(Boolean).join('\n');

    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;

    const tgResponse = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: telegramText,
        parse_mode: 'Markdown',
        disable_web_page_preview: true
      })
    });

    if (!tgResponse.ok) {
      const err = await tgResponse.text();
      return res.status(500).json({ error: err });
    }

    return res.status(200).json({ success: true });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}
