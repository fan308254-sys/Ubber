# Security

## Discord bot token handling

Discord bot tokens are credentials and must never be committed, pasted into source files, or shared in issues, pull requests, chat logs, screenshots, or documentation.

This project loads the token from `DISCORD_TOKEN` via a local `.env` file. The `.env` file is intentionally ignored by Git.

If a token is exposed:

1. Open the Discord Developer Portal immediately.
2. Go to the bot application and reset the token.
3. Update only your local `.env` or deployment secret store with the new token.
4. Redeploy/restart the bot.
5. Review recent bot activity and server audit logs for suspicious actions.

Use your hosting provider's secret manager for production deployments instead of hard-coding credentials.
