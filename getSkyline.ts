import { Transform, type TransformCallback } from 'stream';
import type { Building, KeyPoint } from './types';

/** The left (1) or right (-1) edge of a building; right edges have a negated height. */
type EdgeEvent = [x: number, height: number, type: 1 | -1];

/**
 * A Transform stream that takes building data [x1, x2, height] and 
 * outputs skyline key points [x, height].
 */
export class SkylineTransform extends Transform {
    private events: EdgeEvent[] = [];
    private activeHeights: Map<number, number> = new Map();
    private prevMaxH: number = 0;

    constructor() {
        super({ objectMode: true });
    }

    /**
     * Processes each building and stores its start and end events.
     */
    override _transform(building: Building, _encoding: BufferEncoding, callback: TransformCallback): void {
        const [x1, x2, h] = building;
        this.events.push([x1, h, 1]);  // Start event
        this.events.push([x2, -h, -1]); // End event
        callback();
    }

    /**
     * Processes all events to generate the skyline.
     */
    override _flush(callback: TransformCallback): void {
        // Sort events by x
        this.events.sort((a, b) => a[0] - b[0]);

        let i: number = 0;
        while (i < this.events.length) {
            const currentX: number = this.events[i][0];
            
            // Process all events at the current x
            while (i < this.events.length && this.events[i][0] === currentX) {
                const [, h, type] = this.events[i];
                if (type === 1) {
                    this.activeHeights.set(h, (this.activeHeights.get(h) || 0) + 1);
                } else {
                    const height: number = -h; // h is -height for end events
                    const count: number = this.activeHeights.get(height)!; // its start event came first
                    if (count === 1) this.activeHeights.delete(height);
                    else this.activeHeights.set(height, count - 1);
                }
                i++;
            }

            let currentMaxH: number = 0;
            for (const height of this.activeHeights.keys()) {
                if (height > currentMaxH) currentMaxH = height;
            }

            if (currentMaxH !== this.prevMaxH) {
                const point: KeyPoint = [currentX, currentMaxH];
                this.push(point);
                this.prevMaxH = currentMaxH;
            }
        }
        callback();
    }
}
