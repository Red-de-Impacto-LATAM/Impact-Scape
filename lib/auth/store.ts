import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { AuthState, OutboxEmail } from "./types";

const emptyState = (): AuthState => ({ accesses: [], sessions: [], outbox: [] });
const filePath = () => path.join(process.cwd(), ".data", "auth-state.json");
let lock = Promise.resolve();

async function readState(): Promise<AuthState> {
  try {
    return JSON.parse((await readFile(filePath(), "utf8")).replace(/^\uFEFF/, "")) as AuthState;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return emptyState();
    throw error;
  }
}

export async function updateState<T>(update: (state: AuthState) => T | Promise<T>): Promise<T> {
  let result!: T;
  const operation = lock.then(async () => {
    const state = await readState();
    result = await update(state);
    await mkdir(path.dirname(filePath()), { recursive: true });
    await writeFile(filePath(), JSON.stringify(state, null, 2), { mode: 0o600 });
  });
  lock = operation.catch(() => undefined);
  await operation;
  return result;
}

export async function readAuthState() { return readState(); }

export async function addOutboxEmail(email: Omit<OutboxEmail, "id" | "createdAt">) {
  await updateState((state) => {
    state.outbox.push({ ...email, id: randomUUID(), createdAt: Date.now() });
  });
}
