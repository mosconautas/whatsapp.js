import { ChatButtonMessage } from "@mosconautas/chat/src/messages/button-message";
import { IMapperEntityConverter } from "@mosconautas/data";
import { proto } from "@whiskeysockets/baileys";

export class BaileysButtonMessageMapper
    implements
        IMapperEntityConverter<ChatButtonMessage, proto.Message.InteractiveMessage.NativeFlowMessage.NativeFlowButton>
{
    public async toEntity(
        schema: proto.Message.InteractiveMessage.NativeFlowMessage.NativeFlowButton
    ): Promise<ChatButtonMessage> {
        const json = JSON.parse(schema.buttonParamsJson);

        return new ChatButtonMessage({
            id: json.id,
            text: json.display_text,
            type: schema.name as any,
        });
    }
}
