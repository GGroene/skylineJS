import { watchFile } from 'fs';

const PATH = '/live-reload';

/**
 * Browser-side half: reloads the page once the server reports another version than
 * the one the page was rendered with. Serialised into the page with toString().
 */
function client(path, version) {
    const source = new EventSource(path);
    source.onmessage = event => { if (event.data !== version) location.reload(); };
    source.onerror = () => {
        // The server is restarting, or stopped on a syntax error: keep trying.
        source.close();
        setTimeout(() => client(path, version), 300);
    };
}

/**
 * Keeps open pages up to date during development. A restart by `node --watch` gives
 * a new version, and so does a change to one of the data files, which are read on
 * every request and so need no restart.
 * @param {string[]} dataFiles - Files outside the module graph to watch.
 */
export function createLiveReload(dataFiles) {
    const clients = new Set();
    let version = String(Date.now());

    for (const file of dataFiles) {
        watchFile(file, { interval: 300 }, () => {
            version = String(Date.now());
            for (const res of clients) res.write(`data: ${version}\n\n`);
        });
    }

    return {
        /** @returns {string} The script tag to include in the page. */
        script: () => `<script>${client}client("${PATH}", "${version}");</script>`,

        /** Answers the page's event stream. @returns {boolean} Whether the request was handled. */
        handle(req, res) {
            if (req.url !== PATH) return false;
            res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' });
            res.write(`data: ${version}\n\n`);
            clients.add(res);
            res.on('close', () => clients.delete(res));
            return true;
        },
    };
}
