import { createServer } from 'http';
import { getSkyline } from './getSkyline.js';
import { inputmap, exportmap, renderSideView } from './output.js';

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

    res.write("<div style=\"font-family:Noto Sans Mono\">");
    res.write("<h1>skyline problem</h1>");
    res.write("<h2>input data</h2>");
    res.write(inputres);
    res.write("<h2>output data</h2>");
    res.write(mapres);
    res.write("<h2>visual</h2>");
    res.write(htmlVisual);

    // //for massive amounts of data
    //
    // for (let i = 0; i < map.length; i++) {
    //     console.log(map[i][0]+" "+map[i][1]);
    // }
    // console.log("");
    // res.write("");


    res.end();
}).listen(42069); 
