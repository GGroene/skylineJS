import { Transform, type TransformCallback } from 'stream';
import { renderSkylineChart } from './skylineChart';
import type { Building, KeyPoint } from './types';

/**
 * A Transform stream that converts building data into HTML strings.
 */
export class InputMapTransform extends Transform {
    constructor() {
        super({ objectMode: true });
    }

    override _transform(building: Building, _encoding: BufferEncoding, callback: TransformCallback): void {
        const html: string = `[${building[0]}, ${building[1]}: ${building[2]}]<br>`;
        this.push(html);
        callback();
    }
}

/**
 * A Transform stream that collects skyline points and emits them as an SVG chart,
 * together with the input and output data.
 * The chart's scales need every point, so output is only pushed once the input ends.
 */
export class VisualizerTransform extends Transform {
    private points: KeyPoint[] = [];

    /**
     * @param buildings - Buildings drawn behind the skyline.
     */
    constructor(private buildings: Building[] = []) {
        super({ objectMode: true });
    }

    override _transform(point: KeyPoint, _encoding: BufferEncoding, callback: TransformCallback): void {
        this.points.push(point);
        callback();
    }

    override _flush(callback: TransformCallback): void {
        this.push(this.points.length > 0
            ? renderSkylineChart(this.points, this.buildings)
            : "<p>input.json contains no buildings.</p>");
        this.push("</div>");
        callback();
    }
}

/**
 * Renders a side view of the buildings using unicode block elements.
 * This remains a synchronous function as it requires knowledge of all buildings.
 */
export function renderSideView(buildings: Building[]): string {
    var width: number = 0;
    for (const [, r,] of buildings) {
        if (r > width) { width = r; }
    }

    const heights: number[] = new Array<number>(width).fill(0);

    for (const [l, r, h] of buildings) {
        for (let x = l; x < r && x < width; x++) {
            heights[x] = Math.max(heights[x], h);
        }
    }

    const maxHeight: number = Math.max(...heights);
    let output: string = '';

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
