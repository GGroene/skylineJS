locally developed implementation of the skyline problem from leetcode, written in TypeScript and run with [Bun](https://bun.sh)

to start the server, make sure bun is installed and run the following command from the terminal:

`bun start`

To stop running the server, terminate the process (`Ctrl+C` on a unix terminal). Started this way, the server does not pick up code changes until it is restarted.

For development, use `bun dev` instead: it restarts the server when a source file changes, and reloads open pages when the code or an input file changes.

Bun runs the TypeScript directly, so there is no build step. To check the types, run `bun install` once and then `bun typecheck`.

`bun test` checks the algorithm, including every file in `inputs`, against a brute-force solution. GitHub Actions runs the type check, the tests and a smoke test of the server on every pull request and every push to `master`.

the skyline is drawn at `http://localhost:42069` as an SVG chart on top of the "buildings" that form it, with the input buildings (left edge, right edge and height) and the output points (x and height) listed below. Chart and lists are linked: hover over a position in the chart to highlight its data, or over an entry in the lists to find it in the chart. Click an entry to select it: the other list then highlights every key point along that building, or every building at that key point's x. Clicking the chart selects the key point that starts that stretch of skyline. The selection stays until you select something else, click elsewhere or press Escape. Drag across the chart to select every key point in that range, or across list entries (or Shift-click) to select those, and hold Ctrl or Cmd to add or remove entries. The chart can also be focused and stepped through with the left/right arrow keys.

The links above the chart switch between the input files in the `inputs` folder:

- `city`: a small city with a bridge, twin towers and a harbour
- `edge-cases`: one group of buildings per tricky case, such as identical buildings, shared edges, equal heights that should merge, hidden buildings, gaps of 1, negative positions and fractions
- `megacity`: 150 heavily overlapping buildings
- `original`: the small sample the project started with

`edge-cases` and `megacity` are deliberately not sorted by left edge in the file; the page lists them from left to right. To add your own, put another `.json` file with a list of `[left, right, height]` buildings in that folder and reload the page.
