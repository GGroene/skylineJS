export function inputmap(input) {
    var inputres = "";
    for (var i = 0; i < input.length; i++) {
        inputres += "["+input[i][0]+", "+input[i][1]+": "+input[i][2]+"]<br>"
    }
    return inputres;
}

export function exportmap(map) {
    const [maxval, mapres] = mapdata(map)

    const digits = map[map.length-1][0].toString().length;
    var htmlVisual = "";
    var j = 0;
    for (var i = 0; i < map[map.length - 1][0]; i++) {
        if (i == map[j + 1][0]) {
            j++;
        }

        var logval = "";
        for (var d = 1; d < digits; d++) {
            if (i < 10**d) {
                logval += " ";
                htmlVisual += "&nbsp";
            }
        }

        logval += i + " ";
        htmlVisual += i.toString()+":&nbsp";

        for (var m = 1; m < maxval; m++) {
            if (i < map[0][0] || map[j][1] < 10**m) {
                htmlVisual += "&nbsp";
            }
        }

        if (i < map[0][0]) {
            htmlVisual += ".&nbsp|&nbsp<br>";
            continue;
        }
        htmlVisual += (map[j][1]==0?".":map[j][1])+"&nbsp|&nbsp";

        for (var k = 0; k < map[j][1]; k++) {
            // vis += k+1+"&nbsp";
            htmlVisual += "&#x2588"+"&nbsp";
            logval += "█";
        }
        htmlVisual += "<br>";
    };
    htmlVisual += i.toString()+":&nbsp";
    for (let ii = 1; ii < maxval; ii++) {
        htmlVisual += "&nbsp";
    }
    htmlVisual += ".&nbsp|&nbsp<br>";
    htmlVisual += "<br>";
    htmlVisual += "</pre>";

    return [mapres, htmlVisual]
}

function mapdata(map) {
    var mapres = "";
    var maxval = 0;
    for (var i = 0; i < map.length; i++) {
        mapres += "["+map[i][0]+": "+map[i][1]+"]<br>"
        if (map[i][1] > maxval) {maxval = map[i][1];}
    }
    maxval = maxval.toString().length;
    return [maxval, mapres];
}


