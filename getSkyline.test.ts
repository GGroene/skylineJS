import { describe, expect, test } from 'bun:test';
import { Readable } from 'stream';
import { SkylineTransform } from './getSkyline';
import { listInputs, readInput } from './inputs';
import type { Building, KeyPoint } from './types';

/** Runs buildings through the stream under test. */
function skyline(buildings: Building[]): Promise<KeyPoint[]> {
    return Readable.from(buildings).pipe(new SkylineTransform()).toArray();
}

/** Slow but obvious reference: the tallest building at every edge, where that changes. */
function bruteForce(buildings: Building[]): KeyPoint[] {
    const edges: number[] = [...new Set(buildings.flatMap(([l, r]) => [l, r]))].sort((a, b) => a - b);
    const points: KeyPoint[] = [];
    let previous: number = 0;
    for (const x of edges) {
        const height: number = Math.max(0, ...buildings.filter(([l, r]) => l <= x && x < r).map(([, , h]) => h));
        if (height !== previous) points.push([x, height]);
        previous = height;
    }
    return points;
}

describe('skyline', () => {
    const cases: [name: string, buildings: Building[], expected: KeyPoint[]][] = [
        ['no buildings', [], []],
        ['one building', [[2, 9, 10]], [[2, 10], [9, 0]]],
        ['the LeetCode example',
            [[2, 9, 10], [3, 7, 15], [5, 12, 12], [15, 20, 10], [19, 24, 8]],
            [[2, 10], [3, 15], [7, 12], [12, 0], [15, 10], [20, 8], [24, 0]]],
        ['identical buildings', [[0, 5, 3], [0, 5, 3]], [[0, 3], [5, 0]]],
        ['touching buildings of equal height merge', [[0, 2, 3], [2, 5, 3]], [[0, 3], [5, 0]]],
        ['a shared left edge', [[0, 5, 3], [0, 2, 7]], [[0, 7], [2, 3], [5, 0]]],
        ['a shared right edge', [[0, 5, 3], [3, 5, 7]], [[0, 3], [3, 7], [5, 0]]],
        ['a hidden building', [[0, 9, 8], [2, 4, 5]], [[0, 8], [9, 0]]],
        ['unsorted input', [[6, 8, 2], [0, 3, 4]], [[0, 4], [3, 0], [6, 2], [8, 0]]],
    ];

    test.each(cases)('%s', async (_name, buildings, expected) => {
        expect(await skyline(buildings)).toEqual(expected);
    });
});

describe('input files', () => {
    test.each(listInputs())('%s is valid and matches brute force', async name => {
        const buildings: Building[] = readInput(name);
        for (const building of buildings) {
            expect(building).toHaveLength(3);
            expect(building.every(Number.isFinite)).toBe(true);
            expect(building[0]).toBeLessThan(building[1]);
            expect(building[2]).toBeGreaterThan(0);
        }
        expect(await skyline(buildings)).toEqual(bruteForce(buildings));
    });
});
