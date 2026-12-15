import type { Building, KeyPoint } from './types';

const WIDTH: number = 1080;
const HEIGHT: number = 440;
const MARGIN: Record<'top' | 'right' | 'bottom' | 'left', number> = { top: 32, right: 24, bottom: 48, left: 60 };
const BASELINE: number = HEIGHT - MARGIN.bottom;

/** Above this many key points the dots would touch, so they only show when highlighted. */
const MAX_DOTS: number = 60;

const STYLE: string = `
:root { color-scheme: light dark; }
.skyline {
    --surface: #ffffff; --ink: #191919; --ink-2: #666666;
    --grid: #e7e7e7; --axis: #c2c2c2; --ring: rgba(11,11,11,.1);
    --line: #257de0; --wash: rgba(37,125,224,.16);
    position: relative; box-sizing: border-box; max-width: 1128px;
    padding: 20px 24px; border-radius: 12px;
    background: var(--surface); color: var(--ink); box-shadow: 0 0 0 1px var(--ring);
}
@media (prefers-color-scheme: dark) {
    .skyline {
        --surface: #191919; --ink: #efefef; --ink-2: #9c9c9c;
        --grid: #303030; --axis: #474747; --ring: rgba(255,255,255,.1);
        --line: #338ced; --wash: rgba(51,140,237,.24);
    }
}
.skyline .legend { display: flex; flex-wrap: wrap; gap: 4px 20px; margin-bottom: 12px; font-size: 13px; color: var(--ink-2); }
.skyline .legend span { display: inline-flex; align-items: center; gap: 8px; }
.skyline .legend i { width: 16px; height: 2px; border-radius: 1px; background: var(--line); }
.skyline .legend .block { height: 12px; border-radius: 2px; background: var(--ink-2); opacity: .35; }
.skyline .plot { overflow-x: auto; }
.skyline svg { display: block; width: 100%; min-width: 680px; min-width: 680px; cursor: crosshair; user-select: none; -webkit-user-select: none; border-radius: 6px; font-family: inherit; }
.skyline svg:focus { outline: none; }
.skyline svg:focus-visible { outline: 2px solid var(--line); outline-offset: -2px; }
.skyline text { font-size: 12px; fill: var(--ink-2); font-variant-numeric: tabular-nums; }
.skyline .peak { fill: var(--ink); font-weight: 600; }
.skyline .grid { stroke: var(--grid); }
.skyline .axis { stroke: var(--axis); }
.skyline .building { fill: var(--ink-2); fill-opacity: .1; }
.skyline .building.on { fill: var(--line); fill-opacity: .3; }
.skyline .area { fill: var(--line); fill-opacity: .1; }
.skyline .outline { fill: none; stroke: var(--line); stroke-width: 2; stroke-linejoin: round; stroke-linecap: round; }
.skyline .dot { fill: var(--line); stroke: var(--surface); stroke-width: 2; }
.skyline .key.crowded { visibility: hidden; }
.skyline .key.on { visibility: visible; r: 5px; }
.skyline .cursor { visibility: hidden; pointer-events: none; }
.skyline .cursor .band { fill: var(--line); fill-opacity: .16; }
.skyline .cursor .hair { stroke: var(--ink-2); }
.skyline .tip {
    position: absolute; top: 0; left: 0; visibility: hidden; pointer-events: none; white-space: nowrap;
    padding: 8px 12px; border-radius: 8px; font-size: 12px; line-height: 1.5; color: var(--ink-2);
    background: var(--surface); box-shadow: 0 0 0 1px var(--ring), 0 4px 16px rgba(0,0,0,.16);
}
.skyline .tip b { display: block; font-size: 15px; color: var(--ink); }
.skyline .data { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr)); gap: 24px 40px; }
.skyline .hint { margin: 20px 0; font-size: 12px; color: var(--ink-2); }
.skyline h2 { margin: 0 0 4px; font-size: 14px; }
.skyline .data p { margin: 0 0 8px; font-size: 12px; color: var(--ink-2); }
.skyline ul { columns: var(--cell); column-gap: 12px; margin: 0 -6px; padding: 0; list-style: none; font-size: 12px; }
.skyline .input { --cell: 210px; }
.skyline .output { --cell: 150px; }
.skyline li { display: flex; break-inside: avoid; justify-content: space-between; gap: 12px; font-variant-numeric: tabular-nums; padding: 3px 6px; border-radius: 4px; white-space: nowrap; cursor: pointer; user-select: none; -webkit-user-select: none; }
.skyline li i { font-style: normal; color: var(--ink-2); }
.skyline li b { display: inline-block; min-width: 3ch; text-align: right; }
.skyline li.on, .skyline li.on i { background: var(--line); color: #ffffff; }
.skyline li.linked { background: var(--wash); color: var(--ink); box-shadow: inset 3px 0 var(--line); }
.skyline li.linked i { background: none; color: var(--ink-2); }
.skyline li[aria-selected="true"] { box-shadow: inset 0 0 0 1px var(--line); }
.skyline li:focus { outline: none; }
.skyline li:focus-visible { outline: 2px solid var(--ink); outline-offset: -2px; }
`;

/** Everything the browser-side readout needs, passed to it as JSON. */
interface ChartData {
    points: KeyPoint[];
    buildings: Building[];
    scale: {
        x0: number; x1: number;
        kx: number; ky: number;
        left: number; top: number; base: number; width: number;
    };
}

/**
 * Browser-side readout that links the chart to the data listed below it: pointing
 * at either one highlights the other, and selecting list entries keeps them and
 * their counterparts in the other list highlighted. Serialised into the page with toString(),
 * so it must not reference anything outside its own body.
 */
function attachReadout(root: HTMLElement, { points, buildings, scale }: ChartData): void {
    type Kind = 'input' | 'output';
    type Entries = { kind: Kind; ids: number[] }; // entries of one list, by index

    const svg: SVGSVGElement = root.querySelector('svg')!;
    const cursor: SVGGElement = root.querySelector<SVGGElement>('.cursor')!;
    const band: Element = cursor.querySelector('.band')!;
    const hair: Element = cursor.querySelector('.hair')!;
    const dot: Element = cursor.querySelector('.dot')!;
    const tip: HTMLElement = root.querySelector<HTMLElement>('.tip')!;
    const blocks: Element[] = [...root.querySelectorAll('.building')];
    const inputs: HTMLElement[] = [...root.querySelectorAll<HTMLElement>('.input li')];
    const outputs: HTMLElement[] = [...root.querySelectorAll<HTMLElement>('.output li')];
    const px = (x: number): number => scale.left + (x - scale.x0) * scale.kx;
    const py = (h: number): number => scale.base - h * scale.ky;
    const set = (element: Element, name: string, value: number): void => element.setAttribute(name, String(value));
    const count = (n: number, noun: string): string => n + ' ' + noun + (n === 1 ? '' : 's');
    const dots: Element[] = [...root.querySelectorAll('.key')];
    let segment: number = 0;
    let selection: Entries | null = null;
    let drag: { kind: Kind; base: number[]; removes: boolean } | null = null;
    // A drag across the chart, from one position; moved once it is more than a click.
    let brush: { x: number; clientX: number; base: number[]; moved: boolean } | null = null;
    let brushed: boolean = false; // whether the last press on the chart was such a drag // the selection drag in progress, if any
    const status: Element = root.querySelector('.hint')!;
    const hint: string = status.textContent;

    // A building and a key point correspond when the point's x lies within the building,
    // edges included, so each direction is the exact inverse of the other.
    const within = (b: number, p: number): boolean => buildings[b][0] <= points[p][0] && points[p][0] <= buildings[b][1];
    const buildingsOf: number[][] = points.map((_, p) => [...buildings.keys()].filter(b => within(b, p)));
    const pointsOf: number[][] = buildings.map((_, b) => [...points.keys()].filter(p => within(b, p)));

    /** Highlights buildings and key points, given as indices, in chart and lists. */
    function mark(buildingIds: number[], pointIds: number[], main?: Kind): void {
        const paint = (elements: Element[], ids: number[], linked: boolean): void => elements.forEach((element, i) => {
            element.classList.toggle('on', ids.includes(i));
            element.classList.toggle('linked', linked && ids.includes(i));
        });
        paint(blocks, buildingIds, false);
        paint(dots, pointIds, false);
        paint(inputs, buildingIds, main === 'output');
        paint(outputs, pointIds, main === 'input');
    }

    function counterparts({ kind, ids }: Entries): number[] {
        const of: number[][] = kind === 'input' ? pointsOf : buildingsOf;
        return [...new Set(ids.flatMap(i => of[i]))];
    }

    function markEntries(entries: Entries): void {
        const { kind, ids } = entries;
        if (kind === 'input') mark(ids, counterparts(entries), kind);
        else mark(counterparts(entries), ids, kind);
    }

    /** Describes entries as [what they are, what they correspond to]. */
    function describe(entries: Entries): [what: string, link: string] {
        const { kind, ids } = entries;
        const others: number = counterparts(entries).length;
        return kind === 'input'
            ? [count(ids.length, 'building'), count(others, 'key point') + ' here']
            : [count(ids.length, 'key point'), count(others, 'building') + ' here'];
    }

    /** Moves the crosshair to (x, height), shades start to end, and fills the tooltip. */
    function place(x: number, height: number, start: number, end: number, lines: string[]): void {
        set(band, 'x', px(start));
        set(band, 'width', px(end) - px(start));
        set(band, 'y', py(height));
        set(band, 'height', scale.base - py(height));
        set(hair, 'x1', px(x));
        set(hair, 'x2', px(x));
        set(dot, 'cx', px(x));
        set(dot, 'cy', py(height));
        lines.forEach((line, i) => { tip.children[i].textContent = line; });

        const box: DOMRect = svg.getBoundingClientRect();
        const outer: DOMRect = root.getBoundingClientRect();
        const ratio: number = box.width / scale.width;
        const at: number = box.left - outer.left + px(x) * ratio;
        const flip: boolean = at + 16 + tip.offsetWidth > outer.width;
        const left: number = Math.max(0, flip ? at - 16 - tip.offsetWidth : at + 16);
        const top: number = box.top - outer.top + scale.top * ratio;
        tip.style.transform = 'translate(' + left + 'px,' + top + 'px)';
        cursor.style.visibility = tip.style.visibility = 'visible';
    }

    function showPosition(x: number): void {
        segment = 0;
        while (segment < points.length - 2 && points[segment + 1][0] <= x) segment++;
        const [start, height] = points[segment];
        const end: number = points[segment + 1][0];
        const here: number[] = [...buildings.keys()].filter(i => buildings[i][0] <= x && x < buildings[i][1]);
        if (!selection) mark(here, [segment]);
        place(x, height, start, end,
            ['Height ' + height, 'x ' + start + ' to ' + end, count(here.length, 'building') + ' here']);
    }

    /**
     * Points out one entry in the chart. The tooltip describes it unless given other
     * lines. Highlights only change if nothing is selected, so a selection stays put.
     */
    function showEntry(kind: Kind, i: number, lines?: string[]): void {
        const entry: Entries = { kind, ids: [i] };
        const link: string = describe(entry)[1];
        if (!selection) markEntries(entry);
        if (kind === 'input') {
            const [l, r, h] = buildings[i];
            place((l + r) / 2, h, l, l, lines ?? ['Height ' + h, 'x ' + l + ' to ' + r, link]);
        } else {
            const [x, h] = points[i];
            const end: number = i + 1 < points.length ? points[i + 1][0] : x;
            place(x, h, x, end, lines ?? ['Height ' + h, 'from x ' + x, link]);
        }
    }

    /** Highlights what is selected, if anything, and nothing else. */
    function markSelection(): void {
        if (selection) markEntries(selection);
        else mark([], []);
    }

    /** Ends a hover, falling back to the selected entries if there are any. */
    function hide(): void {
        markSelection();
        cursor.style.visibility = tip.style.visibility = 'hidden';
    }

    /** Replaces the selection; an empty list of ids clears it. */
    function select(kind: Kind, ids: number[]): void {
        selection = ids.length > 0 ? { kind, ids } : null;
        for (const [name, items] of [['input', inputs], ['output', outputs]] as const) {
            items.forEach((item, i) => item.setAttribute('aria-selected', String(selection?.kind === name && ids.includes(i))));
        }
        if (selection) {
            const [what, link] = describe(selection);
            status.textContent = what + ' selected. ' + link + '. Click elsewhere or press Escape to clear.';
        } else {
            status.textContent = hint;
        }
    }

    /** Shows the selection as a whole, with the crosshair at the entry last touched. */
    function showSelection(kind: Kind, i: number): void {
        if (!selection || selection.ids.length === 1) {
            showEntry(kind, i);
        } else {
            const [what, link] = describe(selection);
            showEntry(kind, i, [what, link, '']);
        }
        if (selection) markEntries(selection);
    }

    /**
     * Makes a list selectable: click for one entry, drag or Shift for a range, and
     * Ctrl or Cmd to add to or remove from what is already selected.
     */
    function setUpList(kind: Kind, items: HTMLElement[]): void {
        const list: Element = root.querySelector('.' + kind)!;
        let anchor: number = 0; // where a range starts

        const current = (): number[] => selection?.kind === kind ? selection.ids : [];
        const range = (a: number, b: number): number[] => [...items.keys()].slice(Math.min(a, b), Math.max(a, b) + 1);
        const selectRange = (i: number): void => {
            select(kind, range(anchor, i));
            showSelection(kind, i);
        };
        const selectOne = (i: number): void => {
            anchor = i;
            select(kind, [i]);
            showSelection(kind, i);
        };
        const extendDrag = (i: number): void => {
            if (!drag) return;
            const ids: number[] = range(anchor, i);
            const kept: number[] = drag.base.filter(id => !ids.includes(id));
            select(kind, drag.removes ? kept : [...kept, ...ids]);
            showSelection(kind, i);
        };

        items.forEach((item, i) => {
            item.addEventListener('pointerenter', () => {
                if (!drag) showEntry(kind, i);
                else if (drag.kind === kind) extendDrag(i);
            });
            item.addEventListener('pointerdown', event => {
                // Dragging a finger scrolls the page, so touch only taps (see click).
                if (event.pointerType === 'touch' || event.button !== 0) return;
                if (event.shiftKey) return selectRange(i);
                const adds: boolean = event.ctrlKey || event.metaKey;
                const before: number[] = current();
                anchor = i;
                drag = { kind, base: adds ? before : [], removes: adds && before.includes(i) };
                extendDrag(i);
            });
            item.addEventListener('click', event => { if (event.pointerType === 'touch') selectOne(i); });
            item.addEventListener('focus', () => {
                // One tab stop per list; the arrow keys move within it.
                items.forEach(other => { other.tabIndex = other === item ? 0 : -1; });
                if (!drag && item.matches(':focus-visible')) showEntry(kind, i);
            });
            item.addEventListener('keydown', event => {
                const target: number | undefined = { ArrowUp: i - 1, ArrowDown: i + 1, Home: 0, End: items.length - 1 }[event.key];
                if (event.key === 'Enter' || event.key === ' ') selectOne(i);
                else if (target === undefined) return;
                else if (items[target]) {
                    if (event.shiftKey && current().length === 0) anchor = i;
                    items[target].focus();
                    if (event.shiftKey) selectRange(target);
                }
                event.preventDefault();
            });
        });
        list.addEventListener('pointerleave', hide);
        list.addEventListener('focusout', hide);
    }

    function showSegment(i: number): void {
        const n: number = Math.max(0, Math.min(points.length - 2, i));
        showPosition((points[n][0] + points[n + 1][0]) / 2);
    }

    /** The position in the data under the pointer, kept within the skyline. */
    function positionAt(event: PointerEvent): number {
        const box: DOMRect = svg.getBoundingClientRect();
        const x: number = scale.x0 + ((event.clientX - box.left) * scale.width / box.width - scale.left) / scale.kx;
        return Math.max(scale.x0, Math.min(scale.x1, x));
    }

    /** The selected key points that Ctrl or Cmd adds to. */
    function keptPoints(event: PointerEvent): number[] {
        return (event.ctrlKey || event.metaKey) && selection?.kind === 'output' ? selection.ids : [];
    }

    /** Selects the key point that starts the stretch of skyline last pointed at. */
    function selectSegment(base: number[] = []): void {
        select('output', base.includes(segment) ? base.filter(i => i !== segment) : [...base, segment]);
        markSelection();
    }

    /** Selects the key points between where the chart drag started and x. */
    function extendBrush(x: number): void {
        if (!brush) return;
        const { x: from, base } = brush;
        const start: number = Math.min(from, x);
        const end: number = Math.max(from, x);
        showPosition(x);

        const inside: number[] = [...points.keys()].filter(i => start <= points[i][0] && points[i][0] <= end);
        select('output', [...new Set([...base, ...inside])]);
        markSelection();
        place(x, points[segment][1], start, end, selection ? [...describe(selection), ''] : ['No key points', '', '']);
        // Shade the whole dragged range, not just the part below the skyline.
        set(band, 'y', scale.top);
        set(band, 'height', scale.base - scale.top);
    }

    function onPointer(event: PointerEvent): void {
        if (drag) return;
        const x: number = positionAt(event);
        if (brush && Math.abs(event.clientX - brush.clientX) > 3) brush.moved = brushed = true;
        if (brush?.moved) extendBrush(x);
        else showPosition(x);
    }

    for (const type of ['pointerup', 'pointercancel']) {
        window.addEventListener(type, () => { drag = brush = null; });
    }

    function clear(): void {
        drag = brush = null;
        select('input', []);
        hide();
    }

    // Clicking anything but an entry or the chart clears the selection. A mouse does so
    // on press, so that a drag may end outside the list;
    // touch does so on release, which never comes if the finger scrolls the page.
    function clearOutside(event: PointerEvent): void {
        const onScrollbar: boolean = event.clientX >= document.documentElement.clientWidth;
        if (selection && !onScrollbar && !(event.target as Element).closest('.skyline li, .skyline svg')) clear();
    }
    document.addEventListener('pointerdown', event => {
        if (event.pointerType !== 'touch' && event.button === 0) clearOutside(event);
    });
    document.addEventListener('pointerup', event => { if (event.pointerType === 'touch') clearOutside(event); });
    document.addEventListener('keydown', event => { if (event.key === 'Escape') clear(); });

    setUpList('input', inputs);
    setUpList('output', outputs);
    svg.addEventListener('pointermove', onPointer);
    svg.addEventListener('pointerdown', event => {
        onPointer(event);
        brushed = false;
        // As in the lists, dragging a finger scrolls, so touch only taps.
        if (event.pointerType === 'touch' || event.button !== 0) return;
        brush = { x: positionAt(event), clientX: event.clientX, base: keptPoints(event), moved: false };
        svg.setPointerCapture(event.pointerId);
    });
    svg.addEventListener('click', event => {
        if (brushed) return;
        onPointer(event);
        selectSegment(keptPoints(event));
    });
    svg.addEventListener('pointerleave', hide);
    svg.addEventListener('focus', () => { if (svg.matches(':focus-visible')) showSegment(segment); });
    svg.addEventListener('blur', hide);
    svg.addEventListener('keydown', event => {
        if (event.key === 'Enter') selectSegment();
        const step: number | undefined = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
        if (!step) return;
        event.preventDefault();
        showSegment(segment + step);
    });
}

/**
 * Picks round tick values covering [min, max].
 * @param target - Approximate number of intervals.
 */
function niceTicks(min: number, max: number, target: number): number[] {
    const raw: number = (max - min) / target;
    const power: number = 10 ** Math.floor(Math.log10(raw));
    const step: number = [1, 2, 5, 10].find(m => m * power >= raw)! * power;
    const ticks: number[] = [];
    for (let i = Math.ceil(min / step); i * step <= max; i++) {
        ticks.push(Number((i * step).toPrecision(12)));
    }
    return ticks;
}

/**
 * Renders the skyline over its buildings as an SVG chart, with the input and
 * output data listed below it and linked to it on hover.
 * @returns An HTML fragment.
 */
export function renderSkylineChart(points: KeyPoint[], buildings: Building[]): string {
    // Number() keeps anything unexpected in input.json from reaching the markup.
    points = points.map(([x, h]) => [Number(x), Number(h)]);
    // Input files may list buildings in any order; from left to right is easier to follow.
    buildings = buildings
        .map(([l, r, h]): Building => [Number(l), Number(r), Number(h)])
        .sort((a, b) => a[0] - b[0] || a[1] - b[1]);

    const x0: number = points[0][0];
    const x1: number = points[points.length - 1][0];
    const peak: number = points.reduce((best, p, i) => p[1] > points[best][1] ? i : best, 0);
    const maxHeight: number = points[peak][1];

    const kx: number = (WIDTH - MARGIN.left - MARGIN.right) / (x1 - x0);
    const ky: number = (BASELINE - MARGIN.top) / maxHeight;
    const px = (x: number): number => Number((MARGIN.left + (x - x0) * kx).toFixed(2));
    const py = (h: number): number => Number((BASELINE - h * ky).toFixed(2));

    const yTicks: string = niceTicks(0, maxHeight, 5).map(h =>
        (h === 0 ? '' : `<line class="grid" x1="${MARGIN.left}" x2="${WIDTH - MARGIN.right}" y1="${py(h)}" y2="${py(h)}"/>`) +
        `<text x="${MARGIN.left - 10}" y="${py(h)}" dy=".35em" text-anchor="end">${h}</text>`).join('');
    const xTicks: string = niceTicks(x0, x1, 10).map(x =>
        `<text x="${px(x)}" y="${BASELINE + 20}" text-anchor="middle">${x}</text>`).join('');

    const blocks: string = buildings.map(([l, r, h]) =>
        `<rect class="building" x="${px(l)}" y="${py(h)}" width="${px(r) - px(l)}" height="${BASELINE - py(h)}"/>`).join('');

    const outline: string = `M${px(x0)} ${BASELINE}` + points.map(([x, h]) => `H${px(x)}V${py(h)}`).join('');
    const crowded: string = points.length > MAX_DOTS ? ' crowded' : '';
    const dots: string = points.map(([x, h]) =>
        `<circle class="dot key${crowded}" cx="${px(x)}" cy="${py(h)}" r="4"/>`).join('');

    const peakX: number = (px(points[peak][0]) + px(points[peak + 1][0])) / 2;
    const item = (position: string | number, h: number, i: number): string => `<li role="option" aria-selected="false" tabindex="${i === 0 ? 0 : -1}"><span><i>x</i> ${position}</span><span><i>height</i> <b>${h}</b></span></li>`;
    const inputItems: string = buildings.map(([l, r, h], i) => item(`${l} <i>to</i> ${r}`, h, i)).join('');
    const outputItems: string = points.map(([x, h], i) => item(x, h, i)).join('');
    const data: ChartData = {
        points, buildings,
        scale: { x0, x1, kx, ky, left: MARGIN.left, top: MARGIN.top, base: BASELINE, width: WIDTH },
    };

    return `<style>${STYLE}</style>
<div class="skyline">
<div class="legend"><span><i></i>Skyline</span><span><i class="block"></i>Buildings (shading builds up where they overlap)</span></div>
<div class="plot">
<svg viewBox="0 0 ${WIDTH} ${HEIGHT}" tabindex="0" role="img" aria-label="Skyline of ${buildings.length} buildings from x ${x0} to ${x1}, peaking at height ${maxHeight}. Use the left and right arrow keys to step through it.">
${yTicks}${blocks}
<path class="area" d="${outline}Z"/>
<line class="axis" x1="${MARGIN.left}" x2="${WIDTH - MARGIN.right}" y1="${BASELINE}" y2="${BASELINE}"/>
${xTicks}
<text x="${(MARGIN.left + WIDTH - MARGIN.right) / 2}" y="${HEIGHT - 6}" text-anchor="middle">Position (x)</text>
<text x="${MARGIN.left - 10}" y="12" text-anchor="end">Height</text>
<path class="outline" d="${outline}"/>${dots}
<text class="peak" x="${Math.max(MARGIN.left + 28, Math.min(WIDTH - MARGIN.right - 28, peakX))}" y="${py(maxHeight) - 12}" text-anchor="middle">Peak ${maxHeight}</text>
<g class="cursor"><rect class="band"/><line class="hair" y1="${MARGIN.top}" y2="${BASELINE}"/><circle class="dot" r="5"/></g>
</svg>
</div>
<p class="hint" aria-live="polite">Select a building to see every key point along it, or a key point to see every building there. Drag across the chart or a list to select several.</p>
<div class="data">
<section><h2>Input: ${buildings.length} buildings</h2><p>Each spans x from its left to its right edge, at one height</p><ul class="input" role="listbox" aria-multiselectable="true" aria-label="Input buildings">${inputItems}</ul></section>
<section><h2>Output: ${points.length} key points</h2><p>Where the skyline changes, and the height from there on</p><ul class="output" role="listbox" aria-multiselectable="true" aria-label="Output key points">${outputItems}</ul></section>
</div>
<div class="tip"><b></b><div></div><div></div></div>
<script>(${attachReadout})(document.currentScript.parentElement, ${JSON.stringify(data)});</script>
</div>`;
}
