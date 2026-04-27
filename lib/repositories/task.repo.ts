import "server-only"

import type { PoolConnection, RowDataPacket } from "mysql2/promise"

import { dbExecute, dbQuery } from "@/lib/db/mysql"
import { bitToBoolean, type GenTaskRecord, type TaskListItem } from "@/lib/db/types"

type GenTaskRow = RowDataPacket & GenTaskRecord

type TaskListRow = RowDataPacket & TaskListItem

type TaskCountRow = RowDataPacket & {
  total: number
}

export async function createGenTask(
  input: {
    avatarId: number
    scriptId: number
    taskId: number
  },
  connection?: PoolConnection
) {
  if (connection) {
    const [result] = await connection.execute(
      `
        INSERT INTO gen_task (avatar_id, script_id, task_id)
        VALUES (?, ?, ?)
      `,
      [input.avatarId, input.scriptId, input.taskId]
    )

    return (result as { insertId: number }).insertId
  }

  const result = await dbExecute(
    `
      INSERT INTO gen_task (avatar_id, script_id, task_id)
      VALUES (?, ?, ?)
    `,
    [input.avatarId, input.scriptId, input.taskId]
  )

  return result.insertId
}

export async function listTaskRecords({
  page,
  pageSize,
}: {
  page: number
  pageSize: number
}) {
  const offset = (page - 1) * pageSize
  const [rows, countRows] = await Promise.all([
    dbQuery<TaskListRow[]>(
      `
        SELECT
          gt.id AS gen_task_id,
          gt.avatar_id,
          a.name AS avatar_name,
          a.avatar_path,
          a.voice_path,
          gt.script_id,
          vs.content AS script_content,
          rt.id AS runninghub_id,
          rt.task_id AS runninghub_task_id,
          rt.status,
          rt.prompt_tips,
          rt.complete,
          rt.output_path,
          gt.create_time
        FROM gen_task gt
        LEFT JOIN avatar a ON a.id = gt.avatar_id
        LEFT JOIN video_script vs ON vs.id = gt.script_id
        LEFT JOIN runninghub_task rt ON rt.id = gt.task_id
        ORDER BY gt.id DESC
        LIMIT ? OFFSET ?
      `,
      [pageSize, offset]
    ),
    dbQuery<TaskCountRow[]>(
      `
        SELECT COUNT(*) AS total
        FROM gen_task
      `
    ),
  ])

  const total = Number(countRows[0]?.total ?? 0)

  return {
    data: rows.map((row) => ({
      genTaskId: row.gen_task_id,
      avatarId: row.avatar_id,
      avatarName: row.avatar_name,
      avatarPath: row.avatar_path,
      voicePath: row.voice_path,
      scriptId: row.script_id,
      scriptContent: row.script_content,
      runninghubId: row.runninghub_id,
      runninghubTaskId: row.runninghub_task_id,
      status: row.status ?? "CREATE",
      promptTips: row.prompt_tips,
      complete: bitToBoolean(row.complete),
      outputPath: row.output_path,
      createTime: row.create_time,
    })),
    total,
  }
}

export async function getGenTaskById(id: number) {
  const rows = await dbQuery<GenTaskRow[]>(
    `
      SELECT id, avatar_id, script_id, task_id, create_time
      FROM gen_task
      WHERE id = ?
      LIMIT 1
    `,
    [id]
  )

  return rows[0] ?? null
}
