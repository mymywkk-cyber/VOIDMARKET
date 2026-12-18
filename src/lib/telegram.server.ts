const GATEWAY_URL = "https://connector-gateway.lovable.dev/telegram";

/**
 * Sends a plain-text message to the owner's Telegram chat through the connected bot.
 * Returns false instead of throwing: a failed notice must never break what the customer is doing.
 */
export async function sendOwnerTelegram(text: string): Promise<boolean> {
  const lovableKey = process.env["LOVABLE_API_KEY"];
  const telegramKey = process.env["TELEGRAM_API_KEY"];
  const chatId = process.env["TELEGRAM_CHAT_ID"];
  if (!lovableKey || !telegramKey || !chatId) {
    console.error("Telegram notice skipped: bot or owner chat is not configured");
    return false;
  }
  try {
    const response = await fetch(`${GATEWAY_URL}/sendMessage`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${lovableKey}`,
        "X-Connection-Api-Key": telegramKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ chat_id: chatId, text }),
    });
    if (!response.ok) {
      console.error(`Telegram notice failed [${response.status}]: ${(await response.text()).slice(0, 500)}`);
      return false;
    }
    return true;
  } catch (e) {
    console.error("Telegram notice failed", e);
    return false;
  }
}
