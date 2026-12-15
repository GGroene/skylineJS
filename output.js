/**
 * Formats the input building data into an HTML string for display.
 * @param {number[][]} input - Array of buildings as [left, right, height].
 * @returns {string} HTML string representing the input buildings.
 */
export function inputmap(input) {
    var inputres = "";
    for (var i = 0; i < input.length; i++) {
        inputres += "["+input[i][0]+", "+input[i][1]+": "+input[i][2]+"]<br>"
    }
    return inputres;
}

/**
 * Exports the skyline map into an HTML visual representation and a formatted string.
 * @param {number[][]} map - Array of skyline key points [x, height].
 * @returns {[number, string]} A tuple containing the maximum value as a number and the HTML visual string.
 */
export function exportmap(map) {
    const [maxval, mapres] = mapdata(map)

    const digits = map[map.length-1][0].toString().length;
    var htmlVisual = "";
    var j = 0;
    for (var i = 0; i < map[map.length - 1][0]; i++) {
        if (i == map[j + 1][0]) {
            j++;
        }

        var logval = "";
        for (var d = 1; d < digits; d++) {
            if (i < 10**d) {
                logval += " ";
                htmlVisual += "&nbsp";
            }
        }

        logval += i + " ";
        htmlVisual += i.toString()+":&nbsp";

        for (var m = 1; m < maxval; m++) {
            if (i < map[0][0] || map[j][1] < 10**m) {
                htmlVisual += "&nbsp";
            }
        }

        if (i < map[0][0]) {
            htmlVisual += ".&nbsp|&nbsp<br>";
            continue;
        }
        htmlVisual += (map[j][1]==0?".":map[j][1])+"&nbsp|&nbsp";

        for (var k = 0; k < map[j][1]; k++) {
            // vis += k+1+"&nbsp";
            htmlVisual += "&#x2588"+"&nbsp";
            logval += "█";
        }
        htmlVisual += "<br>";
    };
    htmlVisual += i.toString()+":&nbsp";
    for (let ii = 1; ii < maxval; ii++) {
        htmlVisual += "&nbsp";
    }
    htmlVisual += ".&nbsp|&nbsp<br>";
    htmlVisual += "<br>";
    htmlVisual += "</pre>";

    return [mapres, htmlVisual]
}

/**
 * Helper function to extract the max value and format the skyline map for display.
 * @param {number[][]} map - Array of skyline key points [x, height].
 * @returns {[number, string]} A tuple containing the maximum height and the formatted map string.
 */
function mapdata(map) {
    var mapres = "";
    var maxval = 0;
    for (var i = 0; i < map.length; i++) {
        mapres += "["+map[i][0]+": "+map[i][1]+"]<br>"
        if (map[i][1] > maxval) {maxval = map[i][1];}
    }
    maxval = maxval.toString().length;
    return [maxval, mapres];
}

/**
 * Renders a side view of the buildings in the terminal/console using unicode block elements.
 * @param {number[][]} buildings - Array of buildings as [left, right, height].
 * @returns {string} A text-based side view representation of the skyline.
 */
export function renderSideView(buildings) {
    var width = 0
    for (const [,r,] of buildings) {
        if (r>width) {width = r}
    }

    const heights = new Array(width).fill(0);

    for (const [l, r, h] of buildings) {
        for (let x=l; x<r && x<width; x++) {
            heights[x] = Math.max(heights[x], h);
        }
    }

    const maxHeight = Math.max(...heights);
    let output = '';

    for (let h = maxHeight; h >= 1; h--) {
        if (h>=10) {output+=h.toString()+' | '}
        else if (h>=0) {output+=' '+h.toString()+' | '}
        for (let x = 0; x < width; x++) {
            output+=heights[x] >= h ? '██ ' : '   ';
        }
        output += '\n';
    }
    output+='   +';
    for (let x=0; x<width;x++) {output+=' --'}
    
    output+='\n     ';
    for (let x=0; x< width; x++) {
        if (heights[x]<10 && heights[x]>=0) {output+=' '+heights[x].toString()+' ';}
        else if (heights[x]<100) {output+=heights[x].toString()+' ';}
    }

    output+='    ';
    for (let x=0; x<width;x++) {output+='   '}

    output+='\n     ';
    for (let x=0; x< width; x++) {
        if (x<10 && x>=0) {output+=' '+x+' '}
        else if (x<100) {output+=x+' '}
        else {output+=x}
    }
    return output;
}
