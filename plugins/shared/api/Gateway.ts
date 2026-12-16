export const addGatewayListener = kmcord.gateway.on.bind(kmcord.gateway);
export const addGatewayInterceptor = kmcord.gateway.before.bind(kmcord.gateway);
export const addGatewaySendInterceptor = kmcord.gateway.beforeSend.bind(kmcord.gateway);
export const addGatewaySendListener = kmcord.gateway.onSend.bind(kmcord.gateway);
export const sendGatewayPayload = kmcord.gateway.send.bind(kmcord.gateway);
export const dispatchGatewayEvent = kmcord.gateway.dispatch.bind(kmcord.gateway);
