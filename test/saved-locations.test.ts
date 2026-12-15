import { describe, expect, it, vi } from "vitest";
import { DEFAULT_SETTINGS } from "../src/config/defaults";
import {
  loadSessionSnapshot,
  saveSessionSnapshot,
} from "../src/lib/session/sessionSnapshot";
import {
  PROJECT_VERSION,
  createDefaultProject,
  parseProject,
  serializeProject,
} from "../src/io";
import { compareVersions } from "../src/io/migrations";
import {
  addSavedLocation,
  removeSavedLocation,
  updatePoint,
  updateSavedLocation,
} from "../src/model/commands";
import { atomicSegments } from "../src/utils/pathTraversal";
import { sortLocationsByName } from "../src/utils/savedLocations";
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

  it("are written in format 2.1.0, which 2.0.0 builds warn about", () => {
    const text = serializeProject(
      createDefaultProject(DEFAULT_ROBOT, "decode.webp"),
    );
    expect(JSON.parse(text).version).toBe("2.1.0");
    // A 2.0.0 build warns on any file newer than the version it writes.
    expect(compareVersions(PROJECT_VERSION, "2.0.0")).toBeGreaterThan(0);
  });

  it("don't make files from before them warn", () => {
    const result = parseProject(
      JSON.stringify({ ...minimal, version: "2.0.0" }),
      DEFAULT_ROBOT,
    );
    expect(result.ok && result.warnings).toEqual([]);
  });

  describe.each([
    { kind: "app storage", pretty: false },
    { kind: ".pp.json export", pretty: true },
  ])("in a $kind file", ({ pretty }) => {
    const locations = [
      { id: "loc-b", name: "spot 10", x: 30, y: 36 },
      { id: "loc-a", name: "Basket", x: 12.25, y: 130.5 },
    ];
    let doc = createDefaultProject(DEFAULT_ROBOT, "decode.webp");
    for (const location of locations) doc = addSavedLocation(location)(doc);
    const text = serializeProject(doc, { pretty });

    it("are written out in saved order", () => {
      expect(JSON.parse(text).savedLocations).toEqual(locations);
    });

    it("are read back unchanged", () => {
      const result = parseProject(text, DEFAULT_ROBOT);
      expect(result.ok && result.warnings).toEqual([]);
      expect(result.ok && result.doc.savedLocations).toEqual(locations);
    });
  });

  it("survive the session snapshot restored on reload", () => {
    const storage = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => void storage.set(key, value),
    });
    try {
      const project = addSavedLocation({ id: "a", name: "Basket", x: 1, y: 2 })(
        createDefaultProject(DEFAULT_ROBOT, "decode.webp"),
      );
      saveSessionSnapshot({
        project,
        settings: DEFAULT_SETTINGS,
        currentFilePath: null,
      });
      expect(loadSessionSnapshot()?.project.savedLocations).toEqual([
        { id: "a", name: "Basket", x: 1, y: 2 },
      ]);
    } finally {
      vi.unstubAllGlobals();
    }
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

  it("are listed by name, ignoring case, with numbers in order", () => {
    const at = (name: string, i: number) => ({ id: `${i}`, name, x: i, y: i });
    const saved = ["Top basket", "spot 10", "Spot 2", "alpha"].map(at);
    expect(sortLocationsByName(saved).map(({ name }) => name)).toEqual([
      "alpha",
      "Spot 2",
      "spot 10",
      "Top basket",
    ]);
    // The project's own list keeps its saved order.
    expect(saved.map(({ name }) => name)).toEqual([
      "Top basket",
      "spot 10",
      "Spot 2",
      "alpha",
    ]);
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
