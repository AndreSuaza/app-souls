import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import { ModuleKind, ScriptTarget, transpileModule } from "typescript";
import * as verificationToken from "../src/lib/verification-token";
import * as schema from "../src/schemas/auth/reset-password.schema";
import { isObjectId } from "../src/utils/object-id";
import * as textFilter from "../src/utils/text-filter";

type ResetPassword =
  typeof import("../src/actions/auth/reset-password").resetPassword;

const VALID_PASSWORD = "Segura123!";
const compiled = transpileModule(
  readFileSync(resolve(__dirname, "../src/actions/auth/reset-password.ts"), "utf8"),
  { compilerOptions: { module: ModuleKind.CommonJS, target: ScriptTarget.ES2022 } },
).outputText;

// Ejecuta la acción real con una base simulada: nunca conecta a MongoDB.
const fixture = () => {
  const passwords: string[] = [];
  const stored = {
    identifier: "password-reset:victima@example.com",
    token: "token-real",
    expires: new Date(Date.now() + 60_000),
  };
  const matches = (filter: unknown) =>
    typeof filter === "string" ? filter === stored.token : true;
  const prisma = {
    verificationToken: {
      findFirst: async ({ where }: { where: { token: unknown } }) =>
        matches(where.token) ? stored : null,
      deleteMany: async () => ({ count: 1 }),
    },
    user: {
      findFirst: async () => ({ id: "victima" }),
      update: async ({ data }: { data: { password: string } }) => {
        passwords.push(data.password);
      },
    },
  };
  const modules: Record<string, unknown> = {
    "@/lib/account-session": { forgetAccountState: () => {} },
    "@/lib/prisma": { prisma },
    "@/lib/verification-token": verificationToken,
    "@/schemas/auth/reset-password.schema": schema,
    "@/utils/text-filter": textFilter,
    bcryptjs: { default: { hash: async (value: string) => `hash:${value}` }, __esModule: true },
  };
  const exports = {} as { resetPassword: ResetPassword };
  runInNewContext(compiled, {
    exports,
    require: (name: string) => {
      if (!(name in modules)) throw new Error(`Import inesperado: ${name}`);
      return modules[name];
    },
    console,
    Date,
  });
  return { passwords, resetPassword: exports.resetPassword };
};

test("rejects Prisma filters sent as a token", async () => {
  for (const token of [{ startsWith: "" }, { not: "" }, { contains: "" }, ["token-real"], null]) {
    const { passwords, resetPassword } = fixture();
    const result = await resetPassword(token as unknown as string, VALID_PASSWORD);
    assert.equal(result.success, false);
    assert.deepEqual(passwords, []);
  }
});

test("rejects weak passwords and unknown tokens", async () => {
  const { passwords, resetPassword } = fixture();
  assert.equal((await resetPassword("token-real", "corta")).success, false);
  assert.equal((await resetPassword("otro-token", VALID_PASSWORD)).success, false);
  assert.deepEqual(passwords, []);
});

test("accepts the real token with a valid password", async () => {
  const { passwords, resetPassword } = fixture();
  assert.equal((await resetPassword("token-real", VALID_PASSWORD)).success, true);
  assert.deepEqual(passwords, [`hash:${VALID_PASSWORD}`]);
});

test("only accepts text as an ObjectId", () => {
  assert.equal(isObjectId("64b000000000000000000000"), true);
  for (const value of ["nan", { not: "" }, ["64b000000000000000000000"], null]) {
    assert.equal(isObjectId(value), false);
  }
});
