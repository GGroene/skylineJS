/**
 * Solves the skyline problem given a list of buildings.
 * Each building is represented as an array [left, right, height].
 * The function returns a list of key points [x, height] that define the skyline.
 * 
 * @param {number[][]} buildings - An array of buildings, each as [left, right, height].
 * @returns {number[][]} - A list of key points [x, height] representing the skyline.
 */
export function getSkyline(buildings) {
    var points = []
    var i = 0
    for (let [x1, x2, h] of buildings) {
        i++
        points.push([x1, h], [x2, -i])
    }
    points.sort((a, b) => { return a[0] - b[0] })

    var heights = [0]
    var current = []
    var res = []
    var lastx = []
    var top
    for (let [x, h] of points) {
        if (h > 0) {
            heights.push(h)
            //method 1
            // top = Math.max(...heights)
            //end
            //method 2
            top = heights[0]
            for (let i=1; i<heights.length; i++) {
                if (top < heights[i]) {top = heights[i]} 
            }
            //end
            if (x === lastx[lastx.length - 1]) {
                h = Math.max(current[current.length - 1], h)
                current.pop()
                res.pop()
                lastx.pop()
            }
            if (h === top && h !== current[current.length - 1]) {
                current.push(h)
                res.push([x, h])
                lastx.push(x)
            }
        } else {
            heights[-h] = 0
            //method 1
            // top = Math.max(...heights)
            //end
            //method 2
            top = heights[0]
            for (let i=1; i<heights.length; i++) {
                if (top < heights[i]) {top = heights[i]} 
            }
            //end
            if (x === lastx[lastx.length - 1]) {
                current.pop()
                res.pop()
                lastx.pop()
            }
            if (current[current.length - 1] > top) {
                current.push(top)
                res.push([x, top])
                lastx.push(x)
            }
        }
    }
    return res
}

