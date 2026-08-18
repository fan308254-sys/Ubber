import 'dotenv/config';
import { REST } from '@discordjs/rest';
import { Routes } from 'discord-api-types/v10';
import { commandData } from './commands.js';

for (const key of ['DISCORD_TOKEN', 'CLIENT_ID']) {
  if (!process.env[key]) {
    throw new Error(`Missing required environment variable: ${key}. Put secrets in a local .env file, never in source control.`);
  }
}

const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);

const route = process.env.GUILD_ID
  ? Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID)
  : Routes.applicationCommands(process.env.CLIENT_ID);

await rest.put(route, { body: commandData });
console.log(`Registered ${commandData.length} slash commands.`);
