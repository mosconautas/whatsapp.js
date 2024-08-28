import { ChatLocationMessage } from "@mosconautas/chat";
import { IMapperEntityConverter } from "@mosconautas/data";
import { proto } from "@whiskeysockets/baileys";

export class BaileysLocationMessageMapper
    implements IMapperEntityConverter<ChatLocationMessage, proto.Message.ILocationMessage>
{
    public toEntity(location: proto.Message.ILocationMessage): ChatLocationMessage {
        return new ChatLocationMessage({
            url: location.url,
            name: location.name,
            address: location.address,
            latitude: location.degreesLatitude!,
            longitude: location.degreesLongitude!,
        });
    }
}
