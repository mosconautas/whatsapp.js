import {
    IChatting,
    IChattingFactory,
    IChattingListener,
    IChattingListenerFactory,
    IChattingSender,
    IChattingSenderFactory,
} from "@mosconautas/chat";
import { IRepository } from "@mosconautas/database";
import { BaileysAuthenticationState } from "./auth";
import { BaileysListener } from "./baileys-listener";
import { BaileysSender } from "./baileys-sender";
import { BaileysWhatsapp } from "./baileys-whatsapp";
import { WhatsappClient } from "./facade";
import {
    BaileysBodyMessageMapper,
    BaileysButtonMessageMapper,
    BaileysContactMessageMapper,
    BaileysInteractiveMessageMapper,
    BaileysLocationMessageMapper,
    BaileysMessageMapper,
} from "./mappers";

export class BaileysChattingFactory implements IChattingFactory<WhatsappClient> {
    constructor(private readonly _repository: IRepository<any>) {}

    public chat(identifier: string): IChatting<WhatsappClient> {
        return new BaileysWhatsapp(new BaileysAuthenticationState(identifier, this._repository));
    }
}

export class BaileysChattingSenderFactory implements IChattingSenderFactory<WhatsappClient> {
    public sender(chat: IChatting<WhatsappClient>): IChattingSender {
        return new BaileysSender(chat, makeBaileysMessageMapper());
    }
}

export class BaileysChattingListenerFactory implements IChattingListenerFactory<WhatsappClient> {
    public listener(chat: IChatting<WhatsappClient>): IChattingListener {
        return new BaileysListener(chat, makeBaileysMessageMapper());
    }
}

function makeBaileysMessageMapper() {
    return new BaileysMessageMapper(
        new BaileysBodyMessageMapper(
            new BaileysContactMessageMapper(),
            new BaileysLocationMessageMapper(),
            new BaileysInteractiveMessageMapper(new BaileysButtonMessageMapper())
        )
    );
}
