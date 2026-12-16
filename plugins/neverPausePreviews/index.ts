import { KMCordDevs } from "@utils/constants";
import definePlugin from "@utils/types";

definePlugin({
    name: "NeverPausePreviews",
    description: "Prevents in-call/PiP previews (screenshare, streams, etc) from pausing even if the client loses focus",
    tags: ["Media"],
    authors: [KMCordDevs.vappstar],
});
