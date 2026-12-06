# Yovn Ticket Bot (Standalone)

This is a separate ticket bot project. It does not import or modify Yovn System.

## Setup
1. Upload/extract all files into a new application/project.
2. Run `npm install`.
3. In the hosting environment, set `DISCORD_TOKEN` to the ticket bot token.
4. Enable **Message Content Intent** and **Server Members Intent** in the Discord Developer Portal.
5. Invite the bot with View Channels, Send Messages, Read Message History, Manage Channels, Manage Roles, and Embed Links permissions.
6. Run `npm start`.

## Emoji handling
Ticket buttons look up custom server emojis by their names: `Claim`, `Change`, `Close`, `ReopenTicket`, `Rating`, `Remove`, and `allow`.
The dropdown looks up `emoji_4`. The bot must be in the server and able to access those emojis. The code finds their IDs automatically from the server emoji cache; you do not need to type emoji IDs.
If a named custom emoji is missing, the corresponding button is shown without that custom emoji.

## Important
- Keep `data.json`; it stores ticket records and panel message IDs.
- `ticket-panel.png` is optional. If absent, the panel is sent as an embed with the dropdown.
- IDs for ticket categories, channels, and roles are in `ticket-system.js` at the top.
- The bot must have Manage Channels and Manage Roles and its role must be above roles it needs to manage.


## الردود التلقائية
- `!رد الكلمة | الرد`: يضيف ردًا عامًا، ويستطيع الجميع إضافة ردود بهذه الطريقة.
- `!addrd الكلمة | الرد`: يضيف ردًا خاصًا بالستريتر فقط، ويقتصر الإذن على رتبة `1565048823989149928`.
- عند كتابة الكلمة/العبارة المطابقة كرسالة عادية، يرد البوت على الجميع. ردود `!addrd` لها الأولوية إذا تكرر نفس المفتاح.
