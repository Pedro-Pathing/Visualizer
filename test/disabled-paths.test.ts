import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS } from "../src/config/defaults";
import { parseProject, serializeProject, type ProjectDoc } from "../src/io";
import {
  generateJavaCode,
  generatePointsArray,
  generateSequentialCommandCode,
} from "../src/lib/codegen";
import type { AtomicPath, Path, SequenceItem, StartPose } from "../src/types";
import { createSegment, normalizePaths } from "../src/utils/normalize";
import {
  drivenPaths,
  flattenToAtomicSegments,
  groupPaths,
  isPathDisabled,
} from "../src/utils/pathTraversal";
import { calculatePathTime } from "../src/utils/timeCalculator";
import { DEFAULT_ROBOT } from "./support/fixtures";

const start: StartPose = { x: 10, y: 10, headingDeg: 0 };

/** A straight path to (x, y) with a fixed id, optionally disabled. */
function path(id: string, x: number, y: number, disabled = false): AtomicPath {
  const segment = { ...createSegment(x, y), id, name: id };
  return disabled ? { ...segment, disabled: true } : segment;
}

const sequenceOf = (lines: AtomicPath[]): SequenceItem[] =>
  lines.map((line) => ({ kind: "path", lineId: line.id }));

const starts = (lines: Path[], includeDisabled = false) =>
  flattenToAtomicSegments(start, lines, { includeDisabled }).map(
    ({ line, start: from, disabled }) => ({
      id: line.id,
      from: [from.x, from.y],
      disabled,
    }),
  );

describe("disabled paths", () => {
  it("are skipped, and the next path starts where the last enabled one ended", () => {
    const lines = [
      path("a", 20, 20),
      path("b", 30, 30, true),
      path("c", 40, 40),
    ];
    expect(starts(lines)).toEqual([
      { id: "a", from: [10, 10], disabled: false },
      { id: "c", from: [20, 20], disabled: false },
    ]);
  });

  it("are still listed for drawing, starting where they would if enabled", () => {
    const lines = [
      path("a", 20, 20),
      path("b", 30, 30, true),
      path("c", 40, 40),
    ];
    expect(starts(lines, true)).toEqual([
      { id: "a", from: [10, 10], disabled: false },
      { id: "b", from: [20, 20], disabled: true },
      { id: "c", from: [20, 20], disabled: false },
    ]);
  });

  it("let one file hold two alternative endings", () => {
    const ending = (useFirst: boolean) => [
      path("a", 20, 20),
      path("end1", 30, 50, !useFirst),
      path("end2", 50, 30, useFirst),
    ];
    expect(starts(ending(true)).map(({ id, from }) => [id, from])).toEqual([
      ["a", [10, 10]],
      ["end1", [20, 20]],
    ]);
    expect(starts(ending(false)).map(({ id, from }) => [id, from])).toEqual([
      ["a", [10, 10]],
      ["end2", [20, 20]],
    ]);
  });

  it("cover every path inside a disabled group", () => {
    let lines: Path[] = [
      path("a", 20, 20),
      path("b", 30, 30),
      path("c", 40, 40),
    ];
    lines = groupPaths(lines, ["b", "c"]);
    lines = lines.map((node) =>
      node.kind === "compound" ? { ...node, disabled: true } : node,
    );
    expect(starts(lines).map(({ id }) => id)).toEqual(["a"]);
    expect(isPathDisabled(lines, "c")).toBe(true);
    expect(isPathDisabled(lines, "a")).toBe(false);
    // The emptied group goes too, so code export never writes an empty path().
    expect(drivenPaths(lines)).toEqual([lines[0]]);
  });

  it("leave a group with its enabled paths when only some are disabled", () => {
    let lines: Path[] = [
      path("a", 20, 20),
      path("b", 30, 30, true),
      path("c", 40, 40),
    ];
    lines = groupPaths(lines, ["a", "b", "c"]);
    const [group] = drivenPaths(lines);
    expect(
      group.kind === "compound" && group.segments.map(({ id }) => id),
    ).toEqual(["a", "c"]);
  });

  it("change nothing when none are disabled", () => {
    const lines = [path("a", 20, 20), path("b", 30, 30)];
    expect(drivenPaths(lines)).toBe(lines);
  });

  it("are left out of code export", () => {
    const lines = [path("keep", 20, 20), path("skip", 123.5, 77.25, true)];
    for (const source of [
      generateJavaCode(start, lines, "full", false),
      generateSequentialCommandCode(start, lines, null, sequenceOf(lines)),
      generatePointsArray(start, lines),
    ]) {
      expect(source).not.toContain("123.5");
      expect(source).not.toContain("77.25");
    }
  });

  it("export nothing to drive when every path is disabled", () => {
    const lines = [path("a", 20, 20, true)];
    expect(generatePointsArray(start, lines)).toBe("[(10.0, 10.0)]");
    expect(() => generateJavaCode(start, lines, "full", false)).not.toThrow();
  });

  it("don't add time or distance to playback", () => {
    const enabled = [path("a", 20, 20), path("c", 40, 40)];
    const withDisabled = [
      path("a", 20, 20),
      path("b", 90, 90, true),
      path("c", 40, 40),
    ];
    const expected = calculatePathTime(
      start,
      enabled,
      DEFAULT_SETTINGS,
      sequenceOf(enabled),
    );
    const actual = calculatePathTime(
      start,
      withDisabled,
      DEFAULT_SETTINGS,
      sequenceOf(withDisabled),
    );
    expect(actual.totalTime).toBeCloseTo(expected.totalTime, 9);
    expect(actual.totalDistance).toBeCloseTo(expected.totalDistance, 9);
    // Without a saved sequence, the default order skips them too.
    expect(
      calculatePathTime(start, withDisabled, DEFAULT_SETTINGS).totalDistance,
    ).toBeCloseTo(expected.totalDistance, 9);
  });

  it("stay disabled through saving and loading, and only mark the ones that are", () => {
    const lines = [path("a", 20, 20), path("b", 30, 30, true)];
    const doc: ProjectDoc = {
      startPoint: start,
      lines,
      shapes: [],
      sequence: sequenceOf(lines),
      fieldPoints: [],
      savedLocations: [],
      robot: DEFAULT_ROBOT,
      activePaths: [],
    };
    const text = serializeProject(doc, { pretty: true });
    const result = parseProject(text, DEFAULT_ROBOT);
    if (!result.ok) throw new Error(result.error);
    const [a, b] = result.doc.lines;
    expect("disabled" in a).toBe(false);
    expect(b.disabled).toBe(true);
    // Normalizing a file without the flag doesn't add it.
    expect(
      "disabled" in normalizePaths([{ endPoint: { x: 1, y: 2 } }])[0],
    ).toBe(false);
  });
});
