import { createServer } from 'http';
import { SkylineTransform } from './getSkyline.js';
import { InputMapTransform, VisualizerTransform, renderSideView } from './output.js';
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

/**
 * Starts an HTTP server that provides a visual representation of a skyline problem.
 * The server listens on port 42069.
 */
createServer(async function(_, res) {
    res.writeHead(200, { 'Content-Type': 'text/html' });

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
    // Input and output sit side by side; VisualizerTransform adds the output column and closes the row.
    res.write("<div style=\"display:flex;gap:64px\">");
    res.write("<div><h2>input data</h2>");
    
    // Dump the input data manually
    res.write(input.map(b => `[${b[0]}, ${b[1]}: ${b[2]}]<br>`).join(''));
    res.write("</div>");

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
