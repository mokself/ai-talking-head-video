import "server-only"

import { bitToBoolean } from "@/lib/db/types"
import { getSql } from "../db/postgres"
import { Client } from "@neondatabase/serverless"


type GenTaskRepo = {
  id: number
  avatarId: number
  scriptId: number
  taskId: number
  createTime: string
}

export async function createGenTask(
  input: {
    avatarId: number
    scriptId: number
    taskId: number
  },
  client?: Client
) {
  const sql = `
    INSERT INTO gen_task (avatar_id, script_id, task_id)
    VALUES (${input.avatarId}, ${input.scriptId}, ${input.taskId})
    RETURNING id
  `
  let id: number
  if (client) {
    const res = await client.query(sql)
    id = res.rows[0].id
  } else {
    const [result] = await getSql().query(sql)
    id = result.id
  }

  return id
}

export async function listTaskRecords({
  page,
  pageSize,
}: {
  page: number
  pageSize: number
}) {
  const offset = (page - 1) * pageSize
  const sql = getSql()
  const [rows, [countRow]] = await sql.transaction(
    [
      sql`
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
        LIMIT ${pageSize} OFFSET ${offset}
      `,
      sql`
        SELECT COUNT(*) AS total
        FROM gen_task
      `
    ],
    {
      isolationLevel: "RepeatableRead",
      readOnly: true,
    }
  )

  const total = Number(countRow.total ?? 0)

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
  const [row] = await getSql()`
    SELECT id, avatar_id, script_id, task_id, create_time
    FROM gen_task
    WHERE id = ${id}
    LIMIT 1
  `

  return row && mapGenTask(row)
}

function mapGenTask(row: Record<string, unknown>): GenTaskRepo {
  return {
    id: row.id as number,
    avatarId: row.avatar_id as number,
    scriptId: row.script_id as number,
    taskId: row.task_id as number,
    createTime: row.create_time as string,
  }
}
