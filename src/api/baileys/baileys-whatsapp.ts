import { Boom } from "@hapi/boom";
import { IChatting } from "@mosconautas/chat";
import { IDisposable } from "@mosconautas/disposable";
import makeWASocket, {
    DisconnectReason,
    fetchLatestBaileysVersion,
    jidDecode,
    makeCacheableSignalKeyStore,
} from "@whiskeysockets/baileys";
import logger from "@whiskeysockets/baileys/lib/Utils/logger";
import { BaileysAuthenticationState } from "./auth";
import { isJid, WhatsappClient } from "./facade";

export class BaileysWhatsapp implements IChatting<WhatsappClient> {
    private _disposable: IDisposable | null = null;

    public declare client: WhatsappClient;

    constructor(private readonly _auth: BaileysAuthenticationState) {}

    public normalize(identifier: string): string {
        return isJid(identifier) ? jidDecode(identifier)?.user ?? identifier : identifier;
    }

    public async initialize(onInit: BaileysWhatsapp.OnInit) {
        await this._auth.initialize().then(() => this._initialize(onInit));
    }

    protected async _initialize(onInit: BaileysWhatsapp.OnInit) {
        const { version } = await fetchLatestBaileysVersion();

        this.client = makeWASocket({
            logger: logger,
            version: version,
            printQRInTerminal: true,
            generateHighQualityLinkPreview: true,
            auth: {
                creds: this._auth.creds,
                keys: makeCacheableSignalKeyStore(this._auth.keys, logger),
            },
        });

        this.client.ev.on("creds.update", () => this._auth.update());
        this.client.ev.on("connection.update", async (event) => {
            const { connection, lastDisconnect } = event;
            if (connection === "close") {
                if ((lastDisconnect?.error as Boom)?.output?.statusCode !== DisconnectReason.loggedOut) {
                    if (this._disposable) {
                        await this._disposable.dispose();
                    }

                    await this._auth.disconnect().then(() => {
                        this._initialize(onInit);
                    });
                } else {
                    this._auth.reset().then(() => {
                        this._initialize(onInit);
                    });
                }
            }

            if (connection === "open") {
                await this._auth.connect().then(async () => {
                    const disposable = await onInit(this);
                    if (disposable) {
                        this._disposable = disposable;
                    }
                });
            }

            console.log("connection update", event);
        });

        const signals = ["SIGINT", "SIGTERM", "SIGHUP", "SIGBREAK"];
        for (const signal of signals) {
            process.on(signal, async () => {
                await this._auth.disconnect().then(() => {
                    process.exit();
                });
            });
        }
    }
}

export namespace BaileysWhatsapp {
    export type OnInit = (whatsapp: BaileysWhatsapp) => void | IDisposable | Promise<void | IDisposable>;
}
