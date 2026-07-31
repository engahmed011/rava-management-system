import { DEFAULT_TELEGRAM_TOKEN, DEFAULT_CHAT_ID } from './constants';

export async function sendTelegramMessage(
  token: string,
  chatId: string,
  message: string
): Promise<boolean> {
  const activeToken = token && token.trim().length > 5 ? token.trim() : DEFAULT_TELEGRAM_TOKEN;
  const activeChatId = chatId && chatId.trim().length > 3 ? chatId.trim() : DEFAULT_CHAT_ID;

  // If no token or chat ID is set, log a mild warning and return false cleanly
  if (!activeToken || !activeChatId) {
    console.warn('Telegram token or chat ID not provided.');
    return false;
  }

  try {
    const url = `https://api.telegram.org/bot${activeToken}/sendMessage`;
    
    // Attempt 1: Try sending with Markdown parse mode
    let response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        chat_id: activeChatId,
        text: message,
        parse_mode: 'Markdown',
      }),
    });

    let data = await response.json();

    // Attempt 2: If markdown parsing failed or returned error, fallback to plain text without parse_mode
    if (!data.ok) {
      // Clean string by removing markdown syntax characters
      const plainText = message.replace(/[\*_`\[\]]/g, '');
      response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          chat_id: activeChatId,
          text: plainText,
        }),
      });
      data = await response.json();
    }

    if (!data.ok) {
      // Log warning instead of console.error to prevent fatal console error reporting
      console.warn('Telegram notification not delivered:', data.description || 'Invalid token/chatId');
      return false;
    }
    return true;
  } catch (error) {
    console.warn('Telegram notification request failed:', error);
    return false;
  }
}

export function formatTelegramEvent(event: {
  type: string;
  branchName?: string;
  user?: string;
  details?: string;
  reason?: string;
  notes?: string;
}): string {
  const timeStr = new Date().toLocaleTimeString('ar-EG', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  const dateStr = new Date().toLocaleDateString('ar-EG');

  let emoji = '📌';
  switch (event.type) {
    case 'ADMIN_LOGIN': emoji = '👑'; break;
    case 'CAPTAIN_LOGIN': emoji = '🎮'; break;
    case 'SHIFT_END': emoji = '🏁'; break;
    case 'CANCEL_GAME': emoji = '⚠️'; break;
    case 'STAFF_MODE': emoji = '🛠️'; break;
    case 'SWITCH_GAME': emoji = '🔄'; break;
    case 'GAME_ADDED': emoji = '➕'; break;
    case 'GAME_DELETED': emoji = '🗑️'; break;
    case 'GAME_RENAMED': emoji = '✏️'; break;
    case 'PRICE_CHANGED': emoji = '💰'; break;
    case 'TIMER_CHANGED': emoji = '⏱️'; break;
    case 'BRANCH_CREATED': emoji = '🏢'; break;
    case 'BRANCH_DELETED': emoji = '❌'; break;
    case 'MANUAL_ADJUSTMENT': emoji = '🔢'; break;
    case 'TEXT_UPDATED': emoji = '📝'; break;
    default: emoji = '📢';
  }

  // Sanitize helper to escape or remove characters that disrupt Telegram Markdown formatting
  const sanitize = (str?: string) => {
    if (!str) return '';
    return str.replace(/([\_\[\]\(\)\~`>#\+-=|{}\.!])/g, '$1');
  };

  let text = `${emoji} *إشعار نظام روفا (RAVA SYSTEM NOTIFICATION)*\n`;
  text += `━━━━━━━━━━━━━━━━━━━━\n`;
  text += `🎯 *الحدث:* ${sanitize(event.type)}\n`;
  if (event.branchName) text += `📍 *الفرع:* ${sanitize(event.branchName)}\n`;
  if (event.user) text += `👤 *المستخدم:* ${sanitize(event.user)}\n`;
  if (event.details) text += `📋 *التفاصيل:* ${sanitize(event.details)}\n`;
  if (event.reason) text += `💡 *السبب:* ${sanitize(event.reason)}\n`;
  if (event.notes) text += `📝 *ملاحظات:* ${sanitize(event.notes)}\n`;
  text += `⏰ *الوقت:* ${dateStr} - ${timeStr}\n`;
  text += `━━━━━━━━━━━━━━━━━━━━`;

  return text;
}

