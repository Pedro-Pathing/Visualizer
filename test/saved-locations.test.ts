import { describe, expect, it } from "vitest";
import {
  createDefaultProject,
  parseProject,
  serializeProject,
} from "../src/io";
import {
  addSavedLocation,
  removeSavedLocation,
  updatePoint,
  updateSavedLocation,
} from "../src/model/commands";
import { atomicSegments } from "../src/utils/pathTraversal";
import { MIRROR_AXIS, mirrorProject } from "../src/model/mirror";
import { DEFAULT_ROBOT } from "./support/fixtures";

const minimal = {
  startPoint: { x: 0, y: 0, headingDeg: 0 },
  lines: [],
};

function parse(project: object) {
  const result = parseProject(JSON.stringify(project), DEFAULT_ROBOT);
  if (!result.ok) throw new Error(result.error);
  return result.doc;
}

describe("saved locations", () => {
  it("default to none, including in files saved before they existed", () => {
    expect(
      createDefaultProject(DEFAULT_ROBOT, "decode.webp").savedLocations,
    ).toEqual([]);
    expect(parse(minimal).savedLocations).toEqual([]);
  });

  it("survive saving and loading", () => {
    const doc = addSavedLocation({
      id: "loc-a",
      name: "Basket",
      x: 12,
      y: 130.5,
    })(createDefaultProject(DEFAULT_ROBOT, "decode.webp"));
    expect(parse(JSON.parse(serializeProject(doc))).savedLocations).toEqual([
      { id: "loc-a", name: "Basket", x: 12, y: 130.5 },
    ]);
  });

  it("drop malformed entries and repair names and ids", () => {
    const { savedLocations } = parse({
      ...minimal,
      savedLocations: [
        { id: "a", name: " Basket ", x: 1, y: 2 },
        { id: "a", name: "", x: 3, y: 4 },
        { name: "no coordinates" },
        { x: Number.NaN, y: 1 },
        "nope",
      ],
    });
    expect(savedLocations).toHaveLength(2);
    expect(savedLocations[0]).toEqual({ id: "a", name: "Basket", x: 1, y: 2 });
    expect(savedLocations[1]).toMatchObject({ name: "Location 2", x: 3, y: 4 });
    expect(savedLocations[1].id).not.toBe("a");
  });

  it("can be renamed and removed", () => {
    let doc = createDefaultProject(DEFAULT_ROBOT, "decode.webp");
    doc = addSavedLocation({ id: "a", name: "One", x: 1, y: 1 })(doc);
    doc = addSavedLocation({ id: "b", name: "Two", x: 2, y: 2 })(doc);
    doc = updateSavedLocation("a", { name: "First" })(doc);
    doc = removeSavedLocation("b")(doc);
    expect(doc.savedLocations).toEqual([
      { id: "a", name: "First", x: 1, y: 1 },
    ]);
  });

  it("can be deleted without moving paths that end there", () => {
    let doc = createDefaultProject(DEFAULT_ROBOT, "decode.webp");
    const [path] = atomicSegments(doc.lines);
    doc = addSavedLocation({ id: "a", name: "Basket", x: 20, y: 120 })(doc);
    // Picking a saved location copies its coordinates into the end point.
    doc = updatePoint(
      { kind: "path", lineId: path.id, index: 0 },
      { x: 20, y: 120 },
    )(doc);
    doc = removeSavedLocation("a")(doc);
    expect(doc.savedLocations).toEqual([]);
    expect(atomicSegments(doc.lines)[0].endPoint).toMatchObject({
      x: 20,
      y: 120,
    });
  });

  it("are reflected when the project is mirrored", () => {
    const doc = addSavedLocation({ id: "a", name: "Left", x: 10, y: 40 })(
      createDefaultProject(DEFAULT_ROBOT, "decode.webp"),
    );
    expect(mirrorProject(doc).savedLocations).toEqual([
      { id: "a", name: "Left", x: 2 * MIRROR_AXIS - 10, y: 40 },
    ]);
  });
});
