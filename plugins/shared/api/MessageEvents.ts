export const addMessagePreSendListener = kmcord.messages.onBeforeSend.bind(kmcord.messages);
export const addMessagePreEditListener = kmcord.messages.onBeforeEdit.bind(kmcord.messages);
