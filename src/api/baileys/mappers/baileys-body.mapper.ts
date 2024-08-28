import { ChatContactMessage, ChatInteractiveMessage, ChatLocationMessage, ChatMessageBody } from "@mosconautas/chat";
import { IMapperEntityConverter } from "@mosconautas/data";
import { proto } from "@whiskeysockets/baileys";

export class BaileysBodyMessageMapper implements IMapperEntityConverter<ChatMessageBody, proto.IMessage> {
    constructor(
        private readonly _contactMessageMapper: IMapperEntityConverter<
            ChatContactMessage,
            proto.Message.IContactMessage
        >,
        private readonly _locationMessageMapper: IMapperEntityConverter<
            ChatLocationMessage,
            proto.Message.ILocationMessage
        >,
        private readonly _interactiveMessageMapper: IMapperEntityConverter<
            ChatInteractiveMessage,
            proto.Message.IInteractiveMessage
        >
    ) {}

    public async toEntity(schema: proto.Message): Promise<ChatMessageBody> {
        const message = schema.viewOnceMessage?.message ?? schema;
        const params: ChatMessageBody.Params = {
            text: null,
            contacts: [],
            location: null,
            interactive: null,
        };

        if (message.contactMessage) {
            params.contacts!.push(await this._contactMessageMapper.toEntity(message.contactMessage));
        }

        if (message.contactsArrayMessage) {
            for (const contact of message.contactsArrayMessage.contacts ?? []) {
                params.contacts!.push(await this._contactMessageMapper.toEntity(contact));
            }
        }

        if (message.locationMessage) {
            params.location = await this._locationMessageMapper.toEntity(message.locationMessage);
        }

        if (message.interactiveMessage) {
            params.interactive = await this._interactiveMessageMapper.toEntity(message.interactiveMessage);
        }

        if (message.conversation) {
            params.text = message.conversation;
        }

        if (message.extendedTextMessage) {
            params.text = message.extendedTextMessage.text!;
        }

        return new ChatMessageBody(params);
    }
}
