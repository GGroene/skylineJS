import { Transform } from 'stream';
import { renderSkylineChart } from './skylineChart.js';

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
 * A Transform stream that collects skyline points and emits them as a column of raw
 * [x, height] pairs, which closes the row opened in main.js, followed by an SVG chart.
 * The chart's scales need every point, so output is only pushed once the input ends.
 */
export class VisualizerTransform extends Transform {
    /**
     * @param {number[][]} buildings - Buildings drawn behind the skyline, as [left, right, height].
     */
    constructor(buildings = []) {
        super({ objectMode: true });
        this.buildings = buildings;
        this.points = [];
    }

    _transform(point, encoding, callback) {
        this.points.push(point);
        callback();
    }

    _flush(callback) {
        const list = this.points.map(([x, h]) => `[${x}, ${h}]<br>`).join('');
        this.push(`<div><h2>output data</h2>${list}</div></div>`);
        if (this.points.length > 0) {
            this.push("<h2>visual</h2>");
            this.push(renderSkylineChart(this.points, this.buildings));
        }
        this.push("</div>");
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
