// Atomic across deployments. Use database time and never fall back to a
// separate counter after a failure. Stale shards reset on their next use.
const reserve = `
INSERT INTO jetgo.request_limits AS r (shard,minute,counters,members)
VALUES (left($1::text,2),floor(extract(epoch FROM statement_timestamp())/60)::bigint,jsonb_build_object($1::text,1),1)
ON CONFLICT (shard) DO UPDATE SET
 minute=excluded.minute,
 members=CASE WHEN r.minute<excluded.minute THEN 1 WHEN r.counters ? $1 THEN r.members ELSE r.members+1 END,
 counters=CASE WHEN r.minute<excluded.minute THEN excluded.counters
 ELSE jsonb_set(r.counters,ARRAY[$1::text],to_jsonb(coalesce((r.counters->>$1)::int,0)+1)) END
WHERE r.minute<excluded.minute OR
 (r.minute=excluded.minute AND (r.members<1000 OR r.counters ? $1)
 AND coalesce((r.counters->>$1)::int,0)<100)
RETURNING members`;
export async function permitPostgres(pool, ip) {
  if (!/^[a-f0-9]{64}$/.test(ip)) throw Error("Invalid address digest");
  const { rows } = await pool.query(reserve, [ip]);
  return rows.length === 1;
}
