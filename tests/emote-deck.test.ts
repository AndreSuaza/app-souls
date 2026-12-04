import assert from "node:assert/strict";
import { test } from "node:test";
import { resolveEmoteDeck } from "../src/logic/emote-deck";

test("el mazo inicial contiene los primeros seis stickers disponibles", () => {
  const eligible = ["a", "b", "c", "d", "e", "f", "g"];
  assert.deepEqual(resolveEmoteDeck([], eligible), eligible.slice(0, 6));
  assert.deepEqual(resolveEmoteDeck([], ["a"]), ["a"]);
  assert.deepEqual(resolveEmoteDeck([], []), []);
});

test("conserva el orden equipado y rellena huecos con stickers disponibles sin repetir", () => {
  assert.deepEqual(
    resolveEmoteDeck(["g", "revocado", "d", "g"], ["a", "b", "c", "d", "e", "f", "g", "a"]),
    ["g", "d", "a", "b", "c", "e"],
  );
  assert.deepEqual(resolveEmoteDeck(["revocado"], []), []);
});
