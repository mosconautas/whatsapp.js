import { ChatMessage, IChatting, IChattingListener } from "@mosconautas/chat";
import { IMapperEntityConverter } from "@mosconautas/data";
import { IDisposable } from "@mosconautas/disposable";
import { proto } from "@whiskeysockets/baileys";
import { BaileysEventCallback, WhatsappClient } from "./facade";

export class BaileysListener implements IChattingListener {
    constructor(
        private readonly _chatting: IChatting<WhatsappClient>,
        private readonly _messageMapper: IMapperEntityConverter<ChatMessage, Partial<proto.IWebMessageInfo>>
    ) {}

    public onMessage(fn: (message: ChatMessage) => void): IDisposable {
        const callback: BaileysEventCallback<"messages.upsert"> = async ({ type, messages }) => {
            if (type !== "notify") {
                return;
            }

            for (const message of messages) {
                fn(
                    await this._messageMapper.toEntity(message, {
                        type: "added",
                        user: {
                            name: this._chatting.client.user?.name,
                            identifier: this._chatting.client.user?.id,
                            pictureUrl: this._chatting.client.user?.imgUrl,
                        },
                    })
                );
            }
        };

        this._chatting.client.ev.on("messages.upsert", callback);

        return {
            dispose: () => this._chatting.client.ev.off("messages.upsert", callback),
        };
    }

    public onMessageUpdate(fn: (message: ChatMessage) => void): IDisposable {
        const callback: BaileysEventCallback<"messages.update"> = async (messages) => {
            for (const message of messages) {
                fn(
                    await this._messageMapper.toEntity(message, {
                        type: "updated",
                        user: {
                            name: this._chatting.client.user?.name,
                            identifier: this._chatting.client.user?.id,
                            pictureUrl: this._chatting.client.user?.imgUrl,
                        },
                    })
                );
            }
        };

        this._chatting.client.ev.on("messages.update", callback);

        return {
            dispose: () => this._chatting.client.ev.off("messages.update", callback),
        };
    }

    public onMessageDelete(fn: (message: ChatMessage) => void): IDisposable {
        const callback: BaileysEventCallback<"messages.delete"> = async (message) => {
            if ("keys" in message) {
                for (const key of message.keys) {
                    fn(
                        await this._messageMapper.toEntity(
                            { key: key },
                            {
                                type: "deleted",
                                user: {
                                    name: this._chatting.client.user?.name,
                                    identifier: this._chatting.client.user?.id,
                                    pictureUrl: this._chatting.client.user?.imgUrl,
                                },
                            }
                        )
                    );
                }
            }
        };

        this._chatting.client.ev.on("messages.delete", callback);

        return {
            dispose: () => this._chatting.client.ev.off("messages.delete", callback),
        };
    }
}
