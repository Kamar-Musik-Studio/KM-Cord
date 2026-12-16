export const getUserSetting = kmcord.userSettings.get.bind(kmcord.userSettings);
export const getUserSettings = kmcord.userSettings.getAll.bind(kmcord.userSettings);
export const getUserSettingsProto = kmcord.userSettings.getProto.bind(kmcord.userSettings);
export const updateUserSettings = kmcord.userSettings.update.bind(kmcord.userSettings);
export const onUserSettingsChange = kmcord.userSettings.onChange.bind(kmcord.userSettings);
