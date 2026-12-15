import { Transform } from 'stream';

/**
 * A Transform stream that converts building data into HTML strings.
 */
export class InputMapTransform extends Transform {
    constructor() {
        super({ objectMode: true });
    }

    _transform(building, encoding, callback) {
        const html = `[${building[0]}, ${building[1]}: ${building[2]}]<br>`;
        this.push(html);
        callback();
    }
}

/**
 * A Transform stream that converts skyline points into a visual HTML representation.
 * This implementation uses a two-pass approach internally to calculate bounds,
 * but can still be used in a pipeline.
 */
export class VisualizerTransform extends Transform {
    constructor() {
        super({ objectMode: true });
        this.points = [];
    }

    _transform(point, encoding, callback) {
        this.points.push(point);
        callback();
    }

    _flush(callback) {
        if (this.points.length === 0) {
            this.push("");
            return callback();
        }

        const maxval = this.points.reduce((max, p) => Math.max(max, p[1]), 0);
        const maxX = this.points[this.points.length - 1][0];
        const digits = maxX.toString().length;

        let htmlVisual = "<pre>";
        let j = 0;
        
        for (let i = 0; i <= maxX; i++) {
            // Advance j to the point that covers the current x
            while (j + 1 < this.points.length && this.points[j + 1][0] <= i) {
                j++;
            }

            let logval = "";
            for (let d = 1; d < digits; d++) {
                if (i < 10 ** d) {
                    logval += " ";
                    htmlVisual += "&nbsp";
                }
            }

            logval += i + " ";
            htmlVisual += i.toString() + ":&nbsp";

            for (let m = 1; m <= Math.log10(maxval); m++) {
                if (i < this.points[0][0] || this.points[j][1] < 10 ** m) {
                    htmlVisual += "&nbsp";
                }
            }

            if (i < this.points[0][0]) {
                htmlVisual += ".&nbsp|&nbsp<br>";
                continue;
            }
            let currentH = this.points[j][1];
            htmlVisual += (currentH == 0 ? "." : currentH) + "&nbsp|&nbsp";

            for (let k = 0; k < currentH; k++) {
                htmlVisual += "&#x2588" + "&nbsp";
                logval += "█";
            }
            htmlVisual += "<br>";
        }
        htmlVisual += maxX.toString() + ":&nbsp";
        for (let ii = 1; ii < maxval; ii++) {
            htmlVisual += "&nbsp";
        }
        htmlVisual += ".&nbsp|&nbsp<br>";
        htmlVisual += "<br>";
        htmlVisual += "</pre>";
        htmlVisual += "</div>";

        this.push(htmlVisual);
        callback();
    }
}

/**
 * Renders a side view of the buildings using unicode block elements.
 * This remains a synchronous function as it requires knowledge of all buildings.
 */
export function renderSideView(buildings) {
    var width = 0;
    for (const [, r,] of buildings) {
        if (r > width) { width = r; }
    }

    const heights = new Array(width).fill(0);

    for (const [l, r, h] of buildings) {
        for (let x = l; x < r && x < width; x++) {
            heights[x] = Math.max(heights[x], h);
        }
    }

    const maxHeight = Math.max(...heights);
    let output = '';

    for (let h = maxHeight; h >= 1; h--) {
        if (h >= 10) { output += h.toString() + ' | '; }
        else if (h >= 0) { output += ' ' + h.toString() + ' | '; }
        for (let x = 0; x < width; x++) {
            output += heights[x] >= h ? '██ ' : '   ';
        }
        output += '\n';
    }
    output += '   +';
    for (let x = 0; x < width; x++) { output += ' --'; }
    
    output += '\n     ';
    for (let x = 0; x < width; x++) {
        if (heights[x] < 10 && heights[x] >= 0) { output += ' ' + heights[x].toString() + ' '; }
        else if (heights[x] < 100) { output += heights[x].toString() + ' '; }
    }

    output += '    ';
    for (let x = 0; x < width; x++) { output += '   '; }

    output += '\n     ';
    for (let x = 0; x < width; x++) {
        if (x < 10 && x >= 0) { output += ' ' + x + ' '; }
        else if (x < 100) { output += x + ' '; }
        else { output += x; }
    }
    return output;
}
