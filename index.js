'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { Client, GatewayIntentBits, Partials } = require('discord.js');
const attachTicketSystem = require('./ticket-system');

const DATA_FILE = path.join(__dirname, 'data.json');
const CONFIG_FILE = path.join(__dirname, 'config.json');

function readJson(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); }
  catch { return fallback; }
}
const config = readJson(CONFIG_FILE, {});
const db = readJson(DATA_FILE, { tickets: {}, ticketSettings: {} });
db.tickets ||= {};
db.ticketSettings ||= {};
let saveTimer;
function saveDB() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const temp = DATA_FILE + '.tmp';
    fs.writeFileSync(temp, JSON.stringify(db, null, 2));
    fs.renameSync(temp, DATA_FILE);
  }, 250);
}

const token = process.env.DISCORD_TOKEN || process.env.TOKEN || config.token;
if (!token) {
  console.error('Missing bot token. Add DISCORD_TOKEN in the hosting environment.');
  process.exit(1);
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ],
  partials: [Partials.Channel, Partials.Message, Partials.User]
});

attachTicketSystem(client, config, db, saveDB);
client.once('ready', () => console.log(`Yovn Ticket Bot logged in as ${client.user.tag}`));
client.on('error', err => console.error('Discord client error:', err));
process.on('SIGINT', () => { saveDB(); client.destroy(); process.exit(0); });
process.on('SIGTERM', () => { saveDB(); client.destroy(); process.exit(0); });
client.login(token).catch(err => {
  console.error('Discord login failed:', err);
  process.exit(1);
});
