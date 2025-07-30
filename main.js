import { createServer } from 'http';
import { getSkyline } from './getSkyline.js';

createServer(function(_, res) {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    const input = [[0, 5, 7], [4, 11, 9], [5, 10, 12], [10, 13, 7], [15, 20, 7], [15, 20, 12], [20, 25, 7], [22, 23, 14]];
    // const input = [[2,9,10],[3,7,15],[5,12,12],[15,20,10],[19,24,8]];
    const map = getSkyline(input);

    var inputres = "";
    for (var i = 0; i < input.length; i++) {
        inputres += "["+input[i][0]+", "+input[i][1]+": "+input[i][2]+"]<br>"
    }

    var mapres = "";
    var maxval = 0;
    for (var i = 0; i < map.length; i++) {
        mapres += "["+map[i][0]+": "+map[i][1]+"]<br>"
        if (map[i][1] > maxval) {maxval = map[i][1];}
    }
    maxval = maxval.toString().length;

    console.log(input);
    console.log("");
    console.log(map);

    var digits = map[map.length-1][0].toString().length;
    var vis = "";
    var j = 0;
    for (var i = 0; i < map[map.length - 1][0]; i++) {
        if (i == map[j + 1][0]) {
            j++;
        }

        var logval = "";
        for (var d = 1; d < digits; d++) {
            if (i < 10**d) {
                logval += " ";
                vis += "&nbsp";
            }
        }

        logval += i + " ";
        vis += i.toString()+":&nbsp";

        for (var m = 1; m < maxval; m++) {
            if (i < map[0][0] || map[j][1] < 10**m) {
                vis += "&nbsp";
            }
        }

        if (i < map[0][0]) {
            console.log(logval);
            vis += ".&nbsp|&nbsp<br>";
            continue;
        }
        vis += (map[j][1]==0?".":map[j][1])+"&nbsp|&nbsp";

        for (var k = 0; k < map[j][1]; k++) {
            // vis += k+1+"&nbsp";
            vis += "&#x2588"+"&nbsp";
            logval += "█";
        }
        console.log(logval);
        vis += "<br>";
    };
    vis += i.toString()+":&nbsp";
    for (let ii = 1; ii < maxval; ii++) {
        vis += "&nbsp";
    }
    vis += ".&nbsp|&nbsp<br>";
    vis += "<br>";
    vis += "</pre>";

    res.write("<div style=\"font-family:Noto Sans Mono\">");
    res.write(inputres);
    res.write("<br><br>");
    res.write(mapres);
    res.write("<br><br>");
    res.write(vis);


    // //for massive amounts of data
    //
    // for (let i = 0; i < map.length; i++) {
    //     console.log(map[i][0]+" "+map[i][1]);
    // }
    // console.log("");
    // res.write("");


    res.end();
}).listen(8080); 
