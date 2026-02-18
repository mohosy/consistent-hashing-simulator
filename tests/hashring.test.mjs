import test from "node:test";
import assert from "node:assert/strict";

import {
  ConsistentHashRing,
  compareAssignments,
  generateKeys
} from "../src/hashring.js";

test("consistent mapping for same ring", () => {
  const ring = new ConsistentHashRing(["a", "b", "c"], 64);
  const node1 = ring.getNode("user:1234");
  const node2 = ring.getNode("user:1234");
  assert.equal(node1, node2);
});

test("adding one node remaps minority of keys", () => {
  const keys = generateKeys(3000, 13);
  const before = new ConsistentHashRing(["a", "b", "c"], 128);
  const beforeMap = before.assign(keys);

  before.addNode("d");
  const afterMap = before.assign(keys);
  const delta = compareAssignments(beforeMap, afterMap);

  assert.ok(delta.movedRatio > 0);
  assert.ok(delta.movedRatio < 0.45);
});

test("distribution counts sum to key count", () => {
  const keys = generateKeys(777, 3);
  const ring = new ConsistentHashRing(["n1", "n2", "n3", "n4"], 64);
  const dist = ring.distribution(keys);

  let sum = 0;
  for (const value of dist.values()) {
    sum += value;
  }
  assert.equal(sum, 777);
});

test("removeNode handles missing id", () => {
  const ring = new ConsistentHashRing(["n1", "n2"], 32);
  assert.equal(ring.removeNode("nX"), false);
  assert.equal(ring.nodes.length, 2);
});

test("compareAssignments computes ratio", () => {
  const before = new Map([
    ["k1", "a"],
    ["k2", "a"],
    ["k3", "b"]
  ]);
  const after = new Map([
    ["k1", "a"],
    ["k2", "b"],
    ["k3", "b"]
  ]);
  const delta = compareAssignments(before, after);
  assert.equal(delta.total, 3);
  assert.equal(delta.moved, 1);
  assert.equal(delta.movedRatio, 1 / 3);
});
