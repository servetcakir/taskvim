import assert from "node:assert/strict";
import test from "node:test";
import { findColumnAtPoint } from "../../src/lib/domain/column-target.ts";

const columns = new Map([
  ["todo", { left: 0, right: 100, top: 50 }],
  ["done", { left: 114, right: 214, top: 50 }],
]);

test("targets the column under the pointer, including the space below it", () => {
  assert.equal(findColumnAtPoint(columns, { x: 40, y: 80 }), "todo");
  assert.equal(findColumnAtPoint(columns, { x: 150, y: 5000 }), "done");
});

test("targets no column in a gap or above the board", () => {
  assert.equal(findColumnAtPoint(columns, { x: 107, y: 80 }), null);
  assert.equal(findColumnAtPoint(columns, { x: 40, y: 10 }), null);
});
