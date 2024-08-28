import {
    ChatContactMessage,
    ChatInteractiveMessage,
    ChatLocationMessage,
    ChatMessage,
    ChatMessageBody,
    IChatting,
    IChattingSender,
} from "@mosconautas/chat";
import { IMapperEntityConverter } from "@mosconautas/data";
import { DomainException } from "@mosconautas/error";
import { generateWAMessageFromContent, jidEncode, proto } from "@whiskeysockets/baileys";
import { isJid, WhatsappClient } from "./facade";

export class BaileysSender implements IChattingSender {
    constructor(
        private readonly _chatting: IChatting<WhatsappClient>,
        private readonly _messageMapper: IMapperEntityConverter<ChatMessage, Partial<proto.IWebMessageInfo>>
    ) {}

    public async sendMessage(userId: string, body: ChatMessageBody): Promise<ChatMessage> {
        try {
            switch (true) {
                case !!body.text:
                    return await this.sendText(userId, body.text);
                case !!body.contacts && body.contacts.length > 0:
                    return await this.sendContact(userId, body.contacts);
                case !!body.location:
                    return await this.sendLocation(userId, body.location);
                case !!body.interactive:
                    return await this.sendButtons(userId, body.interactive);
                default:
                    throw new DomainException("whatsapps/baileys-sender", "Message body is invalid");
            }
        } catch (error: any) {
            return new ChatMessage({
                type: "error",
                error: error,
            });
        }
    }

    public async sendText(userId: string, text: string): Promise<ChatMessage> {
        const jid = isJid(userId) ? userId : jidEncode(userId, "s.whatsapp.net");

        return await this._chatting.client
            .sendMessage(jid, { text: text })
            .then((info) => this._messageMapper.toEntity(info!, { type: "sended" }))
            .catch((error) => new ChatMessage({ type: "error", error: error }));
    }

    public async sendLocation(userId: string, location: ChatLocationMessage): Promise<ChatMessage> {
        const jid = isJid(userId) ? userId : jidEncode(userId, "s.whatsapp.net");

        return await this._chatting.client
            .sendMessage(jid, {
                location: {
                    url: location.url?.toString(),
                    name: location.name,
                    address: location.address,
                    degreesLatitude: location.latitude,
                    degreesLongitude: location.longitude,
                },
            })
            .then((info) => this._messageMapper.toEntity(info!, { type: "sended" }))
            .catch((error) => new ChatMessage({ type: "error", error: error }));
    }

    public async sendContact(userId: string, contact: ChatContactMessage | ChatContactMessage[]): Promise<ChatMessage> {
        const jid = isJid(userId) ? userId : jidEncode(userId, "s.whatsapp.net");
        const contacts = Array.isArray(contact) ? contact : [contact];

        return await this._chatting.client
            .sendMessage(jid, {
                contacts: {
                    contacts: contacts.map((contact) => ({
                        vcard: contact.vcard,
                        displayName: contact.name,
                    })),
                },
            })
            .then((info) => this._messageMapper.toEntity(info!, { type: "sended" }))
            .catch((error) => new ChatMessage({ type: "error", error: error }));
    }

    public async sendButtons(userId: string, interactive: ChatInteractiveMessage) {
        console.log(userId, interactive);
        const jid = isJid(userId) ? userId : jidEncode(userId, "s.whatsapp.net");

        const message = proto.Message.create({
            viewOnceMessage: {
                message: {
                    messageContextInfo: {
                        deviceListMetadata: {},
                        deviceListMetadataVersion: 2,
                    },
                    interactiveMessage: proto.Message.InteractiveMessage.create({
                        body: { text: interactive.body },
                        // footer: { text: interactive.footer },
                        // header: { title: interactive.title },
                        nativeFlowMessage: {
                            buttons: interactive.buttons.map((button) => ({
                                name: button.type,
                                buttonParamsJson: JSON.stringify({
                                    id: button.id,
                                    display_text: button.text,
                                }),
                            })),
                        },
                    }),
                },
            },
        });
        const preparedMessage = generateWAMessageFromContent(jid, message, { userJid: jid });

        return await this._chatting.client
            .relayMessage(jid, preparedMessage.message!, { messageId: preparedMessage.key.id! })
            .then(() => this._messageMapper.toEntity(preparedMessage, { type: "sended" }))
            .catch((error) => new ChatMessage({ type: "error", error: error }));
    }

    public async sendListMenu(userId: string, list: any) {
        const jid = isJid(userId) ? userId : jidEncode(userId, "s.whatsapp.net");
        const message = proto.Message.create({
            viewOnceMessage: {
                message: {
                    listMessage: {
                        buttonText: "Button",
                        listType: proto.Message.ListMessage.ListType.SINGLE_SELECT,
                        title: "Title",
                        sections: [
                            {
                                title: "Title",
                                rows: [
                                    { rowId: "id-1", title: "Title" },
                                    { rowId: "id-2", title: "Title" },
                                ],
                            },
                        ],
                    },
                },
            },
        });
        const preparedMessage = generateWAMessageFromContent(jid, message, { userJid: jid });

        return await this._chatting.client
            .relayMessage(jid, preparedMessage.message!, { messageId: preparedMessage.key.id! })
            .then(() => this._messageMapper.toEntity(preparedMessage, { type: "sended" }))
            .catch((error) => new ChatMessage({ type: "error", error: error }));
    }
}
