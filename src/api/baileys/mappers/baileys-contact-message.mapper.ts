import { ChatContactMessage } from "@mosconautas/chat";
import { IMapperEntityConverter } from "@mosconautas/data";
import { proto } from "@whiskeysockets/baileys";

export class BaileysContactMessageMapper
    implements IMapperEntityConverter<ChatContactMessage, proto.Message.IContactMessage>
{
    public toEntity(contact: proto.Message.IContactMessage): ChatContactMessage {
        return new ChatContactMessage({
            name: contact.displayName!,
            vcard: contact.vcard!,
        });
    }
}
