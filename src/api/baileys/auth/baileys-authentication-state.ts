import { IRepository } from "@mosconautas/database";
import { NodeFiseSystem } from "@mosconautas/io";
import {
    AuthenticationCreds,
    AuthenticationState,
    BufferJSON,
    initAuthCreds,
    jidEncode,
    SignalKeyStore,
} from "@whiskeysockets/baileys";
import AsyncLock from "async-lock";
import { join } from "path";
import { isJid } from "../facade";
import { BaileysSignalKeyStoreFile } from "./baileys-signal-key-store-file";

export class BaileysAuthenticationState implements AuthenticationState {
    public creds: AuthenticationCreds;
    public readonly keys: SignalKeyStore;
    public readonly identifier: string;

    private _status: "connected" | "disconnected" = "disconnected";
    public get status() {
        return this._status;
    }

    constructor(identifier: string, private readonly _repository: IRepository<any>) {
        this.identifier = isJid(identifier) ? identifier : jidEncode(identifier, "s.whatsapp.net");
        this.keys = new BaileysSignalKeyStoreFile(
            NodeFiseSystem.instance,
            new AsyncLock({ maxPending: Infinity }),
            join(process.cwd(), "auth_info_baileys", this.identifier)
        );

        this.creds = initAuthCreds();
    }

    public async initialize() {
        const reference = await this._repository.findOne({ where: [["id", "=", this.identifier]] });

        if (reference?.credentials) {
            this.creds = JSON.parse(reference.credentials, BufferJSON.reviver);
        }
    }

    public async connect() {
        this._status = "connected";
        await this.update();
    }

    public async disconnect() {
        this._status = "disconnected";
        await this.update();
    }

    public async reset() {
        this.creds = initAuthCreds();
        await this.update();
    }

    public async update() {
        await this._repository.save({
            id: this.identifier,
            status: this._status,
            credentials: JSON.stringify(this.creds, BufferJSON.replacer),
        });
    }
}
