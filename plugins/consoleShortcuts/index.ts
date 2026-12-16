import { ChannelStore, GuildStore, MessageStore, PresenceStore, RelationshipStore, UserStore } from "@api/Stores";
import { Devs } from "@utils/constants";
import { getDebugInfo, toggleDevTools } from "@utils/native";
import definePlugin from "@utils/types";

const installedKeys: string[] = [];
let lastChannelId: string | undefined;
let lastGuildId: string | undefined;

function buildShortcuts(): Record<string, { value?: any; getter?: () => any; }> {
    return {
        me: { getter: () => UserStore.getCurrentUser() },
        meId: { getter: () => UserStore.getCurrentUser()?.id },
        channelId: { getter: () => lastChannelId },
        channel: { getter: () => (lastChannelId ? ChannelStore.getChannel(lastChannelId) : undefined) },
        guildId: { getter: () => lastGuildId },
        guild: { getter: () => (lastGuildId ? GuildStore.getGuild(lastGuildId) : undefined) },
        messages: { getter: () => (lastChannelId ? MessageStore.getMessages(lastChannelId) : []) },
        guilds: { getter: () => GuildStore.getGuilds() },
        channels: { getter: () => ChannelStore.getChannels(lastGuildId) },
        friends: { getter: () => RelationshipStore.getFriends() },
        blocked: { getter: () => RelationshipStore.getBlocked() },
        status: { getter: () => PresenceStore.getStatus() },
        openModal: { value: kmcord.ui.modals.open },
        Stores: { value: kmcord.stores },
        RestAPI: { value: kmcord.RestAPI },
        Api: { value: kmcord },
        UI: { value: kmcord.ui },
        Gateway: { value: kmcord.gateway },
        DataStore: { value: kmcord.dataStore },
        Settings: { value: kmcord.Settings },
        PlainSettings: { getter: () => kmcord.PlainSettings },
        SettingsStore: { value: kmcord.SettingsStore },
        Storage: { value: kmcord.storage },
        Styles: { value: kmcord.styles },
        Commands: { value: kmcord.commands },
        Messages: { value: kmcord.messages },
        Notices: { value: kmcord.notices },
        Notifications: { value: kmcord.notifications },
        Badges: { value: kmcord.badges },
        SettingsSync: { value: kmcord.settingsSync },
        Audio: { value: kmcord.audio },
        Users: { value: kmcord.users },
        Files: { value: kmcord.files },
        UserSettings: { value: kmcord.userSettings },
        Native: { value: kmcord.native },
        debugInfo: { getter: () => getDebugInfo?.() },
        toggleDevTools: { value: () => toggleDevTools?.() },
    };
}

definePlugin({
    name: "ConsoleShortcuts",
    description: "Adds shorter Aliases for many things on the window. Run `shortcutList` for a list.",
    tags: ["Developers", "Console", "Shortcuts", "Utility"],
    authors: [Devs.Ven],
    isVencord: true,

    start() {
        const g = globalThis as Record<string, any>;
        const shortcuts = buildShortcuts();
        const list: Record<string, any> = {};

        try {
            Object.defineProperty(g, "shortcutList", {
                value: list,
                configurable: true,
                enumerable: true,
                writable: true,
            });
            installedKeys.push("shortcutList");
        } catch {
            return;
        }

        for (const [key, def] of Object.entries(shortcuts)) {
            try {
                if (def.getter) {
                    const getter = def.getter;
                    Object.defineProperty(list, key, { get: getter, configurable: true, enumerable: true });
                    if (!(key in g)) {
                        Object.defineProperty(g, key, { get: getter, configurable: true, enumerable: true });
                        installedKeys.push(key);
                    }
                } else {
                    list[key] = def.value;
                    if (!(key in g)) {
                        Object.defineProperty(g, key, {
                            value: def.value,
                            configurable: true,
                            enumerable: true,
                            writable: true,
                        });
                        installedKeys.push(key);
                    }
                }
            } catch {
                // Skip non-configurable globals
            }
        }
    },

    stop() {
        const g = globalThis as Record<string, any>;
        while (installedKeys.length) {
            const key = installedKeys.pop()!;
            try {
                delete g[key];
            } catch {
                // ignore
            }
        }
        lastChannelId = undefined;
        lastGuildId = undefined;
    },

    gateway: {
        MESSAGE_CREATE(data: Record<string, any>) {
            if (typeof data?.channel_id === "string") lastChannelId = data.channel_id;
            if (typeof data?.guild_id === "string") lastGuildId = data.guild_id;
        },
    },

    onBeforeMessageSend(channelId) {
        if (channelId) {
            lastChannelId = channelId;
            const ch = ChannelStore.getChannel(channelId);
            if (typeof ch?.guild_id === "string") lastGuildId = ch.guild_id;
        }
    },
});
