import "server-only"

import type { RowDataPacket } from "mysql2/promise"

import { dbExecute, dbQuery } from "@/lib/db/mysql"

export interface BgmRecord {
  id: number
  name: string
  filePath: string
  duration: number
  fileSize: number
  createTime: string
}

type BgmRow = RowDataPacket & {
  id: number
  name: string
  file_path: string
  duration: number
  file_size: number
  create_time: string
}

const bgmBaseFields = `
  id,
  name,
  file_path,
  duration,
  file_size,
  create_time
`

function mapBgm(row: BgmRow): BgmRecord {
  return {
    id: row.id,
    name: row.name,
    filePath: row.file_path,
    duration: row.duration,
    fileSize: row.file_size,
    createTime: row.create_time,
  }
}

export async function listBgm() {
  const rows = await dbQuery<BgmRow[]>(
    `
      SELECT ${bgmBaseFields}
      FROM bgm
      ORDER BY id DESC
    `
  )

  return rows.map(mapBgm)
}

export async function getBgmById(id: number) {
  const rows = await dbQuery<BgmRow[]>(
    `
      SELECT ${bgmBaseFields}
      FROM bgm
      WHERE id = ?
      LIMIT 1
    `,
    [id]
  )

  return rows[0] ? mapBgm(rows[0]) : null
}

export async function createBgm(input: {
  name: string
  filePath: string
  duration?: number
  fileSize?: number
}) {
  const result = await dbExecute(
    `
      INSERT INTO bgm (name, file_path, duration, file_size)
      VALUES (?, ?, ?, ?)
    `,
    [input.name, input.filePath, input.duration ?? 0, input.fileSize ?? 0]
  )

  return getBgmById(result.insertId)
}

export async function deleteBgm(id: number) {
  await dbExecute(
    `
      DELETE FROM bgm
      WHERE id = ?
    `,
    [id]
  )
}
