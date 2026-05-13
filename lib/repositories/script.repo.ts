import "server-only"

import { BitLike, bitToBoolean } from "@/lib/db/types"
import { getSql } from "../db/postgres"
import { Client } from "@neondatabase/serverless"

export interface ScriptRepo {
  id: number
  content: string
  used: boolean
  usedAvatarId: number | null
  avatarName: string | null
  createTime: string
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
  const sql = getSql()

  const whereClause = used === null ? sql`` : sql`WHERE used = ${used}`

  const [rows, [countRow]] = await sql.transaction(
    [
      sql`
        SELECT id, content, used, used_avatar_id, create_time
        FROM video_script
        ${whereClause}
        ORDER BY id DESC
        LIMIT ${pageSize} OFFSET ${offset}
      `,
      sql`
        SELECT COUNT(*) AS total
        FROM video_script
        ${whereClause}
      `,
    ],
    {
      isolationLevel: "RepeatableRead",
      readOnly: true,
    }
  )

  const total = Number(countRow.total ?? 0)

  return {
    data: rows.map(mapScript),
    total,
  }
}

export async function listScriptUsers({
  used,
  page,
  pageSize,
}: {
  used: boolean | null
  page: number
  pageSize: number
}) {
  const offset = (page - 1) * pageSize
  const sql = getSql()

  const whereClause = used === null ? sql`` : sql`WHERE used = ${used}`

  const [rows, [countRow]] = await sql.transaction(
    [
      sql`
        SELECT vs.id, vs.content, vs.used, vs.used_avatar_id, vs.create_time, a.name AS avatar_name
        FROM video_script vs
        LEFT JOIN avatar a ON a.id = vs.used_avatar_id
        ${whereClause}
        ORDER BY id DESC
        LIMIT ${pageSize} OFFSET ${offset}
      `,
      sql`
        SELECT COUNT(*) AS total
        FROM video_script
        ${whereClause}
      `,
    ],
    {
      isolationLevel: "RepeatableRead",
      readOnly: true,
    }
  )

  const total = Number(countRow.total ?? 0)

  return {
    data: rows.map(mapScript),
    total,
  }
}

export async function getScriptById(id: number) {
  const [row] = await getSql()`
    SELECT id, content, used, used_avatar_id, create_time 
    FROM video_script 
    WHERE id = ${id} 
    LIMIT 1
  `

  return row && mapScript(row)
}

export async function createScript(content: string) {
  const [result] = await getSql()`
    INSERT INTO video_script (content)
    VALUES (${content})
    RETURNING id
  `

  return getScriptById(result.id)
}

export async function markScriptAsUsed(id: number, usedAvatarId: number, client?: Client) {
  const sql = `
    UPDATE video_script
    SET used = true, used_avatar_id = ${usedAvatarId}
    WHERE id = ${id}
  `

  if (client) {
    await client.query(sql)
  } else {
    await getSql().query(sql)
  }
}

export async function deleteScript(id: number) {
  await getSql()`
    DELETE FROM video_script
    WHERE id = ${id}
  `
}

function mapScript(row: Record<string, unknown>): ScriptRepo {
  return {
    id: row.id as number,
    content: row.content as string,
    used: bitToBoolean(row.used as BitLike),
    usedAvatarId: row.used_avatar_id as number | null,
    avatarName: row.avatar_name as string | null,
    createTime: row.create_time as string,
  }
}
