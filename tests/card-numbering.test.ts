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
  assert.deepEqual(findAvailableCardNumbers([], 3, () => 0).ranges, [
    ["0001", "0002", "0003"],
  ]);
  assert.deepEqual(findAvailableCardNumbers([], 2, () => 0.99999).ranges, [
    ["9998", "9999"],
  ]);
});

test("treats variants and numbers without leading zeros as used", () => {
  const idds = [...allExcept(700, 7012, 8000), "700", "7012-AA"];
  assert.deepEqual(findAvailableCardNumbers(idds, 1).ranges, [["8000"]]);
});

test("keeps the numbers consecutive when one gap is enough", () => {
  const idds = allExcept(10, 11, 12, 50);
  assert.deepEqual(findAvailableCardNumbers(idds, 3).ranges, [
    ["0010", "0011", "0012"],
  ]);
});

test("combines the largest gaps and closes with the tightest one", () => {
  const idds = allExcept(5, 6, 20, 21, 22, 40, 41, 42, 43, 60);
  assert.deepEqual(findAvailableCardNumbers(idds, 6).ranges, [
    ["0005", "0006"], ["0040", "0041", "0042", "0043"],
  ]);
  assert.equal(findAvailableCardNumbers(idds, 10).ranges.flat().length, 10);
});

test("reports how many numbers are left when there are not enough", () => {
  assert.deepEqual(findAvailableCardNumbers(allExcept(10, 11, 50), 4), {
    ranges: [], totalFree: 3,
  });
});

test("handles a full range", () => {
  assert.deepEqual(findAvailableCardNumbers(allExcept(), 1), {
    ranges: [], totalFree: 0,
  });
});
