-- Ephemeral counters, separate from the account export. At most 256 shards.
CREATE TABLE jetgo.request_limits (
 shard text PRIMARY KEY CHECK (shard ~ '^[a-f0-9]{2}$'),
 minute bigint NOT NULL, counters jsonb NOT NULL, members integer NOT NULL CHECK(members BETWEEN 1 AND 1000)
);
ALTER TABLE jetgo.request_limits ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON jetgo.request_limits FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON jetgo.request_limits TO jetgo_server;
CREATE POLICY server_limits ON jetgo.request_limits FOR ALL TO jetgo_server USING (true) WITH CHECK (true);
