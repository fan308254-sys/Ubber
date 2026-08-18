const commandSeeds = {
  moderation: [
    'warn', 'warnings', 'clearwarnings', 'mute', 'unmute', 'softban', 'unban', 'slowmode', 'lock', 'unlock',
    'nick', 'clean', 'reason', 'case', 'cases', 'modstats', 'report', 'appeal', 'blacklist', 'whitelist',
    'raidmode', 'verify', 'quarantine', 'dehoist', 'massrole'
  ],
  utility: [
    'help', 'ping', 'uptime', 'server', 'userinfo', 'avatar', 'banner', 'roles', 'channelinfo', 'emojiinfo',
    'inviteinfo', 'botinfo', 'permissions', 'timestamp', 'remind', 'poll', 'embed', 'announce', 'suggest', 'feedback',
    'translate', 'weather', 'time', 'calculator', 'shorten'
  ],
  tickets: [
    'ticket', 'close', 'adduser', 'removeuser', 'rename-ticket', 'claim', 'unclaim', 'transcript', 'ticket-note', 'ticket-priority',
    'ticket-tag', 'ticket-panel', 'ticket-stats', 'ticket-archive', 'ticket-reopen', 'ticket-transfer', 'ticket-sla', 'ticket-form', 'ticket-blacklist', 'ticket-whitelist',
    'ticket-reminder', 'ticket-escalate', 'ticket-template', 'ticket-owner', 'ticket-cleanup'
  ],
  roles: [
    'role-add', 'role-remove', 'role-info', 'role-list', 'role-create', 'role-delete', 'role-color', 'role-name', 'role-hoist', 'role-mentionable',
    'autorole', 'reaction-role', 'selfrole', 'temprole', 'role-members', 'role-perms', 'role-clone', 'role-position', 'role-save', 'role-restore',
    'role-menu', 'role-sync', 'role-audit', 'role-lock', 'role-unlock'
  ],
  community: [
    'welcome-test', 'goodbye-test', 'level', 'rank', 'leaderboard', 'birthday', 'profile', 'rep', 'giveaway', 'reroll',
    'event', 'rsvp', 'starboard', 'highlights', 'confession', 'quote', 'topic', 'question', 'daily', 'streak',
    'newsletter', 'rules', 'faq', 'resources', 'links'
  ],
  fun: [
    '8ball', 'coinflip', 'dice', 'choose', 'meme', 'joke', 'fact', 'cat', 'dog', 'ship',
    'rate', 'roast', 'compliment', 'ascii', 'reverse', 'mock', 'wyr', 'truth', 'dare', 'trivia',
    'riddle', 'hangman', 'slots', 'fortune', 'quote-fun'
  ],
  economy: [
    'balance', 'daily-coins', 'weekly', 'pay', 'shop', 'buy', 'sell', 'inventory', 'work', 'crime',
    'deposit', 'withdraw', 'bank', 'leaderboard-coins', 'lottery', 'auction', 'trade', 'gift', 'redeem', 'cooldowns',
    'quests', 'achievements', 'badges', 'premium', 'boost-reward'
  ],
  music: [
    'play', 'pause', 'resume', 'skip', 'stop', 'queue', 'nowplaying', 'volume', 'loop', 'shuffle',
    'lyrics', 'playlist', 'save-song', 'remove-song', 'seek', 'radio', 'autoplay', 'filters', 'bassboost', 'nightcore',
    'disconnect', 'join', 'move-track', 'clear-queue', 'history'
  ],
  admin: [
    'config', 'prefix', 'language', 'logs', 'welcome-config', 'automod-config', 'backup', 'restore', 'audit', 'stats',
    'health', 'debug', 'reload', 'maintenance', 'permissions-check', 'module-enable', 'module-disable', 'channel-allow', 'channel-deny', 'command-enable',
    'command-disable', 'export-data', 'import-data', 'cleanup', 'setup'
  ],
  security: [
    'anti-invite', 'anti-spam', 'anti-link', 'anti-mention', 'anti-raid', 'captcha', 'verification-panel', 'join-gate', 'account-age', 'lockdown',
    'unlockdown', 'panic', 'safe-role', 'trusted-user', 'watchlist', 'scan', 'phishing-check', 'domain-block', 'massban', 'masskick',
    'new-member-scan', 'raid-report', 'security-score', 'modmail', 'incident'
  ],
  productivity: [
    'todo', 'todo-add', 'todo-done', 'todo-list', 'note', 'note-list', 'schedule', 'calendar', 'meeting', 'standup',
    'timezone', 'bookmark', 'snippet', 'checklist', 'kanban', 'project', 'deadline', 'timer', 'pomodoro', 'habit',
    'goal', 'okr', 'handoff', 'decision', 'retro'
  ]
};

export const catalogCategories = Object.keys(commandSeeds);

export const commandCatalog = Object.entries(commandSeeds).flatMap(([category, names]) =>
  names.map((name) => ({
    name,
    category,
    usage: `!${name}`,
    description: `${name.replace(/-/g, ' ')} helper for ${category} workflows.`
  }))
);

export function getCommandsByCategory(category) {
  return commandCatalog.filter((command) => command.category === category);
}

export function findCatalogCommand(name) {
  return commandCatalog.find((command) => command.name === name.toLowerCase());
}
