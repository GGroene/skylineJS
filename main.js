import { createServer } from 'http';
import { getSkyline } from './getSkyline.js';
import { inputmap, exportmap, renderSideView } from './output.js';

/**
 * Starts an HTTP server that provides a visual representation of a skyline problem.
 * The server listens on port 42069.
 */
createServer(function(_, res) {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    const input = [[0, 5, 7], [4, 11, 9], [5, 10, 12], [10, 13, 7], [15, 20, 7], [15, 20, 12], [20, 25, 7], [22, 23, 14]];
    // const input = [[2,9,10],[3,7,15],[5,12,12],[15,20,10],[19,24,8]];
    const map = getSkyline(input);

    var inputres = inputmap(input);
    const [mapres, htmlVisual] = exportmap(map);

    console.log("loaded sucessfully");
    console.log("");
    console.log(renderSideView(input))
    console.log("");

    const html = `<div style="font-family:Noto Sans Mono">
    <h1>skyline problem</h1>
    <h2>input data</h2>
    ${inputres}
    <h2>output data</h2>
    ${mapres}
    <h2>visual</h2>
    ${htmlVisual}
    </div>`;

    res.end(html);
}).listen(42069);
