import { watchFile } from 'fs';
import type { IncomingMessage, ServerResponse } from 'http';

const PATH: string = '/live-reload';

/**
 * Browser-side half: reloads the page once the server reports another version than
 * the one the page was rendered with. Serialised into the page with toString().
 */
function client(path: string, version: string): void {
    const source: EventSource = new EventSource(path);
    source.onmessage = event => { if (event.data !== version) location.reload(); };
    source.onerror = () => {
        // The server is restarting, or stopped on a syntax error: keep trying.
        source.close();
        setTimeout(() => client(path, version), 300);
    };
}

export interface LiveReload {
    /** The script tag to include in the page. */
    script(): string;

    /** Answers the page's event stream. Returns whether the request was handled. */
    handle(req: IncomingMessage, res: ServerResponse): boolean;
}

/**
 * Keeps open pages up to date during development. A restart by `bun --watch` gives
 * a new version, and so does a change to one of the data files, which are read on
 * every request and so need no restart.
 * @param dataFiles - Files or folders outside the module graph to watch. A folder
 * only reports files being added or removed.
 */
export function createLiveReload(dataFiles: string[]): LiveReload {
    const clients: Set<ServerResponse> = new Set();
    let version: string = String(Date.now());

    for (const file of dataFiles) {
        watchFile(file, { interval: 300 }, () => {
            version = String(Date.now());
            for (const res of clients) res.write(`data: ${version}\n\n`);
        });
    }

    return {
        script: (): string => `<script>${client}client("${PATH}", "${version}");</script>`,

        handle(req: IncomingMessage, res: ServerResponse): boolean {
            if (req.url !== PATH) return false;
            res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' });
            res.write(`data: ${version}\n\n`);
            clients.add(res);
            res.on('close', () => clients.delete(res));
            return true;
        },
    };
}
