import type { DatabaseSync } from "node:sqlite";
export type Database = DatabaseSync;
export interface RequestContext {
  id: string;
  ip: string;
  agent: string;
  secure: boolean;
  refresh?: string;
}
export interface Principal {
  id: string;
  role: "traveler" | "merchant" | "reviewer";
  handle: string;
}
export interface AuditData {
  action?: string;
  id?: string | number;
}
export type Outcome = "ok" | "accepted" | "failed";
export interface SessionRow extends Omit<Principal, "id"> {
  id: string;
  account: string;
  expires: number;
  idle: number;
  deadline: number;
  enabled: number;
  version: number;
  token_version: number;
}
