import { ChatMessage, ChatMessageBody } from "@mosconautas/chat";
import { IMapperEntityConverter } from "@mosconautas/data";
import { proto } from "@whiskeysockets/baileys";
import { jid } from "../facade";

export class BaileysMessageMapper implements IMapperEntityConverter<ChatMessage, proto.WebMessageInfo> {
    constructor(private readonly _bodyMessageMapper: IMapperEntityConverter<ChatMessageBody, proto.IMessage>) {}

    public async toEntity(
        schema: proto.WebMessageInfo,
        context: {
            type: ChatMessage.Type;
            user: {
                name: string;
                identifier: string;
            };
        }
    ): Promise<ChatMessage> {
        return new ChatMessage({
            id: schema.key.id!,
            to: this._resolveTo(schema, context.user),
            from: this._resolveFrom(schema, context.user),
            type: context.type,
            fromMe: schema.key.fromMe!,
            broadcast: schema.broadcast,
            isGroupMsg: !!schema.key.participant,
            body: schema.message ? await this._bodyMessageMapper.toEntity(schema.message) : null,
        });
    }

    protected _resolveTo(schema: proto.WebMessageInfo, user: ChatMessage.User) {
        if (schema.key.participant && schema.key.remoteJid) {
            return jid(schema.key.remoteJid, {
                name: schema.pushName,
            });
        }

        if (schema.key.fromMe && schema.key.remoteJid) {
            return jid(schema.key.remoteJid, {
                name: user.name,
                pictureUrl: user.pictureUrl,
            });
        }

        return jid(user.identifier, {
            name: user.name,
            pictureUrl: user.pictureUrl,
        });
    }

    protected _resolveFrom(schema: proto.WebMessageInfo, user: ChatMessage.User) {
        if (schema.key.participant) {
            return jid(schema.key.participant, { name: schema.pushName });
        }

        if (schema.key.fromMe) {
            return jid(user.identifier, {
                name: user.name,
                pictureUrl: user.pictureUrl,
            });
        }

        return jid(schema.key.remoteJid!, { name: schema.pushName });
    }
}
