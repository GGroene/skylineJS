import { Transform } from 'stream';

/**
 * A Transform stream that takes building data [x1, x2, height] and 
 * outputs skyline key points [x, height].
 */
export class SkylineTransform extends Transform {
    constructor() {
        super({ objectMode: true });
        this.events = [];
        this.activeHeights = new Map();
        this.prevMaxH = 0;
    }

    /**
     * Processes each building and stores its start and end events.
     * @param {number[]} building - [x1, x2, height]
     * @param {Buffer} encoding 
     * @param {Function} callback 
     */
    _transform(building, encoding, callback) {
        const [x1, x2, h] = building;
        this.events.push([x1, h, 1]);  // Start event
        this.events.push([x2, -h, -1]); // End event
        callback();
    }

    /**
     * Processes all events to generate the skyline.
     * @param {Function} callback 
     */
    _flush(callback) {
        // Sort events by x
        this.events.sort((a, b) => a[0] - b[0]);

        let i = 0;
        while (i < this.events.length) {
            const currentX = this.events[i][0];
            
            // Process all events at the current x
            while (i < this.events.length && this.events[i][0] === currentX) {
                const [x, h, type] = this.events[i];
                if (type === 1) {
                    this.activeHeights.set(h, (this.activeHeights.get(h) || 0) + 1);
                } else {
                    const height = -h; // h is -height for end events
                    const count = this.activeHeights.get(height);
                    if (count === 1) this.activeHeights.delete(height);
                    else this.activeHeights.set(height, count - 1);
                }
                i++;
            }

            let currentMaxH = 0;
            for (const height of this.activeHeights.keys()) {
                if (height > currentMaxH) currentMaxH = height;
            }

            if (currentMaxH !== this.prevMaxH) {
                this.push([currentX, currentMaxH]);
                this.prevMaxH = currentMaxH;
            }
        }
        callback();
    }
}
