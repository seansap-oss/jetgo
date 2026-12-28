// Run the existing synchronous repositories in an isolated worker. Only this worker
// waits on a statement. The request event loop and pooled pg client stay asynchronous.
import {
  parentPort,
  workerData,
  receiveMessageOnPort,
} from "node:worker_threads";
import { application } from "../../jetgo/app.mjs";
import { RuleError } from "../sqlite.mjs";
for (const name of Object.keys(process.env))
  if (/^(DATABASE_URL|PG|POSTGRES_|NEON_|AWS_)/.test(name))
    delete process.env[name];
delete process.env.JETGO_SETUP_DATABASE_URL;
delete process.env.JETGO_DATABASE_URL;
const { signal, route, data, session, ctx, secure } = workerData;
const state = new Int32Array(signal);
function send(sql, values = []) {
  Atomics.store(state, 0, 0);
  parentPort.postMessage({ sql, values });
  if (Atomics.wait(state, 0, 0, 15000) === "timed-out")
    throw Error("Query timed out");
  const result = receiveMessageOnPort(parentPort).message;
  if (result.error) throw Error("Database failed");
  return result;
}
const commands = {
  "BEGIN IMMEDIATE": "SAVEPOINT mutation",
  COMMIT: "RELEASE SAVEPOINT mutation",
  ROLLBACK: "ROLLBACK TO SAVEPOINT mutation",
};
const db = {
  exec(sql) {
    if (/^\s*CREATE (TABLE|INDEX|TRIGGER) IF NOT EXISTS/i.test(sql)) return;
    if (!Object.hasOwn(commands, sql)) throw Error("Unsupported command");
    send(commands[sql]);
  },
  prepare(sql) {
    if (sql === "PRAGMA table_info(listings)")
      return { all: () => [{ name: "city" }] };
    const query = (values) => send(sql, values);
    return {
      get: (...v) => query(v).rows[0],
      all: (...v) => query(v).rows,
      run: (...v) => ({ changes: query(v).changes }),
    };
  },
};
try {
  const app = application(db, process.env, async () => send(null), secure);
  let cookie;
  const result =
    route === "maintenance"
      ? app.cleanup()
      : await app.handle(route, data, session, (v) => (cookie = v), ctx);
  parentPort.postMessage({ done: true, result, cookie });
} catch (e) {
  parentPort.postMessage(
    e instanceof RuleError
      ? { done: true, problem: e.message }
      : { failed: true, kind: e.name },
  );
}
