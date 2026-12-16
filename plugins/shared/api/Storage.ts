export const get = kmcord.storage.get.bind(kmcord.storage);
export const set = kmcord.storage.set.bind(kmcord.storage);
const _delete = kmcord.storage.delete.bind(kmcord.storage);
export { _delete as delete };
