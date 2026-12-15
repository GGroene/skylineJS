import { createServer, type IncomingMessage, type ServerResponse } from 'http';
import { SkylineTransform } from './getSkyline';
import { VisualizerTransform } from './output';
import { createLiveReload, type LiveReload } from './liveReload';
import { Readable } from 'stream';
import { pipeline } from 'stream';
import fs from 'fs';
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
const liveReload: LiveReload | null = process.argv.includes('--live') ? createLiveReload(['./input.json']) : null;

/**
 * Starts an HTTP server that provides a visual representation of a skyline problem.
 * The server listens on port 42069.
 */
createServer(async function(req: IncomingMessage, res: ServerResponse): Promise<void> {
    if (liveReload?.handle(req, res)) return;

    res.writeHead(200, { 'Content-Type': 'text/html' });
    if (liveReload) res.write(liveReload.script());

    let input: Building[];
    try {
        const rawData: string = fs.readFileSync('./input.json', 'utf8');
        input = JSON.parse(rawData);
    } catch (err) {
        console.error("Error reading input.json:", err);
        res.statusCode = 500;
        res.end("Error reading input data");
        return;
    }

    console.log("input loaded successfully");

    res.write("<div style=\"font-family:Noto Sans Mono\">");
    res.write("<h1>skyline problem</h1>");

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
