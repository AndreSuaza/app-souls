import assert from "node:assert/strict";
import { test } from "node:test";
import {
  findAvailableCardNumbers,
  formatCardNumber,
} from "../src/logic/card-numbering";

const allExcept = (...free: number[]) =>
  Array.from({ length: 9999 }, (_, index) => index + 1)
    .filter((value) => !free.includes(value))
    .map(formatCardNumber);

test("returns consecutive four-digit numbers", () => {
  assert.deepEqual(findAvailableCardNumbers([], 3, () => 0).numbers, [
    "0001", "0002", "0003",
  ]);
  assert.deepEqual(findAvailableCardNumbers([], 2, () => 0.99999).numbers, [
    "9998", "9999",
  ]);
});

test("treats variants and numbers without leading zeros as used", () => {
  const idds = [...allExcept(700, 7012, 8000), "700", "7012-AA"];
  assert.deepEqual(findAvailableCardNumbers(idds, 1).numbers, ["8000"]);
});

test("reports the largest block when the quantity does not fit", () => {
  const idds = allExcept(10, 11, 12, 50);
  assert.deepEqual(findAvailableCardNumbers(idds, 4), {
    numbers: [], largestBlock: 3,
  });
  assert.deepEqual(findAvailableCardNumbers(idds, 3).numbers, [
    "0010", "0011", "0012",
  ]);
});

test("handles a full range", () => {
  assert.deepEqual(findAvailableCardNumbers(allExcept(), 1), {
    numbers: [], largestBlock: 0,
  });
});
