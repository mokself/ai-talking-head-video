import "server-only"

import mysql, {
  type ExecuteValues,
  type Pool,
  type PoolConnection,
  type QueryValues,
  type ResultSetHeader,
  type RowDataPacket,
} from "mysql2/promise"

let pool: Pool | undefined

function getRequiredEnv(name: string) {
  const value = process.env[name]

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`)
  }

  return value
}

export function getDbPool() {
  if (!pool) {
    pool = mysql.createPool({
      host: getRequiredEnv("DB_HOST"),
      port: Number(process.env.DB_PORT ?? 3306),
      user: getRequiredEnv("DB_USER"),
      password: getRequiredEnv("DB_PASSWORD"),
      database: getRequiredEnv("DB_NAME"),
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      namedPlaceholders: true,
      decimalNumbers: true,
      timezone: "+08:00",
    })
  }

  return pool
}

export async function dbQuery<T extends RowDataPacket[]>(sql: string, params?: QueryValues) {
  const [rows] = await getDbPool().query<T>(sql, params)

  return rows
}

export async function dbExecute(sql: string, params?: ExecuteValues) {
  const [result] = await getDbPool().execute<ResultSetHeader>(sql, params)

  return result
}

export async function withTransaction<T>(callback: (connection: PoolConnection) => Promise<T>) {
  const connection = await getDbPool().getConnection()

  try {
    await connection.beginTransaction()
    const result = await callback(connection)
    await connection.commit()
    return result
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
}

export type { PoolConnection, ResultSetHeader, RowDataPacket }
