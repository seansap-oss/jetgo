CREATE TABLE jetgo.ai_settings(id bigint PRIMARY KEY, body text NOT NULL);
CREATE TABLE jetgo.ai_events(id text PRIMARY KEY, category text NOT NULL, units bigint NOT NULL);
REVOKE ALL ON jetgo.ai_settings, jetgo.ai_events FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON jetgo.ai_settings, jetgo.ai_events TO jetgo_server;
ALTER TABLE jetgo.ai_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE jetgo.ai_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY server_control ON jetgo.ai_settings FOR ALL TO jetgo_server USING (true) WITH CHECK (true);
CREATE POLICY server_meter ON jetgo.ai_events FOR ALL TO jetgo_server USING (true) WITH CHECK (true);
