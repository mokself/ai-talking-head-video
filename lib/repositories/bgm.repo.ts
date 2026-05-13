import "server-only"

import { getSql } from "../db/postgres"
import { BgmRecord } from "../db/types"

type BgmRow = {
  id: number
  name: string
  file_path: string
  duration: number
  file_size: number
  create_time: string
}

const bgmBaseFields: (keyof BgmRow)[] = [
  'id',
  'name',
  'file_path',
  'duration',
  'file_size',
  'create_time'
]

function mapBgm(row: Record<string, unknown>): BgmRecord {
  return {
    id: row.id as number,
    name: row.name as string,
    filePath: row.file_path as string,
    duration: row.duration as number,
    fileSize: row.file_size as number,
    createTime: row.create_time as string,
  }
}

export async function listBgm() {
  const sql = getSql()
  const rows = await sql`
    SELECT ${sql.unsafe(bgmBaseFields.join(", "))}
    FROM bgm
    ORDER BY id DESC
  `

  return rows.map(mapBgm)
}

export async function getBgmById(id: number) {
  const sql = getSql()
  const [row] = await sql`
    SELECT ${sql.unsafe(bgmBaseFields.join(", "))}
    FROM bgm
    WHERE id = ${id}
    LIMIT 1
  `

  return row && mapBgm(row)
}

export async function createBgm(input: {
  name: string
  filePath: string
  duration?: number
  fileSize?: number
}) {
  const [result] = await getSql()`
    INSERT INTO bgm (name, file_path, duration, file_size)
    VALUES (${input.name}, ${input.filePath}, ${input.duration ?? 0}, ${input.fileSize ?? 0})
    RETURNING id
  `

  return getBgmById(result.id)
}

export async function deleteBgm(id: number) {
  await getSql()`
    DELETE FROM bgm
    WHERE id = ${id}
  `
}
