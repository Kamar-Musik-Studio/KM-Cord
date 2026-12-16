import { BadgePosition, BadgeRarity } from "@api/Badges";
import { type Dev, Devs, KMCordDevs } from "@utils/constants";
import definePlugin from "@utils/types";

const badgeIds = (devs: Dev[]) => new Set(devs.filter(dev => dev.id !== "0" && dev.badge !== false).map(dev => dev.id));

const vencordContributors = badgeIds(Object.values(Devs));
const kmcordContributors = badgeIds([...Object.values(KMCordDevs), ...Object.values<Dev>(Devs).filter(dev => dev.kmcord)]);

definePlugin({
    name: "ContributorBadges",
    description: "Adds the KM-Cord and Vencord contributor badges.",
    authors: [Devs.thororen],
    required: true,
    userProfileBadges: [
        {
            id: "vencord_contributor_badge",
            description: "Vencord Contributor",
            infoLabel: "Vencord",
            rarity: BadgeRarity.MYTHIC,
            iconSrc: "https://cdn.discordapp.com/emojis/1562267648857997356.webp?size=128",
            largeIconSrc: "https://cdn.discordapp.com/emojis/1562267648857997356.webp?size=512",
            position: BadgePosition.START,
            shouldShow: ({ userId }) => vencordContributors.has(userId),
        },
        {
            id: "kmcord_contributor_badge",
            description: "KM-Cord Contributor",
            infoLabel: "KM-Cord",
            rarity: BadgeRarity.MYTHIC,
            iconSrc: "https://cdn.discordapp.com/emojis/1563740725726683167.webp?size=128",
            largeIconSrc: "https://cdn.discordapp.com/emojis/1563740725726683167.webp?size=512",
            position: BadgePosition.START,
            shouldShow: ({ userId }) => kmcordContributors.has(userId),
        },
    ],
});
