import { ChatMessage } from "@mosconautas/chat";
import {
    isJidBroadcast,
    isJidGroup,
    isJidNewsletter,
    isJidStatusBroadcast,
    isJidUser,
    jidDecode,
} from "@whiskeysockets/baileys";
export * from "./types";

export function jid(identifier: string, params?: Partial<ChatMessage.User>): ChatMessage.User {
    const phoneNumber = isJid(identifier) ? jidDecode(identifier)!.user : identifier;

    return Object.assign({ name: phoneNumber }, params, {
        identifier: identifier,
        phoneNumber: phoneNumber,
    });
}

export function isJid(id: string) {
    return isJidUser(id) || isJidGroup(id) || isJidBroadcast(id) || isJidNewsletter(id) || isJidStatusBroadcast(id);
}
