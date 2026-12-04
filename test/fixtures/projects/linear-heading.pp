{
  "startPoint": { "x": 56, "y": 8, "headingDeg": 90, "locked": false },
  "lines": [
    {
      "kind": "atomic",
      "id": "line-drive-up",
      "name": "Drive Up",
      "endPoint": { "x": 56, "y": 36 },
      "controlPoints": [],
      "heading": { "type": "constant", "degrees": 90 },
      "color": "#ffc516",
      "locked": false,
      "waitBeforeMs": 0,
      "waitAfterMs": 0,
      "waitBeforeName": "",
      "waitAfterName": ""
    },
    {
      "kind": "atomic",
      "id": "line-turn-left",
      "name": "Turn Left",
      "endPoint": { "x": 36, "y": 36 },
      "controlPoints": [],
      "heading": { "type": "linear", "startDeg": 90, "endDeg": 180 },
      "color": "#16c5ff",
      "locked": false,
      "waitBeforeMs": 0,
      "waitAfterMs": 0,
      "waitBeforeName": "",
      "waitAfterName": ""
    },
    {
      "kind": "atomic",
      "id": "line-drive-back",
      "name": "Drive Back",
      "endPoint": { "x": 56, "y": 8 },
      "controlPoints": [],
      "heading": { "type": "linear", "startDeg": 0, "endDeg": 90 },
      "color": "#c516ff",
      "locked": false,
      "waitBeforeMs": 0,
      "waitAfterMs": 0,
      "waitBeforeName": "",
      "waitAfterName": ""
    }
  ],
  "shapes": [],
  "sequence": [
    { "kind": "path", "lineId": "line-drive-up" },
    { "kind": "path", "lineId": "line-turn-left" },
    { "kind": "path", "lineId": "line-drive-back" }
  ],
  "fieldPoints": [],
  "version": "1.5.0",
  "timestamp": "2026-10-01T00:00:00.000Z"
}
