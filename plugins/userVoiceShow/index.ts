import { sendGatewayPayload } from "@api/Gateway";
import { refreshMemberListDecorators } from "@api/MemberListDecorators";
import { addMessageDecoration } from "@api/MessageDecorations";
import { addProfileSection } from "@api/ProfileSections";
import { definePluginSettings, Settings } from "@api/Settings";
import { ChannelStore, GuildStore, PermissionStore, UserStore, VoiceStateStore } from "@api/Stores";
import { Devs, KMCordDevs, PermissionsBits } from "@utils/constants";
import { confirmAction } from "@utils/modal";
import { openChannel, showToast } from "@utils/native";
import definePlugin, { OptionType } from "@utils/types";
import { getContextMessage } from "../viewRaw/messageContext";

const settings = definePluginSettings({
    showInUserProfileModal: {
        type: OptionType.BOOLEAN,
        description: "Show a user's Voice Channel indicator in their profile next to the name",
        default: true,
        restartNeeded: true,
    },
    showInMemberList: {
        type: OptionType.BOOLEAN,
        description: "Show a user's Voice Channel indicator in the member and DMs list",
        default: true,
        restartNeeded: true,
    },
    showInMessages: {
        type: OptionType.BOOLEAN,
        description: "Show a user's Voice Channel indicator in messages",
        default: true,
        restartNeeded: true,
    },
});

async function handleVoiceIndicatorClick(event: KMCord.UiClickEvent): Promise<void> {
    let userId = event.userId;
    let fallbackAuthorName: string | undefined;
    if (!userId && event.messageId) {
        const msg = await getContextMessage(event);
        userId = msg?.author?.id;
        fallbackAuthorName = msg?.author?.global_name || msg?.author?.username;
    }
    if (!userId) {
        showToast?.("UserVoiceShow: no user selected.", "warning");
        return;
    }
    const user = UserStore.getUser(userId);
    const displayName = user?.global_name || user?.username || fallbackAuthorName || userId;
    const vs = VoiceStateStore.getVoiceStateForUser(userId);
    if (!vs?.channel_id) {
        showToast?.(`${displayName} is not currently in a tracked voice channel.`, "info");
        return;
    }
    const channelId = String(vs.channel_id);
    const ch = ChannelStore.getChannel(channelId);
    const guild = vs.guild_id ? GuildStore.getGuild(String(vs.guild_id)) : undefined;
    const occupants = VoiceStateStore.getVoiceStatesForChannel(channelId);
    const occupantNames = occupants
        .slice(0, 13)
        .map(o => {
            const uid = String(o?.user_id ?? o?.id ?? "");
            const u = uid ? UserStore.getUser(uid) : undefined;
            return u?.global_name || u?.username || uid;
        })
        .filter(Boolean);
    const overflow = occupants.length > 13 ? ` +${occupants.length - 13} more` : "";
    const flags: string[] = [];
    if (vs.self_mute || vs.mute) flags.push("Muted");
    if (vs.self_deaf || vs.deaf) flags.push("Deafened");
    if (vs.self_stream) flags.push("Streaming");
    if (vs.self_video) flags.push("Camera On");
    const chName = ch?.name || channelId;
    const lines = [
        `Channel: ${chName}${guild?.name ? ` (${guild.name})` : ""}`,
        `Participants (${occupants.length}): ${occupantNames.length ? `${occupantNames.join(", ")}${overflow}` : occupants.length}`,
        ...(flags.length ? [`Status: ${flags.join(", ")}`] : []),
    ];
    confirmAction({
        title: `${displayName} — Voice Channel`,
        body: lines.join("\n"),
        confirmText: "Join Voice Channel",
        onConfirm() {
            if (ch && ch.type !== 1 && ch.type !== 3 && !PermissionStore.can(PermissionsBits.CONNECT, ch)) {
                showToast?.("You cannot join the user's Voice Channel", "critical");
                return;
            }
            const myId = UserStore.getCurrentUser()?.id;
            const myVs = myId ? VoiceStateStore.getVoiceStateForUser(myId) : undefined;
            sendGatewayPayload(4, {
                guild_id: vs.guild_id ?? null,
                channel_id: channelId,
                self_mute: Boolean(myVs?.self_mute),
                self_deaf: Boolean(myVs?.self_deaf),
            });
            showToast?.(`Joining ${chName}…`, "success");
        },
    });
}

const MAX_TRACKED_USERS = 200;

const lastMemberLog = new Map<string, string>();
function memberLog(userId: string, reason: string): void {
    if (lastMemberLog.get(userId) === reason) return;
    lastMemberLog.set(userId, reason);
    console.log(`UserVoiceShow: member list user=${userId} -> ${reason}`);
}

let running = false;
const userDisposers = new Map<string, (() => void)[]>();

function clearUserVoice(userId: string): void {
    const disposers = userDisposers.get(userId);
    if (!disposers) return;
    for (const dispose of disposers) dispose();
    userDisposers.delete(userId);
}

function clearAllUserVoice(): void {
    for (const disposers of userDisposers.values()) {
        for (const dispose of disposers) dispose();
    }
    userDisposers.clear();
}

function syncUserVoice(userId: string, channelId: string | null | undefined): void {
    clearUserVoice(userId);
    console.log(`UserVoiceShow: sync user=${userId} channel=${channelId ?? "none"} running=${running}`);
    if (!running || !userId || !channelId) return;
    if (!settings.store.showInMessages && !settings.store.showInUserProfileModal) {
        console.log("UserVoiceShow: both message/profile settings are off, nothing to register");
        return;
    }

    while (userDisposers.size >= MAX_TRACKED_USERS) {
        const oldest = userDisposers.keys().next().value;
        if (!oldest) break;
        clearUserVoice(oldest);
    }

    const ch = ChannelStore.getChannel(channelId);
    if (ch && ch.type !== 1 && ch.type !== 3 && !PermissionStore.can(PermissionsBits.VIEW_CHANNEL, ch) && !Settings.plugins.ShowHiddenChannels?.enabled) {
        console.log(`UserVoiceShow: cannot view channel ${channelId}, skipping`);
        return;
    }
    const chName = ch?.name ? `#${ch.name}` : "a voice channel";
    const meta: KMCord.UiSlotMeta = {
        icon: "icons/VoiceNormal.svg",
        label: "Voice Channel",
        tooltip: `In voice: ${chName}`,
        iconOnly: true,
        userId,
        authorId: userId,
        onClick(event) {
            void handleVoiceIndicatorClick({ ...event, userId: event.userId || userId });
        },
    };

    const disposers: (() => void)[] = [];
    if (settings.store.showInMessages) {
        disposers.push(addMessageDecoration(`user-voice-show-msg-${userId}`, meta, userId));
    }
    if (settings.store.showInUserProfileModal) {
        disposers.push(
            addProfileSection(
                `user-voice-show-profile-${userId}`,
                {
                    ...meta,
                    label: `In Voice: ${chName}`,
                    iconOnly: false,
                },
                userId,
            ),
        );
    }
    if (disposers.length) {
        userDisposers.set(userId, disposers);
    }
    console.log(`UserVoiceShow: registered ${disposers.length} indicator(s) for user=${userId}`);
}

function hydrateGuildVoiceStates(guild: Record<string, any> | undefined): void {
    if (!running || !guild || !Array.isArray(guild.voice_states)) return;
    for (const vs of guild.voice_states) {
        if (vs?.user_id != null && vs?.channel_id != null && String(vs.channel_id)) {
            syncUserVoice(String(vs.user_id), String(vs.channel_id));
        }
    }
}

function hydrateAllVoiceStates(clearFirst = true): void {
    if (clearFirst) clearAllUserVoice();
    if (!running) return;
    const allVoiceStates = (VoiceStateStore as { voiceStates?: () => Record<string, any>[] }).voiceStates?.();
    if (Array.isArray(allVoiceStates)) {
        for (const vs of allVoiceStates) {
            if (vs?.user_id != null && vs?.channel_id != null && String(vs.channel_id)) {
                syncUserVoice(String(vs.user_id), String(vs.channel_id));
            }
        }
    }
    for (const g of GuildStore.getGuilds()) {
        hydrateGuildVoiceStates(g);
    }
    for (const ch of ChannelStore.getChannels()) {
        if (typeof ch?.id !== "string") continue;
        const t = Number(ch.type);
        if (t !== 2 && t !== 13) continue;
        for (const vs of VoiceStateStore.getVoiceStatesForChannel(ch.id)) {
            const uid = String(vs?.user_id ?? vs?.id ?? "");
            if (uid && !userDisposers.has(uid)) {
                syncUserVoice(uid, ch.id);
            }
        }
    }
}

definePlugin({
    name: "UserVoiceShow",
    description: "Shows an indicator when a user is in a Voice Channel",
    tags: ["Voice", "Appearance", "Friends"],
    authors: [Devs.Nuckyz, Devs.LordElias, KMCordDevs.omaw],
    isVencord: true,
    settings,

    start() {
        running = true;
        hydrateAllVoiceStates();
        console.log(`UserVoiceShow: started, tracking ${userDisposers.size} user(s) in voice`);
    },

    stop() {
        running = false;
        clearAllUserVoice();
    },

    renderMemberListDecorator({ user }) {
        if (!settings.store.showInMemberList || !user) return null;
        const vs = VoiceStateStore.getVoiceStateForUser(user.id);
        const channel = vs?.channel_id ? ChannelStore.getChannel(vs.channel_id) : undefined;
        if (!vs || !channel) {
            memberLog(user.id, vs ? `channel ${vs.channel_id} not found` : "no voice state");
            return null;
        }
        memberLog(user.id, `in voice ${vs.channel_id}`);
        if (channel.type !== 1 && channel.type !== 3 && !PermissionStore.can(PermissionsBits.VIEW_CHANNEL, channel) && !Settings.plugins.ShowHiddenChannels?.enabled) return null;
        return {
            icon: vs.deaf || vs.self_deaf ? "icons/HeadphonesSlash.svg" : vs.mute || vs.self_mute ? "icons/MicrophoneSlash.svg" : "icons/VoiceNormal.svg",
            tooltip: channel.name ? `In voice: #${channel.name}` : "In voice",
            onClick: () => void openChannel?.(channel.id, channel.guild_id),
        };
    },

    gateway: {
        READY(data: { guilds?: Record<string, any>[] }) {
            clearAllUserVoice();
            if (Array.isArray(data?.guilds)) {
                for (const g of data.guilds) hydrateGuildVoiceStates(g);
            }
            hydrateAllVoiceStates(false);
        },
        READY_SUPPLEMENTAL(data: { guilds?: Record<string, any>[] }) {
            if (Array.isArray(data?.guilds)) {
                for (const g of data.guilds) hydrateGuildVoiceStates(g);
            }
            hydrateAllVoiceStates(false);
        },
        GUILD_CREATE(guild: Record<string, any>) {
            hydrateGuildVoiceStates(guild);
        },
        VOICE_STATE_UPDATE(vs: { user_id?: string | number; channel_id?: string | number | null }) {
            const uid = vs?.user_id != null ? String(vs.user_id) : "";
            console.log(`UserVoiceShow: VOICE_STATE_UPDATE uid=${uid} channel=${vs?.channel_id ?? "none"} (raw user_id type ${typeof vs?.user_id})`);
            if (!uid) return;
            syncUserVoice(uid, vs.channel_id != null ? String(vs.channel_id) : null);
            refreshMemberListDecorators(uid);
        },
    },
});
