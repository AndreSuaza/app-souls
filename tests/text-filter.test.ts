import assert from "node:assert/strict";
import test from "node:test";
import { firstSearchParams } from "../src/utils/search-params";
import {
  textContains,
  textEquals,
  textStartsWith,
} from "../src/utils/text-filter";

// MongoDB recibe el filtro como una expresión regular.
const matches = (email: string, other: string) =>
  new RegExp(`^${textEquals(email).equals}$`, "i").test(other);

test("un correo solo coincide consigo mismo", () => {
  assert.ok(matches("a.b+c@example.com", "A.B+C@example.com"));
  assert.ok(!matches("a.b@example.com", "axb@example.com"));
  assert.ok(!matches(".*", "a@example.com"));
});

test("los símbolos se buscan como texto", () => {
  for (const text of ["[(*", "(", "\\", "a|b", "$5", "x{2}", "^", "?"]) {
    assert.ok(new RegExp(textContains(text).contains).test(`1 ${text} 2`));
    assert.ok(new RegExp(`^${textStartsWith(text).startsWith}`).test(text));
  }
});

test("ignora los valores que no son texto y los caracteres nulos", () => {
  assert.equal(textEquals({ not: "" } as unknown as string).equals, "");
  assert.equal(textContains("a\0b").contains, "ab");
});

test("usa el primer valor de un parámetro repetido", () => {
  assert.deepEqual(
    firstSearchParams({ text: ["a", "b"], page: "2", limit: undefined }),
    { text: "a", page: "2", limit: undefined },
  );
});
