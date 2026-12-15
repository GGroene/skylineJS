locally developed implementation of the skyline problem from leetcode using node.js

to start the node.js server, use the command, make sure node is installed and run one of the following commands from the terminal:

`node main.js` or `npm start`.

To stop running the server, terminate the process (`Ctrl+C` on a unix terminal). The server does not auto-update written changes during its operation so to test new features, restart the server.

the input data and the resulting `[x, height]` points are printed side by side to `http://localhost:42069` in a very basic HTML style in a monospaced font. Below this, the skyline is drawn as an SVG chart on top of the "buildings" that form it. Hover over the chart (or focus it and use the left/right arrow keys) to read the height at each position.
