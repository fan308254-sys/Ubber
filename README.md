# Ubber Discord All-in-One Bot

A Discord server management bot built with `discord.js` v14. Its primary command prefix is `!`, with optional slash-command compatibility for deployments that still want Discord application commands.

## Features

- Prefix moderation: `!ban`, `!kick`, `!timeout`, and `!purge`
- 275 text-command shortcuts across moderation, utility, tickets, roles, community, fun, economy, music, admin, security, and productivity categories
- Role management with `!role add` and `!role remove`
- Private support tickets with `!ticket create`, `!close`, duplicate-ticket prevention, staff-role access, and staff-created `!ticket panel` button panels
- Server utility commands: `!ping`, `!server`, and `!say`
- Welcome messages and optional auto-role for new members
- Moderator log embeds for moderation and automod actions
- Basic automod for invite links, blocked scam phrases, and message spam

## Setup

1. Install Node.js 20 or newer.
2. Install dependencies:

   ```bash
   npm install
   ```

3. Copy the environment example and fill in your Discord application values:

   ```bash
   cp .env.example .env
   ```

4. In the Discord Developer Portal, enable the **Server Members Intent** and **Message Content Intent** for your bot.
5. Invite the bot with the `bot` and `applications.commands` scopes. Give it the permissions required for the features you enable, such as Manage Messages, Moderate Members, Manage Roles, Kick Members, Ban Members, and Manage Channels.
6. Start the bot:

   ```bash
   npm start
   ```

7. Optional: register slash-command compatibility if you also want `/` commands:

   ```bash
   npm run deploy
   ```

## Security reminder

Never commit or share your Discord bot token. Keep it in your local `.env` file or a deployment secret manager, and rotate it immediately in the Discord Developer Portal if it is exposed. See `SECURITY.md` for the token response checklist.

## Configuration

| Variable | Required | Description |
| --- | --- | --- |
| `DISCORD_TOKEN` | Yes | Bot token from the Discord Developer Portal. |
| `CLIENT_ID` | Deploy only | Application client ID used to register slash commands. |
| `GUILD_ID` | No | Development guild ID. If omitted, commands are registered globally. |
| `MOD_LOG_CHANNEL_ID` | No | Channel where moderation and automod events are logged. |
| `WELCOME_CHANNEL_ID` | No | Channel where new member welcome messages are posted. |
| `TICKET_CATEGORY_ID` | No | Category where ticket channels are created. |
| `STAFF_ROLE_ID` | No | Staff role granted access to private ticket channels. |
| `MUTED_ROLE_ID` | No | Reserved for servers that prefer role-based mute workflows. |
| `AUTO_ROLE_ID` | No | Role automatically assigned to new members. |
| `COMMAND_PREFIX` | No | Text command prefix. Defaults to `!`. |

## Notes

- The bot can only moderate members below its highest role in the Discord role hierarchy.
- `!purge` can only bulk-delete messages that Discord allows to be bulk-deleted.
- The included automod blocked phrase list is intentionally small; customize `badWords` in `src/index.js` for your server.
- Use `!help` to browse the command catalog or `!help <category>` for a focused category. Members can also type `!command-name` for catalog command guidance.
- Members can run `!ticket create <topic>` to open a ticket; staff can run `!ticket panel #channel <title> | <description> | [button label]` to post an embedded support panel. Tickets include a close button and prevent duplicate open tickets per member.
