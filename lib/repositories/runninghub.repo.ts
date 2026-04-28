import "server-only"

import type { PoolConnection, RowDataPacket } from "mysql2/promise"

import { dbExecute, dbQuery } from "@/lib/db/mysql"
import { bitToBoolean, type RunninghubTaskRecord } from "@/lib/db/types"

export interface RunninghubTaskRepo {
  id: number
  taskId?: number | null
  workflowId?: string
  clientId?: string | null
  status?: string
  promptTips?: string | null
  requestBody?: string | null
  resultBody?: string | null
  complete?: boolean
  outputPath?: string | null,
  createTime?: string
}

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

  return rows[0] ? mapTask(rows[0]) : null
}

export async function listNotCreated(page: number, pageSize: number) {
  const offset = (page - 1) * pageSize
  const rows = await dbQuery<RunninghubRow[]>(
    `
      SELECT id, task_id, workflow_id, client_id, status, prompt_tips, request_body, result_body, complete, output_path, create_time
      FROM runninghub_task
      WHERE task_id IS NULL
      LIMIT ? OFFSET ?
    `,
    [pageSize, offset]
  )

  return rows.map(mapTask)
}

export async function listNotCompleted(page: number, pageSize: number) {
  const offset = (page - 1) * pageSize
  const rows = await dbQuery<RunninghubRow[]>(
    `
      SELECT id, task_id, workflow_id, client_id, status, prompt_tips, request_body, result_body, complete, output_path, create_time
      FROM runninghub_task
      WHERE complete = 0
      AND status <> 'CANCEL'
      AND task_id IS NOT NULL
      LIMIT ? OFFSET ?
    `,
    [pageSize, offset]
  )

  return rows.map(mapTask)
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

export async function updateRunninghubTask(
  id: number, 
  input: Partial<RunninghubTaskRepo>
) {
  const fields = []
  const values = []

  if (input.taskId !== undefined) {
    fields.push("task_id = ?")
    values.push(input.taskId)
  }
  if (input.status !== undefined) {
    fields.push("status = ?")
    values.push(input.status)
  }
  if (input.promptTips !== undefined) {
    fields.push("prompt_tips = ?")
    values.push(input.promptTips)
  }
  if (input.resultBody !== undefined) {
    fields.push("result_body = ?")
    values.push(input.resultBody)
  }
  if (input.complete !== undefined) {
    fields.push("complete = ?")
    values.push(input.complete ? 1 : 0)
  }
  if (input.outputPath !== undefined) {
    fields.push("output_path = ?")
    values.push(input.outputPath)
  }

  if (fields.length === 0) {
    return getRunninghubTaskById(id)
  }

  values.push(id)

  await dbExecute(
    `
      UPDATE runninghub_task
      SET ${fields.join(", ")}
      WHERE id = ?
    `,
    values
  )

  return getRunninghubTaskById(id)
}

function mapTask(row: RunninghubRow): RunninghubTaskRepo {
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
