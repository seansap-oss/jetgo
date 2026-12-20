export function schema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS shops (
      owner TEXT PRIMARY KEY REFERENCES accounts(id), venue TEXT NOT NULL, area TEXT NOT NULL,
      plan TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1);
    CREATE TABLE IF NOT EXISTS preferences (
      traveler TEXT PRIMARY KEY REFERENCES accounts(id), languages TEXT NOT NULL, area TEXT,
      categories TEXT NOT NULL, until INTEGER NOT NULL, consent INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS offers (
      id TEXT PRIMARY KEY, owner TEXT NOT NULL REFERENCES shops(owner), category TEXT NOT NULL,
      service TEXT NOT NULL, copy TEXT NOT NULL, price INTEGER NOT NULL, discount INTEGER NOT NULL,
      starts INTEGER NOT NULL, ends INTEGER NOT NULL, remaining INTEGER NOT NULL CHECK (remaining>=0),
      video TEXT, state TEXT NOT NULL, reviewer TEXT REFERENCES accounts(id));
    CREATE TABLE IF NOT EXISTS deliveries (
      offer TEXT NOT NULL REFERENCES offers(id), traveler TEXT NOT NULL REFERENCES accounts(id),
      delivered INTEGER NOT NULL, day INTEGER NOT NULL, PRIMARY KEY(offer, traveler));
    CREATE INDEX IF NOT EXISTS daily_delivery ON deliveries(traveler,day);
    CREATE TABLE IF NOT EXISTS reservations (
      code TEXT PRIMARY KEY, offer TEXT NOT NULL REFERENCES offers(id),
      traveler TEXT NOT NULL REFERENCES accounts(id), quantity INTEGER NOT NULL, state TEXT NOT NULL);
    CREATE UNIQUE INDEX IF NOT EXISTS one_booking ON reservations(offer,traveler) WHERE state!='cancelled';
    CREATE TABLE IF NOT EXISTS events (
      actor TEXT NOT NULL, action TEXT NOT NULL, subject TEXT NOT NULL, stamp INTEGER NOT NULL);
  `);
}
