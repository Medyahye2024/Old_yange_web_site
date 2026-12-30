// Prints the chat id of the last person who wrote to your bot.
// Usage (PowerShell):  $env:TG_TOKEN = "123456:ABC..." ; node scripts/telegram-chat-id.mjs
const token = process.env.TG_TOKEN;
if (!token) {
  console.error('Set TG_TOKEN first: $env:TG_TOKEN = "your bot token"');
  process.exit(1);
}
const res = await fetch(`https://api.telegram.org/bot${token}/getUpdates`);
const data = await res.json();
if (!data.ok) {
  console.error('Telegram refused the token:', data.description);
  process.exit(1);
}
const chats = new Map();
for (const u of data.result) {
  const c = u.message?.chat || u.channel_post?.chat;
  if (c) chats.set(c.id, c.title || c.first_name || c.username || '');
}
if (!chats.size) {
  console.error('No messages yet. Open your bot in Telegram, press Start, send "hello", then run this again.');
  process.exit(1);
}
for (const [id, name] of chats) console.log(`chat id: ${id}   (${name})`);
