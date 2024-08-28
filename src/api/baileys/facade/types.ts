import makeWASocket, { BaileysEventMap } from "@whiskeysockets/baileys";

export type WhatsappClient = ReturnType<typeof makeWASocket>;
export type BaileysEventCallback<K extends keyof BaileysEventMap> = (arg: BaileysEventMap[K]) => void;
