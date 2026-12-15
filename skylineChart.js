const WIDTH = 1080;
const HEIGHT = 440;
const MARGIN = { top: 32, right: 24, bottom: 48, left: 60 };
const BASELINE = HEIGHT - MARGIN.bottom;

/** Above this many key points the dots would touch, so only the line is drawn. */
const MAX_DOTS = 60;

const STYLE = `
:root { color-scheme: light dark; }
.skyline {
    --surface: #ffffff; --ink: #191919; --ink-2: #666666;
    --grid: #e7e7e7; --axis: #c2c2c2; --ring: rgba(11,11,11,.1);
    --line: #257de0;
    position: relative; box-sizing: border-box; max-width: 1128px;
    padding: 20px 24px; border-radius: 12px;
    background: var(--surface); color: var(--ink); box-shadow: 0 0 0 1px var(--ring);
}
@media (prefers-color-scheme: dark) {
    .skyline {
        --surface: #191919; --ink: #efefef; --ink-2: #9c9c9c;
        --grid: #303030; --axis: #474747; --ring: rgba(255,255,255,.1);
        --line: #338ced;
    }
}
.skyline .legend { display: flex; flex-wrap: wrap; gap: 4px 20px; margin-bottom: 12px; font-size: 13px; color: var(--ink-2); }
.skyline .legend span { display: inline-flex; align-items: center; gap: 8px; }
.skyline .legend i { width: 16px; height: 2px; border-radius: 1px; background: var(--line); }
.skyline .legend .block { height: 12px; border-radius: 2px; background: var(--ink-2); opacity: .35; }
.skyline .plot { overflow-x: auto; }
.skyline svg { display: block; width: 100%; min-width: 680px; height: auto; border-radius: 6px; font-family: inherit; }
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
.skyline .cursor { visibility: hidden; pointer-events: none; }
.skyline .cursor .band { fill: var(--line); fill-opacity: .16; }
.skyline .cursor .hair { stroke: var(--ink-2); }
.skyline .tip {
    position: absolute; top: 0; left: 0; visibility: hidden; pointer-events: none; white-space: nowrap;
    padding: 8px 12px; border-radius: 8px; font-size: 12px; line-height: 1.5; color: var(--ink-2);
    background: var(--surface); box-shadow: 0 0 0 1px var(--ring), 0 4px 16px rgba(0,0,0,.16);
}
.skyline .tip b { display: block; font-size: 15px; color: var(--ink); }
.skyline .data { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr)); gap: 24px 40px; margin-top: 24px; }
.skyline h2 { margin: 0 0 4px; font-size: 14px; }
.skyline .data p { margin: 0 0 8px; font-size: 12px; color: var(--ink-2); }
.skyline ul { columns: var(--cell); column-gap: 12px; margin: 0 -6px; padding: 0; list-style: none; font-size: 12px; }
.skyline .input { --cell: 210px; }
.skyline .output { --cell: 150px; }
.skyline li { display: flex; break-inside: avoid; justify-content: space-between; gap: 12px; font-variant-numeric: tabular-nums; padding: 3px 6px; border-radius: 4px; white-space: nowrap; cursor: default; }
.skyline li i { font-style: normal; color: var(--ink-2); }
.skyline li b { display: inline-block; min-width: 3ch; text-align: right; }
.skyline li.on, .skyline li.on i { background: var(--line); color: #ffffff; }
`;

/**
 * Browser-side readout that links the chart to the data listed below it: pointing
 * at either one highlights the other. Serialised into the page with toString(),
 * so it must not reference anything outside its own body.
 */
function attachReadout(root, { points, buildings, scale }) {
    const svg = root.querySelector('svg');
    const cursor = root.querySelector('.cursor');
    const band = cursor.querySelector('.band');
    const hair = cursor.querySelector('.hair');
    const dot = cursor.querySelector('.dot');
    const tip = root.querySelector('.tip');
    const blocks = [...root.querySelectorAll('.building')];
    const inputs = [...root.querySelectorAll('.input li')];
    const outputs = [...root.querySelectorAll('.output li')];
    const px = x => scale.left + (x - scale.x0) * scale.kx;
    const py = h => scale.base - h * scale.ky;
    const count = n => n + (n === 1 ? ' building' : ' buildings');
    let selected = 0;

    /** Highlights buildings and a key point (index, or -1 for none) in chart and lists. */
    function mark(isOn, point) {
        buildings.forEach((building, i) => {
            const on = isOn(building, i);
            blocks[i].classList.toggle('on', on);
            inputs[i].classList.toggle('on', on);
        });
        outputs.forEach((item, i) => item.classList.toggle('on', i === point));
    }

    /** Moves the crosshair to (x, height), shades start to end, and fills the tooltip. */
    function place(x, height, start, end, lines) {
        band.setAttribute('x', px(start));
        band.setAttribute('width', px(end) - px(start));
        band.setAttribute('y', py(height));
        band.setAttribute('height', scale.base - py(height));
        hair.setAttribute('x1', px(x));
        hair.setAttribute('x2', px(x));
        dot.setAttribute('cx', px(x));
        dot.setAttribute('cy', py(height));
        lines.forEach((line, i) => { tip.children[i].textContent = line; });

        const box = svg.getBoundingClientRect();
        const outer = root.getBoundingClientRect();
        const ratio = box.width / scale.width;
        const at = box.left - outer.left + px(x) * ratio;
        const flip = at + 16 + tip.offsetWidth > outer.width;
        const left = Math.max(0, flip ? at - 16 - tip.offsetWidth : at + 16);
        const top = box.top - outer.top + scale.top * ratio;
        tip.style.transform = 'translate(' + left + 'px,' + top + 'px)';
        cursor.style.visibility = tip.style.visibility = 'visible';
    }

    function showPosition(x) {
        selected = 0;
        while (selected < points.length - 2 && points[selected + 1][0] <= x) selected++;
        const [start, height] = points[selected];
        const end = points[selected + 1][0];
        const covers = ([l, r]) => l <= x && x < r;
        mark(covers, selected);
        place(x, height, start, end,
            ['Height ' + height, 'x ' + start + ' to ' + end, count(buildings.filter(covers).length) + ' here']);
    }

    function showBuilding(i) {
        const [l, r, h] = buildings[i];
        mark((_, n) => n === i, -1);
        place((l + r) / 2, h, l, l, ['Height ' + h, 'x ' + l + ' to ' + r, 'Building ' + (i + 1) + ' of ' + buildings.length]);
    }

    function showPoint(i) {
        const [x, h] = points[i];
        const end = i + 1 < points.length ? points[i + 1][0] : x;
        mark(() => false, i);
        place(x, h, x, end, ['Height ' + h, 'from x ' + x, 'Key point ' + (i + 1) + ' of ' + points.length]);
    }

    function hide() {
        mark(() => false, -1);
        cursor.style.visibility = tip.style.visibility = 'hidden';
    }

    function showSegment(i) {
        const n = Math.max(0, Math.min(points.length - 2, i));
        showPosition((points[n][0] + points[n + 1][0]) / 2);
    }

    function onPointer(event) {
        const box = svg.getBoundingClientRect();
        const x = scale.x0 + ((event.clientX - box.left) * scale.width / box.width - scale.left) / scale.kx;
        showPosition(Math.max(scale.x0, Math.min(scale.x1, x)));
    }

    inputs.forEach((item, i) => item.addEventListener('pointerenter', () => showBuilding(i)));
    outputs.forEach((item, i) => item.addEventListener('pointerenter', () => showPoint(i)));
    root.querySelectorAll('.data ul').forEach(list => list.addEventListener('pointerleave', hide));
    svg.addEventListener('pointermove', onPointer);
    svg.addEventListener('pointerdown', onPointer);
    svg.addEventListener('pointerleave', hide);
    svg.addEventListener('focus', () => { if (svg.matches(':focus-visible')) showSegment(selected); });
    svg.addEventListener('blur', hide);
    svg.addEventListener('keydown', event => {
        const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
        if (event.key === 'Escape') hide();
        if (!step) return;
        event.preventDefault();
        showSegment(selected + step);
    });
}

/**
 * Picks round tick values covering [min, max].
 * @param {number} min
 * @param {number} max
 * @param {number} target - Approximate number of intervals.
 * @returns {number[]}
 */
function niceTicks(min, max, target) {
    const raw = (max - min) / target;
    const power = 10 ** Math.floor(Math.log10(raw));
    const step = [1, 2, 5, 10].find(m => m * power >= raw) * power;
    const ticks = [];
    for (let i = Math.ceil(min / step); i * step <= max; i++) {
        ticks.push(Number((i * step).toPrecision(12)));
    }
    return ticks;
}

/**
 * Renders the skyline over its buildings as an SVG chart, with the input and
 * output data listed below it and linked to it on hover.
 * @param {number[][]} points - Skyline key points as [x, height].
 * @param {number[][]} buildings - Buildings as [left, right, height].
 * @returns {string} HTML fragment.
 */
export function renderSkylineChart(points, buildings) {
    // Number() keeps anything unexpected in input.json from reaching the markup.
    points = points.map(p => p.map(Number));
    buildings = buildings.map(b => b.map(Number));

    const x0 = points[0][0];
    const x1 = points[points.length - 1][0];
    const peak = points.reduce((best, p, i) => p[1] > points[best][1] ? i : best, 0);
    const maxHeight = points[peak][1];

    const kx = (WIDTH - MARGIN.left - MARGIN.right) / (x1 - x0);
    const ky = (BASELINE - MARGIN.top) / maxHeight;
    const px = x => Number((MARGIN.left + (x - x0) * kx).toFixed(2));
    const py = h => Number((BASELINE - h * ky).toFixed(2));

    const yTicks = niceTicks(0, maxHeight, 5).map(h =>
        (h === 0 ? '' : `<line class="grid" x1="${MARGIN.left}" x2="${WIDTH - MARGIN.right}" y1="${py(h)}" y2="${py(h)}"/>`) +
        `<text x="${MARGIN.left - 10}" y="${py(h)}" dy=".35em" text-anchor="end">${h}</text>`).join('');
    const xTicks = niceTicks(x0, x1, 10).map(x =>
        `<text x="${px(x)}" y="${BASELINE + 20}" text-anchor="middle">${x}</text>`).join('');

    const blocks = buildings.map(([l, r, h]) =>
        `<rect class="building" x="${px(l)}" y="${py(h)}" width="${px(r) - px(l)}" height="${BASELINE - py(h)}"/>`).join('');

    const outline = `M${px(x0)} ${BASELINE}` + points.map(([x, h]) => `H${px(x)}V${py(h)}`).join('');
    const dots = points.length > MAX_DOTS ? '' : points.map(([x, h]) =>
        `<circle class="dot" cx="${px(x)}" cy="${py(h)}" r="4"/>`).join('');

    const peakX = (px(points[peak][0]) + px(points[peak + 1][0])) / 2;
    const item = (position, h) => `<li><span><i>x</i> ${position}</span><span><i>height</i> <b>${h}</b></span></li>`;
    const inputItems = buildings.map(([l, r, h]) => item(`${l} <i>to</i> ${r}`, h)).join('');
    const outputItems = points.map(([x, h]) => item(x, h)).join('');
    const data = JSON.stringify({
        points, buildings,
        scale: { x0, x1, kx, ky, left: MARGIN.left, top: MARGIN.top, base: BASELINE, width: WIDTH },
    });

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
<div class="data">
<section><h2>Input: ${buildings.length} buildings</h2><p>Each spans x from its left to its right edge, at one height</p><ul class="input">${inputItems}</ul></section>
<section><h2>Output: ${points.length} key points</h2><p>Where the skyline changes, and the height from there on</p><ul class="output">${outputItems}</ul></section>
</div>
<div class="tip"><b></b><div></div><div></div></div>
<script>(${attachReadout})(document.currentScript.parentElement, ${data});</script>
</div>`;
}
