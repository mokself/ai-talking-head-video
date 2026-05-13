import "server-only"

import { BitLike, bitToBoolean, type AvatarRecord } from "@/lib/db/types"
import { bool, getSql } from "../db/postgres"

const avatarBaseFieldList: (keyof AvatarRecord)[] = [
  'id', 'name', 'avatar_path', 'voice_path', 'enable', 'create_time', 'deleted'
]

export interface AvatarRepo {
  id: number
  name: string
  avatarPath: string
  voicePath: string
  enable: boolean
  deleted: boolean
  createTime: string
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

  const sql = getSql()
  const [rows, countRows] = await sql.transaction(
    [
      sql`
        SELECT ${sql.unsafe(avatarBaseFieldList.join(", "))}
        FROM avatar 
        WHERE enable = ${bool(enable, true)} AND deleted = false
        ORDER BY id DESC 
        LIMIT ${pageSize} OFFSET ${offset}
      `,
      sql`
        SELECT COUNT(*) AS total
        FROM avatar
        WHERE enable = ${bool(enable, true)} AND deleted = false
      `,
    ],
    { 
      isolationLevel: "RepeatableRead",
      readOnly: true,
    }
  )

  const total = Number(countRows[0]?.total ?? 0)

  return {
    data: rows.map(mapAvatar),
    total,
  }
}

export async function getAvatarById(id: number) {
  const sql = getSql()
  const [row] = await sql`SELECT ${sql.unsafe(avatarBaseFieldList.join(", "))} FROM avatar WHERE id = ${id} LIMIT 1`
  return row && mapAvatar(row)
}

export async function createAvatar(input: {
  name: string
  avatarPath: string
  voicePath: string
  enable: boolean
}) {
  const [result] = await getSql()`
    INSERT INTO avatar (name, avatar_path, voice_path, enable)
    VALUES (${input.name}, ${input.avatarPath}, ${input.voicePath}, ${input.enable})
    RETURNING id
  `
  return getAvatarById(result.id)
}

export async function updateAvatar(
  id: number,
  input: Partial<AvatarRepo>
) {
  const updates: string[] = []
  const values: Array<string | number | boolean> = []
  let paramIndex = 1

  if (input.name !== undefined) {
    updates.push(`name = $${paramIndex++}`)
    values.push(input.name)
  }

  if (input.avatarPath !== undefined) {
    updates.push(`avatar_path = $${paramIndex++}`)
    values.push(input.avatarPath)
  }

  if (input.voicePath !== undefined) {
    updates.push(`voice_path = $${paramIndex++}`)
    values.push(input.voicePath)
  }

  if (input.enable !== undefined) {
    updates.push(`enable = $${paramIndex++}`)
    values.push(input.enable)
  }

  if (updates.length === 0) {
    return getAvatarById(id)
  }

  values.push(id)

  await getSql().query(`
    UPDATE avatar
    SET ${updates.join(", ")}
    WHERE id = $${paramIndex}
  `, values)

  return getAvatarById(id)
}

export async function softDeleteAvatar(id: number) {
  await getSql()`
    UPDATE avatar
    SET deleted = true
    WHERE id = ${id}
   `
}

function mapAvatar(row: Record<string, unknown>): AvatarRepo {
  return {
    id: row.id as number,
    name: row.name as string,
    avatarPath: row.avatar_path as string,
    voicePath: row.voice_path as string,
    enable: bitToBoolean(row.enable as BitLike),
    deleted: bitToBoolean(row.deleted as BitLike),
    createTime: row.create_time as string,
  }
}
