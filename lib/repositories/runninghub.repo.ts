import "server-only"

import type { RowDataPacket } from "mysql2/promise"

import { dbQuery } from "@/lib/db/mysql"
import { bitToBoolean, type RunninghubTaskRecord } from "@/lib/db/types"

type RunninghubRow = RowDataPacket & RunninghubTaskRecord

export async function getRunninghubTaskById(id: number) {
  const rows = await dbQuery<RunninghubRow[]>(
    `
      SELECT id, task_id, workflow_id, client_id, status, prompt_tips, request_body, result_body, complete, output_path, create_time
      FROM runninghub_task
      WHERE id = ?
      LIMIT 1
    `,
    [id]
  )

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
