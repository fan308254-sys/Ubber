import 'dotenv/config';
import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  Client,
  EmbedBuilder,
  GatewayIntentBits,
  Partials,
  PermissionsBitField
} from 'discord.js';
import { commandCatalog, findCatalogCommand, getCommandsByCategory } from './command-catalog.js';

const requiredConfig = ['DISCORD_TOKEN'];
for (const key of requiredConfig) {
  if (!process.env[key]) {
    throw new Error(`Missing required environment variable: ${key}. Put secrets in a local .env file, never in source control.`);
  }
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildModeration
  ],
  partials: [Partials.Channel]
});

const badWords = ['scam-link', 'free-nitro', 'token-grabber'];
const invitePattern = /(discord\.gg|discordapp\.com\/invite|discord\.com\/invite)\//i;
const spamWindow = new Map();
const textCommandPrefix = process.env.COMMAND_PREFIX || '!';

async function sendModLog(guild, title, description, color = 0x5865f2) {
  const channelId = process.env.MOD_LOG_CHANNEL_ID;
  if (!channelId) return;

  const channel = await guild.channels.fetch(channelId).catch(() => null);
  if (!channel?.isTextBased()) return;

  const embed = new EmbedBuilder()
    .setTitle(title)
    .setDescription(description)
    .setColor(color)
    .setTimestamp();

  await channel.send({ embeds: [embed] }).catch(() => null);
}

async function getTargetMember(interaction) {
  const user = interaction.options.getUser('user', true);
  return interaction.guild.members.fetch(user.id);
}


async function findOpenTicket(guild, userId) {
  return guild.channels.cache.find((channel) =>
    channel.type === ChannelType.GuildText && channel.topic?.includes(`ticket-owner:${userId}`)
  );
}

function buildTicketOverwrites(guild, userId) {
  const overwrites = [
    { id: guild.roles.everyone, deny: [PermissionsBitField.Flags.ViewChannel] },
    { id: userId, allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages, PermissionsBitField.Flags.ReadMessageHistory] }
  ];

  if (process.env.STAFF_ROLE_ID) {
    overwrites.push({
      id: process.env.STAFF_ROLE_ID,
      allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages, PermissionsBitField.Flags.ReadMessageHistory, PermissionsBitField.Flags.ManageChannels]
    });
  }

  return overwrites;
}

function buildTicketCloseRow() {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('close_ticket')
      .setLabel('Close ticket')
      .setStyle(ButtonStyle.Danger)
  );
}

async function createTicketChannel(interaction, topic = 'Support request') {
  const existingTicket = await findOpenTicket(interaction.guild, interaction.user.id);
  if (existingTicket) return existingTicket;

  const safeUsername = interaction.user.username.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 40) || 'member';
  const channel = await interaction.guild.channels.create({
    name: `ticket-${safeUsername}`,
    type: ChannelType.GuildText,
    parent: process.env.TICKET_CATEGORY_ID || null,
    topic: `ticket-owner:${interaction.user.id}; user:${interaction.user.tag}; topic:${topic}`,
    permissionOverwrites: buildTicketOverwrites(interaction.guild, interaction.user.id)
  });

  await channel.send({
    content: `${interaction.user}, thanks for opening a ticket. Staff will be with you soon. Use ${textCommandPrefix}close or the button below when finished.`,
    components: [buildTicketCloseRow()]
  });

  return channel;
}


function parseTextCommand(content) {
  if (!content.startsWith(textCommandPrefix)) return null;
  const body = content.slice(textCommandPrefix.length).trim();
  if (!body) return null;
  const [name, ...args] = body.split(/\s+/);
  return { name: name.toLowerCase(), args };
}

function hasTextPermission(message, permission) {
  return message.member.permissions.has(permission);
}

async function resolveMember(message, value) {
  const id = value?.replace(/[<@!>]/g, '');
  if (!id) return null;
  return message.guild.members.fetch(id).catch(() => null);
}

async function resolveRole(message, value) {
  const id = value?.replace(/[<@&>]/g, '');
  if (!id) return null;
  return message.guild.roles.fetch(id).catch(() => null);
}

async function resolveTextChannel(message, value) {
  const id = value?.replace(/[<#>]/g, '');
  if (!id) return null;
  const channel = await message.guild.channels.fetch(id).catch(() => null);
  return channel?.isTextBased() ? channel : null;
}

async function postTicketPanel(channel, title, description, buttonLabel = 'Open ticket') {
  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('create_ticket')
      .setLabel(buttonLabel)
      .setStyle(ButtonStyle.Primary)
  );

  await channel.send({
    embeds: [new EmbedBuilder().setTitle(title).setDescription(description).setColor(0x5865f2)],
    components: [row]
  });
}

async function handleTextCommand(message, parsed) {
  const { name, args } = parsed;

  if (name === 'ping') {
    await message.reply(`Pong! Websocket latency: ${client.ws.ping}ms`);
    return true;
  }

  if (name === 'server') {
    await message.reply(`**${message.guild.name}** has ${message.guild.memberCount} members and was created <t:${Math.floor(message.guild.createdTimestamp / 1000)}:D>.`);
    return true;
  }

  if (name === 'help') {
    const category = args[0];
    const commands = category ? getCommandsByCategory(category) : commandCatalog;
    const shown = commands.slice(0, 15).map((command) => `\`${command.usage}\` - ${command.description}`).join('\n');
    await message.reply(`**${category ? `${category} commands` : 'Command catalog'}**\n${shown}`);
    return true;
  }

  if (name === 'ban') {
    if (!hasTextPermission(message, PermissionsBitField.Flags.BanMembers)) return message.reply('You need Ban Members permission.');
    const member = await resolveMember(message, args[0]);
    if (!member) return message.reply(`Usage: ${textCommandPrefix}ban @user [reason]`);
    const reason = args.slice(1).join(' ') || 'No reason provided';
    await member.ban({ reason });
    await message.reply(`Banned ${member.user.tag}.`);
    await sendModLog(message.guild, 'Member banned', `${member.user.tag}\nReason: ${reason}`, 0xed4245);
    return true;
  }

  if (name === 'kick') {
    if (!hasTextPermission(message, PermissionsBitField.Flags.KickMembers)) return message.reply('You need Kick Members permission.');
    const member = await resolveMember(message, args[0]);
    if (!member) return message.reply(`Usage: ${textCommandPrefix}kick @user [reason]`);
    const reason = args.slice(1).join(' ') || 'No reason provided';
    await member.kick(reason);
    await message.reply(`Kicked ${member.user.tag}.`);
    await sendModLog(message.guild, 'Member kicked', `${member.user.tag}\nReason: ${reason}`, 0xfee75c);
    return true;
  }

  if (name === 'timeout') {
    if (!hasTextPermission(message, PermissionsBitField.Flags.ModerateMembers)) return message.reply('You need Moderate Members permission.');
    const member = await resolveMember(message, args[0]);
    const minutes = Number.parseInt(args[1], 10);
    if (!member || !Number.isInteger(minutes) || minutes < 1) return message.reply(`Usage: ${textCommandPrefix}timeout @user <minutes> [reason]`);
    const reason = args.slice(2).join(' ') || 'No reason provided';
    await member.timeout(minutes * 60 * 1000, reason);
    await message.reply(`Timed out ${member.user.tag} for ${minutes} minute(s).`);
    await sendModLog(message.guild, 'Member timed out', `${member.user.tag}\nLength: ${minutes} minute(s)\nReason: ${reason}`, 0xfee75c);
    return true;
  }

  if (name === 'purge') {
    if (!hasTextPermission(message, PermissionsBitField.Flags.ManageMessages)) return message.reply('You need Manage Messages permission.');
    const amount = Number.parseInt(args[0], 10);
    if (!Number.isInteger(amount) || amount < 1 || amount > 100) return message.reply(`Usage: ${textCommandPrefix}purge <1-100>`);
    const deleted = await message.channel.bulkDelete(amount, true);
    await message.channel.send(`Deleted ${deleted.size} message(s).`).then((sent) => setTimeout(() => sent.delete().catch(() => null), 5000));
    await sendModLog(message.guild, 'Messages purged', `${message.author.tag} deleted ${deleted.size} message(s) in ${message.channel}.`);
    return true;
  }

  if (name === 'role') {
    if (!hasTextPermission(message, PermissionsBitField.Flags.ManageRoles)) return message.reply('You need Manage Roles permission.');
    const action = args[0];
    const member = await resolveMember(message, args[1]);
    const role = await resolveRole(message, args[2]);
    if (!['add', 'remove'].includes(action) || !member || !role) return message.reply(`Usage: ${textCommandPrefix}role <add|remove> @user @role`);
    await member.roles[action === 'add' ? 'add' : 'remove'](role);
    await message.reply(`${action === 'add' ? 'Added' : 'Removed'} ${role} ${action === 'add' ? 'to' : 'from'} ${member}.`);
    return true;
  }

  if (name === 'ticket-panel' || (name === 'ticket' && args[0] === 'panel')) {
    if (!hasTextPermission(message, PermissionsBitField.Flags.ManageChannels)) return message.reply('You need Manage Channels permission.');
    const panelArgs = name === 'ticket' ? args.slice(1) : args;
    const channel = await resolveTextChannel(message, panelArgs[0]);
    const panelParts = panelArgs.slice(1).join(' ').split('|').map((part) => part.trim());
    const [title, description, buttonLabel] = panelParts;
    if (!channel || !title || !description) return message.reply(`Usage: ${textCommandPrefix}ticket panel #channel <title> | <description> | [button label]`);
    await postTicketPanel(channel, title, description, buttonLabel || 'Open ticket');
    await message.reply(`Ticket panel posted in ${channel}.`);
    return true;
  }

  if (name === 'ticket' || name === 'ticket-create') {
    const topicArgs = name === 'ticket' && args[0] === 'create' ? args.slice(1) : args;
    const channel = await createTicketChannel({ guild: message.guild, user: message.author }, topicArgs.join(' ') || 'Support request');
    await message.reply(`Ticket ready: ${channel}.`);
    return true;
  }

  if (name === 'close') {
    if (!hasTextPermission(message, PermissionsBitField.Flags.ManageChannels)) return message.reply('You need Manage Channels permission.');
    if (!message.channel.name.startsWith('ticket-')) return message.reply('This command can only be used in ticket channels.');
    await message.reply('Closing this ticket in 5 seconds.');
    setTimeout(() => message.channel.delete('Ticket closed').catch(() => null), 5000);
    return true;
  }

  if (name === 'say') {
    if (!hasTextPermission(message, PermissionsBitField.Flags.ManageMessages)) return message.reply('You need Manage Messages permission.');
    const text = args.join(' ');
    if (!text) return message.reply(`Usage: ${textCommandPrefix}say <message>`);
    await message.delete().catch(() => null);
    await message.channel.send(text);
    return true;
  }

  const catalogCommand = findCatalogCommand(name);
  if (catalogCommand) {
    await message.reply(`**${catalogCommand.name}** (${catalogCommand.category}) - ${catalogCommand.description}`);
    return true;
  }

  return false;
}

function buildCatalogReply(category) {
  const commands = category ? getCommandsByCategory(category) : commandCatalog;
  const shown = commands.slice(0, 25).map((command) => `\`${command.usage}\` - ${command.description}`);
  const title = category ? `${category} commands` : 'All-in-one command catalog';
  return {
    embeds: [
      new EmbedBuilder()
        .setTitle(title)
        .setDescription(shown.join('\n'))
        .setFooter({ text: `${commands.length} command${commands.length === 1 ? '' : 's'} available${category ? '' : ' across all categories'}. Use ${textCommandPrefix}help <category> or /help category:<name> for focused lists.` })
        .setColor(0x5865f2)
    ],
    ephemeral: true
  };
}

client.once('ready', () => {
  console.log(`Logged in as ${client.user.tag}`);
});

client.on('guildMemberAdd', async (member) => {
  const autoRoleId = process.env.AUTO_ROLE_ID;
  if (autoRoleId) {
    const role = await member.guild.roles.fetch(autoRoleId).catch(() => null);
    if (role) await member.roles.add(role).catch(() => null);
  }

  const welcomeChannelId = process.env.WELCOME_CHANNEL_ID;
  if (!welcomeChannelId) return;

  const channel = await member.guild.channels.fetch(welcomeChannelId).catch(() => null);
  if (channel?.isTextBased()) {
    await channel.send(`Welcome ${member}! Please read the rules and enjoy the server.`).catch(() => null);
  }
});

client.on('messageCreate', async (message) => {
  if (!message.guild || message.author.bot) return;

  const parsedTextCommand = parseTextCommand(message.content);
  if (parsedTextCommand) {
    const handled = await handleTextCommand(message, parsedTextCommand).catch(async (error) => {
      console.error(error);
      await message.reply('Something went wrong while running that command. Check my role permissions and hierarchy.');
      return true;
    });
    if (handled) return;
  }

  const content = message.content.toLowerCase();
  const memberCanManage = message.member.permissions.has(PermissionsBitField.Flags.ManageMessages);
  const hasBadWord = badWords.some((word) => content.includes(word));

  if (!memberCanManage && (hasBadWord || invitePattern.test(content))) {
    await message.delete().catch(() => null);
    await message.channel.send(`${message.author}, your message was removed by automod.`).then((sent) => {
      setTimeout(() => sent.delete().catch(() => null), 5000);
    });
    await sendModLog(message.guild, 'Automod removed a message', `User: ${message.author.tag}\nChannel: ${message.channel}\nReason: blocked phrase or invite`, 0xed4245);
    return;
  }

  const now = Date.now();
  const key = `${message.guild.id}:${message.author.id}`;
  const recent = (spamWindow.get(key) ?? []).filter((timestamp) => now - timestamp < 7000);
  recent.push(now);
  spamWindow.set(key, recent);

  if (!memberCanManage && recent.length >= 6) {
    await message.member.timeout(5 * 60 * 1000, 'Automod spam protection').catch(() => null);
    await sendModLog(message.guild, 'Automod timeout', `${message.author.tag} was timed out for spam.`, 0xed4245);
    spamWindow.delete(key);
  }
});

client.on('interactionCreate', async (interaction) => {
  if (interaction.isButton() && interaction.customId === 'create_ticket' && interaction.guild) {
    const channel = await createTicketChannel(interaction, 'Ticket panel request');
    await interaction.reply({ content: `Ticket ready: ${channel}.`, ephemeral: true });
    return;
  }

  if (interaction.isButton() && interaction.customId === 'close_ticket' && interaction.guild) {
    if (!interaction.channel.name.startsWith('ticket-')) {
      await interaction.reply({ content: 'This button can only be used in ticket channels.', ephemeral: true });
      return;
    }
    await interaction.reply('Closing this ticket in 5 seconds.');
    setTimeout(() => interaction.channel.delete('Ticket closed').catch(() => null), 5000);
    return;
  }

  if (!interaction.isChatInputCommand() || !interaction.guild) return;

  const { commandName } = interaction;

  try {
    if (commandName === 'ping') {
      await interaction.reply({ content: `Pong! Websocket latency: ${client.ws.ping}ms`, ephemeral: true });
    }

    if (commandName === 'help') {
      const category = interaction.options.getString('category');
      await interaction.reply(buildCatalogReply(category));
    }

    if (commandName === 'server') {
      const { guild } = interaction;
      await interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setTitle(guild.name)
            .addFields(
              { name: 'Members', value: String(guild.memberCount), inline: true },
              { name: 'Created', value: `<t:${Math.floor(guild.createdTimestamp / 1000)}:D>`, inline: true },
              { name: 'Owner', value: `<@${guild.ownerId}>`, inline: true }
            )
            .setColor(0x57f287)
        ]
      });
    }

    if (commandName === 'ban') {
      const member = await getTargetMember(interaction);
      const reason = interaction.options.getString('reason') ?? 'No reason provided';
      await member.ban({ reason });
      await interaction.reply(`Banned ${member.user.tag}.`);
      await sendModLog(interaction.guild, 'Member banned', `${member.user.tag}\nReason: ${reason}`, 0xed4245);
    }

    if (commandName === 'kick') {
      const member = await getTargetMember(interaction);
      const reason = interaction.options.getString('reason') ?? 'No reason provided';
      await member.kick(reason);
      await interaction.reply(`Kicked ${member.user.tag}.`);
      await sendModLog(interaction.guild, 'Member kicked', `${member.user.tag}\nReason: ${reason}`, 0xfee75c);
    }

    if (commandName === 'timeout') {
      const member = await getTargetMember(interaction);
      const minutes = interaction.options.getInteger('minutes', true);
      const reason = interaction.options.getString('reason') ?? 'No reason provided';
      await member.timeout(minutes * 60 * 1000, reason);
      await interaction.reply(`Timed out ${member.user.tag} for ${minutes} minute(s).`);
      await sendModLog(interaction.guild, 'Member timed out', `${member.user.tag}\nLength: ${minutes} minute(s)\nReason: ${reason}`, 0xfee75c);
    }

    if (commandName === 'purge') {
      const amount = interaction.options.getInteger('amount', true);
      const deleted = await interaction.channel.bulkDelete(amount, true);
      await interaction.reply({ content: `Deleted ${deleted.size} message(s).`, ephemeral: true });
      await sendModLog(interaction.guild, 'Messages purged', `${interaction.user.tag} deleted ${deleted.size} message(s) in ${interaction.channel}.`);
    }

    if (commandName === 'role') {
      const action = interaction.options.getString('action', true);
      const member = await getTargetMember(interaction);
      const role = interaction.options.getRole('role', true);
      await member.roles[action === 'add' ? 'add' : 'remove'](role);
      await interaction.reply(`${action === 'add' ? 'Added' : 'Removed'} ${role} ${action === 'add' ? 'to' : 'from'} ${member}.`);
    }


    if (commandName === 'ticket-panel') {
      const channel = interaction.options.getChannel('channel', true);
      const title = interaction.options.getString('title', true);
      const description = interaction.options.getString('description', true);
      const buttonLabel = interaction.options.getString('button_label') ?? 'Open ticket';
      await postTicketPanel(channel, title, description, buttonLabel);
      await interaction.reply({ content: `Ticket panel posted in ${channel}.`, ephemeral: true });
    }

    if (commandName === 'ticket') {
      const topic = interaction.options.getString('topic') ?? 'Support request';
      const channel = await createTicketChannel(interaction, topic);
      await interaction.reply({ content: `Ticket ready: ${channel}.`, ephemeral: true });
    }

    if (commandName === 'close') {
      if (!interaction.channel.name.startsWith('ticket-')) {
        await interaction.reply({ content: 'This command can only be used in ticket channels.', ephemeral: true });
        return;
      }
      await interaction.reply('Closing this ticket in 5 seconds.');
      setTimeout(() => interaction.channel.delete('Ticket closed').catch(() => null), 5000);
    }

    if (commandName === 'say') {
      const text = interaction.options.getString('message', true);
      await interaction.channel.send(text);
      await interaction.reply({ content: 'Announcement sent.', ephemeral: true });
    }
  } catch (error) {
    console.error(error);
    const response = { content: 'Something went wrong while running that command. Check my role permissions and hierarchy.', ephemeral: true };
    if (interaction.deferred || interaction.replied) await interaction.followUp(response);
    else await interaction.reply(response);
  }
});

client.login(process.env.DISCORD_TOKEN);
