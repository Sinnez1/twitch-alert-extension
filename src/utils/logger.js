export class Logger {
    static DEBUG = true;

    constructor(name) {
        this.name = name;
    }

    timestamp() {
        return new Date().toLocaleTimeString();
    }

    format(level) {
        return `[${this.timestamp()}] [${level}] [${this.name}]`;
    }

    info(...args) {
        if (!Logger.DEBUG) return;
        console.log(this.format("INFO"), ...args);
    }

    warn(...args) {
        if (!Logger.DEBUG) return;
        console.warn(this.format("WARN"), ...args);
    }

    error(...args) {
        console.error(this.format("ERROR"), ...args);
    }
}
