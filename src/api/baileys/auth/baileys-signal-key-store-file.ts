import { IFileSystem } from "@mosconautas/io";
import { BufferJSON, proto, SignalDataSet, SignalDataTypeMap, SignalKeyStore } from "@whiskeysockets/baileys";
import AsyncLock from "async-lock";
import { join } from "path";

export class BaileysSignalKeyStoreFile implements SignalKeyStore {
    constructor(
        private readonly _fs: IFileSystem,
        private readonly _filelock: AsyncLock,
        private readonly _directory: string
    ) {}

    public async get<T extends keyof SignalDataTypeMap>(
        type: T,
        ids: string[]
    ): Promise<{ [id: string]: SignalDataTypeMap[T] }> {
        const data: { [_: string]: SignalDataTypeMap[typeof type] } = {};

        await Promise.all(
            ids.map(async (id) => {
                const value: any = await this._read(`${type}-${id}.json`);

                if (type === "app-state-sync-key" && value) {
                    data[id] = proto.Message.AppStateSyncKeyData.fromObject(value) as any;
                } else {
                    data[id] = value;
                }
            })
        );

        return data;
    }

    public async set(dataset: SignalDataSet): Promise<void> {
        const tasks: Promise<void>[] = [];
        for (const key in dataset) {
            const category = Reflect.get(dataset, key);

            for (const id in category) {
                const file = `${key}-${id}.json`;
                const value = Reflect.get(category, id);

                tasks.push(value ? this._write(file, value) : this._delete(file));
            }
        }

        await Promise.all(tasks);
    }

    public clear(): void | Promise<void> {}

    protected async _read(file: string) {
        try {
            const data = await this._filelock.acquire(this._resolvePath(file), () =>
                this._fs.read(this._resolvePath(file)).then((b) => b.toString("utf-8"))
            );

            return JSON.parse(data, BufferJSON.reviver);
        } catch (error) {
            return null;
        }
    }

    protected async _write(file: string, data: any) {
        await this._fs.mkdir(this._directory);

        return this._filelock.acquire(this._resolvePath(file), () =>
            this._fs.write(this._resolvePath(file), JSON.stringify(data, BufferJSON.replacer))
        );
    }

    protected async _delete(file: string) {
        return this._filelock.acquire(this._resolvePath(file), () => this._fs.delete(this._resolvePath(file)));
    }

    protected _resolvePath(file: string) {
        return join(this._directory, file?.replace(/\//g, "__")?.replace(/:/g, "-"));
    }
}
