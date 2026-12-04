import { describe, expect, it } from "vitest";
import { generateJavaCode } from "../src/lib/codegen";
import type { Heading, Path, StartPose } from "../src/types";

// A linear path after the first gets its own start pose only when the previous
// end pose prints a different heading. These tests pin down when one is added.

const startPoint: StartPose = { x: 0, y: 0, headingDeg: 0 };

const constant = (degrees: number): Heading => ({ type: "constant", degrees });
const linear = (startDeg: number, endDeg: number): Heading => ({
  type: "linear",
  startDeg,
  endDeg,
});
const tangential = (reverse = false): Heading => ({
  type: "tangential",
  reverse,
});

function path(name: string, x: number, y: number, heading: Heading): Path {
  return {
    kind: "atomic",
    id: name,
    color: "#ff0000",
    name,
    endPoint: { x, y },
    controlPoints: [],
    heading,
  };
}

/** Each declared pose, by name, as the "x, y, heading" it prints. */
function poses(lines: Path[]): Record<string, string> {
  const code = generateJavaCode(startPoint, lines, "class", false);
  const out: Record<string, string> = {};
  for (const match of code.matchAll(
    /Pose (\w+) = poseFactory\.of\(([^)]*)\)/g,
  )) {
    out[match[1]] = match[2];
  }
  return out;
}

function code(lines: Path[]): string {
  return generateJavaCode(startPoint, lines, "class", false);
}

// "first" runs from (0, 0) up the y axis to (0, 20), so its tangent is 90°.
const first = (heading: Heading) => path("first", 0, 20, heading);

describe("start pose of a linear path", () => {
  it("is the previous end pose when the headings match", () => {
    const lines = [first(constant(90)), path("next", 20, 20, linear(90, 0))];
    expect(poses(lines)).not.toHaveProperty("nextStart");
    expect(code(lines)).toContain(".linear(first, next)");
  });

  it("is a new pose at the previous end when the headings differ", () => {
    const lines = [first(constant(90)), path("next", 20, 20, linear(45, 0))];
    expect(poses(lines).nextStart).toBe("0, 20, 45");
    expect(code(lines)).toContain(".linear(nextStart, next)");
  });

  it("follows the previous linear path's end heading", () => {
    const lines = [first(linear(0, 90)), path("next", 20, 20, linear(90, 0))];
    expect(poses(lines)).not.toHaveProperty("nextStart");
    expect(code(lines)).toContain(".linear(first, next)");
  });

  it("follows the tangent where a tangential path ends", () => {
    const lines = [first(tangential()), path("next", 20, 20, linear(90, 0))];
    expect(poses(lines).first).toBe("0, 20, 90");
    expect(poses(lines)).not.toHaveProperty("nextStart");
    expect(code(lines)).toContain(".linear(first, next)");
  });

  it("follows the reversed tangent where a reversed tangential path ends", () => {
    const lines = [
      first(tangential(true)),
      path("next", 20, 20, linear(-90, 0)),
    ];
    expect(poses(lines).first).toBe("0, 20, -90");
    expect(poses(lines)).not.toHaveProperty("nextStart");
  });

  it("is added when a tangential path ends at another angle", () => {
    const lines = [first(tangential()), path("next", 20, 20, linear(0, 90))];
    expect(poses(lines).nextStart).toBe("0, 20, 0");
    expect(code(lines)).toContain(".linear(nextStart, next)");
  });

  it("follows the heading where a piecewise path ends", () => {
    // Holds 0° for the first half, then turns linearly to 45°.
    const piecewise: Heading = {
      type: "piecewise",
      piecewiseHeading: {
        segments: [
          {
            startProgress: 0,
            endProgress: 0.5,
            interpolationType: "constant",
            parameters: { degrees: 0 },
          },
          {
            startProgress: 0.5,
            endProgress: 1,
            interpolationType: "linear",
            parameters: { startDeg: 0, endDeg: 45 },
          },
        ],
      },
    };

    const same = [first(piecewise), path("next", 20, 20, linear(45, 0))];
    expect(poses(same).first).toBe("0, 20, 45");
    expect(poses(same)).not.toHaveProperty("nextStart");
    expect(code(same)).toContain(".linear(first, next)");

    const different = [first(piecewise), path("next", 20, 20, linear(90, 0))];
    expect(poses(different).nextStart).toBe("0, 20, 90");
    expect(code(different)).toContain(".linear(nextStart, next)");
  });

  it("follows the pose a group of paths ends on", () => {
    const sweep = (heading?: Heading): Path => ({
      kind: "compound",
      id: "sweep",
      color: "#00ff00",
      name: "sweep",
      heading,
      segments: [
        path("one", 20, 0, constant(0)),
        path("two", 20, 20, constant(90)),
      ],
    });

    // With or without a heading of its own, the group's last printed pose is
    // its last path's, and that is what the next path's start is checked
    // against.
    for (const group of [sweep(), sweep(tangential())]) {
      const same = [group, path("next", 40, 20, linear(90, 0))];
      expect(poses(same)).not.toHaveProperty("nextStart");
      expect(code(same)).toContain(".linear(two, next)");

      const different = [group, path("next", 40, 20, linear(0, 90))];
      expect(poses(different).nextStart).toBe("20, 20, 0");
      expect(code(different)).toContain(".linear(nextStart, next)");
    }
  });

  it("treats headings that print the same as the same", () => {
    const same = [
      first(constant(90)),
      path("next", 20, 20, linear(90.00001, 0)),
    ];
    expect(poses(same)).not.toHaveProperty("nextStart");

    const different = [
      first(constant(90)),
      path("next", 20, 20, linear(90.001, 0)),
    ];
    expect(poses(different).nextStart).toBe("0, 20, 90.001");
  });

  it("sets the start pose's heading instead for the first path", () => {
    const lines = [path("next", 20, 0, linear(30, 0))];
    expect(poses(lines)).not.toHaveProperty("nextStart");
    expect(poses(lines).start).toBe("0, 0, 30");
    expect(code(lines)).toContain(".linear(start, next)");
  });

  it("is never added for headings that do not read a start pose", () => {
    const lines = [
      first(constant(0)),
      path("a", 20, 20, constant(45)),
      path("b", 40, 20, tangential()),
    ];
    expect(Object.keys(poses(lines))).toEqual(["start", "first", "a", "b"]);
  });
});
