import { SlashCommandBuilder, PermissionFlagsBits, ChannelType } from 'discord.js';
import { catalogCategories } from './command-catalog.js';

export const commandData = [
  new SlashCommandBuilder().setName('ping').setDescription('Check bot latency.'),
  new SlashCommandBuilder().setName('server').setDescription('Show server stats.'),
  new SlashCommandBuilder()
    .setName('help')
    .setDescription('Browse the all-in-one bot command catalog.')
    .addStringOption((option) =>
      option
        .setName('category')
        .setDescription('Command category to show')
        .addChoices(...catalogCategories.map((category) => ({ name: category, value: category })))
    ),
  new SlashCommandBuilder()
    .setName('ban')
    .setDescription('Ban a member.')
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
    .addUserOption((option) => option.setName('user').setDescription('Member to ban').setRequired(true))
    .addStringOption((option) => option.setName('reason').setDescription('Reason for the ban')),
  new SlashCommandBuilder()
    .setName('kick')
    .setDescription('Kick a member.')
    .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers)
    .addUserOption((option) => option.setName('user').setDescription('Member to kick').setRequired(true))
    .addStringOption((option) => option.setName('reason').setDescription('Reason for the kick')),
  new SlashCommandBuilder()
    .setName('timeout')
    .setDescription('Timeout a member for a number of minutes.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addUserOption((option) => option.setName('user').setDescription('Member to timeout').setRequired(true))
    .addIntegerOption((option) => option.setName('minutes').setDescription('Timeout length').setRequired(true).setMinValue(1).setMaxValue(10080))
    .addStringOption((option) => option.setName('reason').setDescription('Reason for the timeout')),
  new SlashCommandBuilder()
    .setName('purge')
    .setDescription('Bulk delete recent messages.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .addIntegerOption((option) => option.setName('amount').setDescription('Messages to delete').setRequired(true).setMinValue(1).setMaxValue(100)),
  new SlashCommandBuilder()
    .setName('role')
    .setDescription('Add or remove a role from a member.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
    .addStringOption((option) => option.setName('action').setDescription('Role action').setRequired(true).addChoices({ name: 'add', value: 'add' }, { name: 'remove', value: 'remove' }))
    .addUserOption((option) => option.setName('user').setDescription('Member to update').setRequired(true))
    .addRoleOption((option) => option.setName('role').setDescription('Role to add or remove').setRequired(true)),

  new SlashCommandBuilder()
    .setName('ticket-panel')
    .setDescription('Create a button panel that lets members open support tickets.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels)
    .addChannelOption((option) =>
      option
        .setName('channel')
        .setDescription('Channel where the panel should be posted')
        .setRequired(true)
        .addChannelTypes(ChannelType.GuildText)
    )
    .addStringOption((option) => option.setName('title').setDescription('Panel title').setRequired(true))
    .addStringOption((option) => option.setName('description').setDescription('Panel description').setRequired(true))
    .addStringOption((option) => option.setName('button_label').setDescription('Ticket button label')),
  new SlashCommandBuilder()
    .setName('ticket')
    .setDescription('Open a private support ticket.')
    .addStringOption((option) => option.setName('topic').setDescription('What do you need help with?')),
  new SlashCommandBuilder()
    .setName('close')
    .setDescription('Close the current ticket channel.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),
  new SlashCommandBuilder()
    .setName('say')
    .setDescription('Send an announcement as the bot.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .addStringOption((option) => option.setName('message').setDescription('Announcement text').setRequired(true))
].map((command) => command.toJSON());
