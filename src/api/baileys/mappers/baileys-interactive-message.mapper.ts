import { ChatInteractiveMessage } from "@mosconautas/chat";
import { ChatButtonMessage } from "@mosconautas/chat/src/messages/button-message";
import { IMapperEntityConverter } from "@mosconautas/data";
import { proto } from "@whiskeysockets/baileys";

export class BaileysInteractiveMessageMapper
    implements IMapperEntityConverter<ChatInteractiveMessage, proto.Message.IInteractiveMessage>
{
    constructor(
        private readonly _buttonMessageMapper: IMapperEntityConverter<
            ChatButtonMessage,
            proto.Message.InteractiveMessage.NativeFlowMessage.INativeFlowButton
        >
    ) {}

    public async toEntity(schema: proto.Message.InteractiveMessage): Promise<ChatInteractiveMessage> {
        const button =
            schema.nativeFlowMessage?.buttons?.map((button) => this._buttonMessageMapper.toEntity(button)) ?? [];

        return new ChatInteractiveMessage({
            body: schema.body?.text,
            title: schema.header?.title,
            footer: schema.footer?.text,
            buttons: await Promise.all(button),
        });
    }
}
