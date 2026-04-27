import "server-only"

import type { PoolConnection, RowDataPacket } from "mysql2/promise"

import { dbExecute, dbQuery } from "@/lib/db/mysql"
import { bitToBoolean, type VideoScriptRecord } from "@/lib/db/types"
import { is } from "zod/locales"

export interface ScriptRepo {
  id: number
  content: string
  used: boolean
  usedAvatarId: number | null
  createTime: Date
}

type ScriptRow = RowDataPacket & VideoScriptRecord

type ScriptCountRow = RowDataPacket & {
  total: number
}

export async function listScripts({
  used,
  page,
  pageSize,
}: {
  used: boolean | null
  page: number
  pageSize: number
}) {
  const offset = (page - 1) * pageSize
  const [rows, countRows] = await Promise.all([
    dbQuery<ScriptRow[]>(
      `
        SELECT id, content, used, used_avatar_id, create_time
        FROM video_script
        ${used === null ? "" : "WHERE used = ?"}
        ORDER BY id DESC
        LIMIT ? OFFSET ?
      `,
      [...(used !== null ? [used] : []), pageSize, offset]
    ),
    dbQuery<ScriptCountRow[]>(
      `
        SELECT COUNT(*) AS total
        FROM video_script
        ${used === null ? "" : "WHERE used = ?"}
      `,
      [...(used !== null ? [used] : [])]
    ),
  ])

  const total = Number(countRows[0]?.total ?? 0)

  return {
    data: rows.map(mapScript),
    total,
  }
}

export async function getScriptById(id: number, connection?: PoolConnection) {
  const [rows] = connection
    ? await connection.query<ScriptRow[]>(
        `
          SELECT id, content, used, used_avatar_id, create_time
          FROM video_script
          WHERE id = ?
          LIMIT 1
        `,
        [id]
      )
    : [await dbQuery<ScriptRow[]>(
        `
          SELECT id, content, used, used_avatar_id, create_time
          FROM video_script
          WHERE id = ?
          LIMIT 1
        `,
        [id]
      )]

  return rows[0] ? mapScript(rows[0]) : null
}

export async function createScript(content: string, connection?: PoolConnection) {
  if (connection) {
    const [result] = await connection.execute(
      `
        INSERT INTO video_script (content)
        VALUES (?)
      `,
      [content]
    )

    const insertId = (result as { insertId: number }).insertId
    return getScriptById(insertId, connection)
  }

  const result = await dbExecute(
    `
      INSERT INTO video_script (content)
      VALUES (?)
    `,
    [content]
  )

  return getScriptById(result.insertId)
}

export async function markScriptAsUsed(id: number, usedAvatarId: number, connection?: PoolConnection) {
  if (connection) {
    await connection.execute(
      `
        UPDATE video_script
        SET used = b'1', used_avatar_id = ?
        WHERE id = ?
      `,
      [usedAvatarId, id]
    )
    return
  }

  await dbExecute(
    `
      UPDATE video_script
      SET used = b'1', used_avatar_id = ?
      WHERE id = ?
    `,
    [usedAvatarId, id]
  )
}

export async function deleteScript(id: number) {
  await dbExecute(
    `
      DELETE FROM video_script
      WHERE id = ?
    `,
    [id]
  )
}

function mapScript(row: ScriptRow): ScriptRepo {
  return {
    id: row.id,
    content: row.content,
    used: bitToBoolean(row.used),
    usedAvatarId: row.used_avatar_id,
    createTime: row.create_time,
  }
}
