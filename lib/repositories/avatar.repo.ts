import "server-only"

import type { PoolConnection, RowDataPacket } from "mysql2/promise"

import { dbExecute, dbQuery } from "@/lib/db/mysql"
import { bitToBoolean, type AvatarRecord } from "@/lib/db/types"

const avatarBaseFields = `
  id,
  name,
  avatar_path,
  voice_path,
  enable,
  create_time,
  COALESCE(deleted, b'0') AS deleted
`

export interface AvatarRepo {
  id: number
  name: string
  avatarPath: string
  voicePath: string
  enable: boolean
  deleted: boolean
  createTime: string
}

type AvatarRow = RowDataPacket & AvatarRecord

type AvatarCountRow = RowDataPacket & {
  total: number
}

export async function listAvatars({
  page,
  pageSize,
  enable,
}: {
  page: number
  pageSize: number
  enable?: boolean
}) {
  const offset = (page - 1) * pageSize
  const filters = ["COALESCE(deleted, b'0') = b'0'"]
  const values: Array<number> = []

  if (enable !== undefined) {
    filters.push("enable = ?")
    values.push(enable ? 1 : 0)
  }

  const whereClause = filters.join(" AND ")
  const [rows, countRows] = await Promise.all([
    dbQuery<AvatarRow[]>(
      `
        SELECT ${avatarBaseFields}
        FROM avatar
        WHERE ${whereClause}
        ORDER BY id DESC
        LIMIT ? OFFSET ?
      `,
      [...values, pageSize, offset]
    ),
    dbQuery<AvatarCountRow[]>(
      `
        SELECT COUNT(*) AS total
        FROM avatar
        WHERE ${whereClause}
      `,
      values
    ),
  ])

  const total = Number(countRows[0]?.total ?? 0)

  return {
    data: rows.map(mapAvatar),
    total,
  }
}

export async function getAvatarById(id: number, connection?: PoolConnection) {
  const [rows] = connection
    ? await connection.query<AvatarRow[]>(
        `
          SELECT ${avatarBaseFields}
          FROM avatar
          WHERE id = ?
          LIMIT 1
        `,
        [id]
      )
    : [await dbQuery<AvatarRow[]>(
        `
          SELECT ${avatarBaseFields}
          FROM avatar
          WHERE id = ?
          LIMIT 1
        `,
        [id]
      )]

  return rows[0] ? mapAvatar(rows[0]) : null
}

export async function createAvatar(input: {
  name: string
  avatarPath: string
  voicePath: string
  enable: boolean
}) {
  const result = await dbExecute(
    `
      INSERT INTO avatar (name, avatar_path, voice_path, enable)
      VALUES (?, ?, ?, ?)
    `,
    [input.name, input.avatarPath, input.voicePath, input.enable ? 1 : 0]
  )

  return getAvatarById(result.insertId)
}

export async function updateAvatar(
  id: number,
  input: Partial<AvatarRepo>
) {
  const updates: string[] = []
  const values: Array<string | number> = []

  if (input.name !== undefined) {
    updates.push("name = ?")
    values.push(input.name)
  }

  if (input.avatarPath !== undefined) {
    updates.push("avatar_path = ?")
    values.push(input.avatarPath)
  }

  if (input.voicePath !== undefined) {
    updates.push("voice_path = ?")
    values.push(input.voicePath)
  }

  if (input.enable !== undefined) {
    updates.push("enable = ?")
    values.push(input.enable ? 1 : 0)
  }

  if (updates.length === 0) {
    return getAvatarById(id)
  }

  values.push(id)

  await dbExecute(
    `
      UPDATE avatar
      SET ${updates.join(", ")}
      WHERE id = ?
    `,
    values
  )

  return getAvatarById(id)
}

export async function softDeleteAvatar(id: number) {
  await dbExecute(
    `
      UPDATE avatar
      SET deleted = b'1'
      WHERE id = ?
    `,
    [id]
  )
}

function mapAvatar(row: AvatarRow): AvatarRepo {
  return {
    id: row.id,
    name: row.name,
    avatarPath: row.avatar_path,
    voicePath: row.voice_path,
    enable: bitToBoolean(row.enable),
    deleted: bitToBoolean(row.deleted ?? 0),
    createTime: row.create_time,
  }
}
