import "server-only"

import { neon, type NeonQueryFunction, Client } from '@neondatabase/serverless';

let sql: NeonQueryFunction<false, false> | undefined;

export function getSql() {
  if (!sql) {
    sql = neon(`${process.env.DB_URL}`);
  }

  return sql
}

export function getClient() {
  return new Client(`${process.env.DB_URL}`)
}

export function bool(value: unknown, defaultValue = false): boolean {
    if (value === null || value === undefined || value === '') {
        return defaultValue
    }
    return Boolean(value)
}