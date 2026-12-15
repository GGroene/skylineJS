import { createServer } from 'http';
import { SkylineTransform } from './getSkyline.js';
import { InputMapTransform, VisualizerTransform, renderSideView } from './output.js';
import { createLiveReload } from './liveReload.js';
import { Readable } from 'stream';
import { pipeline } from 'stream';
import fs from 'fs';

/**
 * Creates a Readable stream from an array of data in object mode.
 * @param {Array} data 
 * @returns {Readable}
 */
function createInputStream(data) {
    return new Readable({
        objectMode: true,
        read() {
            for (const item of data) {
                this.push(item);
            }
            this.push(null);
        }
    });
}

// Only with --live, which `npm run dev` passes.
const liveReload = process.argv.includes('--live') ? createLiveReload(['./input.json']) : null;

/**
 * Starts an HTTP server that provides a visual representation of a skyline problem.
 * The server listens on port 42069.
 */
createServer(async function(req, res) {
    if (liveReload?.handle(req, res)) return;

    res.writeHead(200, { 'Content-Type': 'text/html' });
    if (liveReload) res.write(liveReload.script());

    let input;
    try {
        const rawData = fs.readFileSync('./input.json', 'utf8');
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
        await new Promise((resolve, reject) => {
            pipeline(
                createInputStream(input),
                new SkylineTransform(),
                new VisualizerTransform(input),
                res,
                (err) => {
                    if (err) reject(err);
                    else resolve();
                }
            );
        });

        res.write("</div>");
        res.end();
    } catch (err) {
        console.error("Pipeline error:", err);
        if (!res.destroyed) {
            res.statusCode = 500;
            res.end("Internal Server Error");
        }
    }
}).listen(42069);
