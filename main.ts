import { createServer, type IncomingMessage, type ServerResponse } from 'http';
import { SkylineTransform } from './getSkyline';
import { VisualizerTransform } from './output';
import { createLiveReload, type LiveReload } from './liveReload';
import { Readable } from 'stream';
import { pipeline } from 'stream';
import { INPUT_DIR, listInputs, readInput, renderInputPicker } from './inputs';
import type { Building } from './types';

/**
 * Creates a Readable stream from an array of data in object mode.
 */
function createInputStream(data: Building[]): Readable {
    return new Readable({
        objectMode: true,
        read(): void {
            for (const item of data) {
                this.push(item);
            }
            this.push(null);
        }
    });
}

// Only with --live, which `bun dev` passes.
const liveReload: LiveReload | null = process.argv.includes('--live') ? createLiveReload([INPUT_DIR, ...listInputs().map(name => `${INPUT_DIR}/${name}.json`)]) : null;

/**
 * Starts an HTTP server that provides a visual representation of a skyline problem.
 * The server listens on port 42069.
 */
createServer(async function(req: IncomingMessage, res: ServerResponse): Promise<void> {
    if (liveReload?.handle(req, res)) return;

    const names: string[] = listInputs();
    const requested: string | null = new URL(req.url ?? '/', 'http://localhost').searchParams.get('input');
    const name: string = requested ?? names[0];

    // Only listed names are read, so a request can't reach other files.
    if (!names.includes(name)) {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end("No such input");
        return;
    }

    let input: Building[];
    try {
        input = readInput(name);
    } catch (err) {
        console.error(`Error reading input ${name}:`, err);
        res.writeHead(500, { 'Content-Type': 'text/html' });
        // Lets the page recover by itself once the file is fixed.
        if (liveReload) res.write(liveReload.script());
        res.end("Error reading input data");
        return;
    }

    console.log(`input ${name} loaded successfully`);

    res.writeHead(200, { 'Content-Type': 'text/html' });
    if (liveReload) res.write(liveReload.script());
    res.write("<div style=\"font-family:Noto Sans Mono\">");
    res.write("<h1>skyline problem</h1>");
    res.write(renderInputPicker(names, name));

    try {
        // Stream the output calculation
        await new Promise<void>((resolve, reject) => {
            pipeline(
                createInputStream(input),
                new SkylineTransform(),
                new VisualizerTransform(input),
                res,
                (err: NodeJS.ErrnoException | null): void => {
                    if (err) reject(err);
                    else resolve();
                }
            );
        });
    } catch (err) {
        console.error("Pipeline error:", err);
        if (!res.destroyed) {
            res.statusCode = 500;
            res.end("Internal Server Error");
        }
    }
}).listen(42069);
