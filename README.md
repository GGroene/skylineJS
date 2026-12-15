locally developed implementation of the skyline problem from leetcode using node.js

to start the node.js server, use the command, make sure node is installed and run one of the following commands from the terminal:

`node main.js` or `npm start`.

To stop running the server, terminate the process (`Ctrl+C` on a unix terminal). Started this way, the server does not pick up code changes until it is restarted.

For development, use `npm run dev` instead: it restarts the server when a source file changes, and reloads open pages when the code or `input.json` changes.

the skyline is drawn at `http://localhost:42069` as an SVG chart on top of the "buildings" that form it, with the input buildings (left edge, right edge and height) and the output points (x and height) listed below. Chart and lists are linked: hover over a position in the chart to highlight its data, or over an entry in the lists to find it in the chart. Click an entry to select it: the other list then highlights every key point along that building, or every building at that key point's x. Clicking the chart selects the key point that starts that stretch of skyline. The selection stays until you select something else, click elsewhere or press Escape. Drag across entries (or Shift-click) to select a range, and hold Ctrl or Cmd to add or remove entries. The chart can also be focused and stepped through with the left/right arrow keys.
