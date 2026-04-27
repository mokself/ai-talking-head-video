import "server-only"

import type { PoolConnection, RowDataPacket } from "mysql2/promise"

import { dbExecute, dbQuery } from "@/lib/db/mysql"
import { bitToBoolean, type RunninghubTaskRecord } from "@/lib/db/types"

type RunninghubRow = RowDataPacket & RunninghubTaskRecord

export async function getRunninghubTaskById(id: number, connection?: PoolConnection) {
  const [rows] = connection
    ? await connection.query<RunninghubRow[]>(
        `
          SELECT id, task_id, workflow_id, client_id, status, prompt_tips, request_body, result_body, complete, output_path, create_time
          FROM runninghub_task
          WHERE id = ?
          LIMIT 1
        `,
        [id]
      )
    : [await dbQuery<RunninghubRow[]>(
        `
          SELECT id, task_id, workflow_id, client_id, status, prompt_tips, request_body, result_body, complete, output_path, create_time
          FROM runninghub_task
          WHERE id = ?
          LIMIT 1
        `,
        [id]
      )]

  const row = rows[0]

  if (!row) {
    return null
  }

  return {
    id: row.id,
    taskId: row.task_id,
    workflowId: row.workflow_id,
    clientId: row.client_id,
    status: row.status,
    promptTips: row.prompt_tips,
    requestBody: row.request_body,
    resultBody: row.result_body,
    complete: bitToBoolean(row.complete),
    outputPath: row.output_path,
    createTime: row.create_time,
  }
}

export async function insertRunninghubTask(workflowId: string, requestBody: string, connection?: PoolConnection) {
  if (connection) {
    const [result] = await connection.execute(
      `
        INSERT INTO runninghub_task (workflow_id, status, request_body)
        VALUES (?, 'QUEUED', ?)
      `,
      [workflowId, requestBody]
    )

    const insertId = (result as { insertId: number }).insertId
    return getRunninghubTaskById(insertId, connection)
  }

  const result = await dbExecute(
    `
      INSERT INTO runninghub_task (workflow_id, status, request_body)
      VALUES (?, 'QUEUED', ?)
    `,
    [workflowId, requestBody]
  )

  return getRunninghubTaskById(result.insertId)
}
