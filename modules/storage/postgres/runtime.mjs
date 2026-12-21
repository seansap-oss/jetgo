import { Worker } from "node:worker_threads";
import { join } from "node:path";
import { RuleError } from "../sqlite.mjs";
import { Conflict } from "../snapshot.mjs";
import { database } from "./client.mjs";
import { postgresSQL } from "./dialect.mjs";
export async function begin(client) {
  await client.query("BEGIN ISOLATION LEVEL SERIALIZABLE");
  await client.query(
    "SET LOCAL search_path=jetgo,pg_catalog; SET LOCAL statement_timeout='10s'; SET LOCAL lock_timeout='4s'; SET LOCAL idle_in_transaction_session_timeout='20s'",
  );
  const { rows } = await client.query(
    "SELECT current_user AS actor FROM jetgo.cutover WHERE singleton",
  );
  if (rows[0]?.actor !== "jetgo_server")
    throw Error("Database cutover not verified");
}
function normalize(result) {
  const rows = result.rows || [];
  for (const field of result.fields || []) {
    if (![20, 1700].includes(field.dataTypeID)) continue;
    for (const row of rows) {
      const value = row[field.name];
      if (value == null) continue;
      if (!Number.isSafeInteger(Number(value))) throw Error("Invalid integer");
      row[field.name] = Number(value);
    }
  }
  return { rows, changes: result.rowCount };
}
export async function executePostgres(
  route,
  data,
  session,
  ctx,
  source = database(),
  secure = true,
) {
  let client,
    external = false,
    worker,
    timer,
    stopped = false;
  const signal = new SharedArrayBuffer(4),
    state = new Int32Array(signal);
  async function release(commit) {
    if (!client) return;
    const c = client;
    client = null;
    try {
      await c.query(commit ? "COMMIT" : "ROLLBACK");
      c.release();
    } catch (e) {
      c.release(true);
      throw e;
    }
  }
  try {
    const answer = await new Promise((resolve, reject) => {
      worker = new Worker(
        join(process.cwd(), "modules/storage/postgres/worker.mjs"),
        {
          workerData: { route, data, session, ctx, secure, signal },
          execArgv: [],
        },
      );
      timer = setTimeout(
        () => reject(Error("Database request deadline")),
        34000,
      );
      worker.on("error", reject);
      worker.on("exit", () => reject(Error("Database worker stopped")));
      worker.on("message", async (msg) => {
        if (msg.done) return resolve(msg);
        if (msg.failed) return reject(Error("Application request failed"));
        try {
          let result = {};
          if (msg.sql === null) {
            await release(true);
            external = true;
          } else {
            if (!client) {
              const next = await source.connect();
              if (stopped) {
                next.release();
                return;
              }
              client = next;
              await begin(client);
            }
            result = normalize(
              await client.query(
                postgresSQL(msg.sql),
                msg.values.map((x) =>
                  x instanceof Uint8Array ? Buffer.from(x) : x,
                ),
              ),
            );
          }
          worker.postMessage(result);
          Atomics.store(state, 0, 1);
          Atomics.notify(state, 0);
        } catch (e) {
          reject(e);
        }
      });
    });
    await release(true);
    if (answer.problem) throw new RuleError(answer.problem);
    return { result: answer.result, cookie: answer.cookie };
  } catch (e) {
    stopped = true;
    await release(false);
    if (!external && ["40001", "40P01", "23505"].includes(e.code))
      throw new Conflict();
    throw e;
  } finally {
    clearTimeout(timer);
    await worker?.terminate();
  }
}
