import assert from "node:assert/strict";
import * as crypto from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import { ModuleKind, ScriptTarget, transpileModule } from "typescript";
import { canViewDeck } from "../src/lib/deck-visibility";
import { consumeRateLimit, getClientIp, refundRateLimit } from "../src/lib/rate-limit";

type AccountSession = typeof import("../src/lib/account-session");

// Ejecuta el módulo real con una base simulada: nunca conecta a MongoDB.
const fixture = () => {
  const user = { id: "u1", role: "player", status: "active", nickname: "uno", password: "hash-1" };
  const state = { now: 1_000, reads: 0, down: false, user: user as typeof user | null };
  const compiled = transpileModule(
    readFileSync(resolve(__dirname, "../src/lib/account-session.ts"), "utf8"),
    { compilerOptions: { module: ModuleKind.CommonJS, target: ScriptTarget.ES2022 } },
  ).outputText;
  const exports = {} as AccountSession;
  runInNewContext(compiled, {
    exports,
    require: (name: string) =>
      name === "node:crypto"
        ? crypto
        : {
            prisma: {
              user: {
                findUnique: async () => {
                  state.reads += 1;
                  if (state.down) throw new Error("sin conexión");
                  return state.user && { ...state.user };
                },
              },
            },
          },
    process: { env: { NEXTAUTH_SECRET: "secreto-de-prueba" } },
    Date: { now: () => state.now },
    console: { error: () => {} },
  });
  return { session: exports, state, user };
};

test("revokes sessions after a password change or a ban", async () => {
  const { session, state, user } = fixture();
  const stamp = session.getCredentialStamp("hash-1");
  assert.equal((await session.checkAccountSession("u1", stamp)).result, "valid");

  user.password = "hash-2";
  state.now += 11_000;
  assert.equal((await session.checkAccountSession("u1", stamp)).result, "revoked");

  const renewed = session.getCredentialStamp("hash-2");
  assert.equal((await session.checkAccountSession("u1", renewed)).result, "valid");
  user.status = "banned";
  state.now += 11_000;
  assert.equal((await session.checkAccountSession("u1", renewed)).result, "revoked");
});

test("does not expose the password hash and returns the current role", async () => {
  const { session, state, user } = fixture();
  const stamp = session.getCredentialStamp("hash-1");
  user.role = "admin";
  state.now += 11_000;
  const check = await session.checkAccountSession("u1", stamp);
  assert.equal(check.result === "valid" && check.account.role, "admin");
  assert.equal(JSON.stringify(check).includes("hash-1"), false);
});

test("rejects old tokens and keeps sessions when the database is down", async () => {
  const { session, state } = fixture();
  assert.equal((await session.checkAccountSession("u1", undefined)).result, "revoked");
  state.down = true;
  assert.equal(
    (await session.checkAccountSession("u1", session.getCredentialStamp("hash-1"))).result,
    "unavailable",
  );
});

test("accepts a new password immediately even with a cached account", async () => {
  const { session, user } = fixture();
  await session.checkAccountSession("u1", session.getCredentialStamp("hash-1"));
  user.password = "hash-2";
  assert.equal(
    (await session.checkAccountSession("u1", session.getCredentialStamp("hash-2"))).result,
    "valid",
  );
});

test("applies a change immediately when the app forgets the account", async () => {
  const { session, user } = fixture();
  const stamp = session.getCredentialStamp("hash-1");
  await session.checkAccountSession("u1", stamp);
  user.password = "hash-2";
  session.forgetAccountState("u1");
  assert.equal((await session.checkAccountSession("u1", stamp)).result, "revoked");
});

test("limits failures, refunds successes and resets after the window", () => {
  const rules = [{ key: "prueba", limit: 2, windowMs: 1_000 }];
  assert.equal(consumeRateLimit(rules, 0), 0);
  refundRateLimit(rules);
  assert.equal(consumeRateLimit(rules, 0), 0);
  assert.equal(consumeRateLimit(rules, 0), 0);
  assert.equal(consumeRateLimit(rules, 0), 1);
  assert.equal(consumeRateLimit(rules, 1_000), 0);
});

test("ignores addresses that a client can forge", () => {
  assert.equal(getClientIp(new Headers({ "x-forwarded-for": "1.1.1.1" })), "desconocida");
  assert.equal(getClientIp(new Headers({ "x-real-ip": "2.2.2.2" })), "2.2.2.2");
});

test("only shows private decks to their owner and tournament staff", () => {
  const deck = { userId: "dueño", visible: false, tournamentId: "t", tournament: { storeId: "s1" } };
  assert.equal(canViewDeck({ ...deck, visible: true }, null), true);
  assert.equal(canViewDeck({ ...deck, isAdminDeck: true }, null), true);
  assert.equal(canViewDeck(deck, null), false);
  assert.equal(canViewDeck(deck, { idd: "otro", role: "player" }), false);
  assert.equal(canViewDeck(deck, { idd: "dueño", role: "player" }), true);
  assert.equal(canViewDeck(deck, { idd: "x", role: "admin" }), true);
  assert.equal(canViewDeck({ ...deck, tournamentId: null }, { idd: "x", role: "admin" }), false);
  assert.equal(canViewDeck(deck, { idd: "x", role: "store", storeId: "s1" }), true);
  assert.equal(canViewDeck(deck, { idd: "x", role: "store", storeId: "s2" }), false);
});
