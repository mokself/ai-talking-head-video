import "server-only"

import { BitLike, bitToBoolean, type RunninghubTaskRecord } from "@/lib/db/types"
import { getSql } from "../db/postgres"
import { Client } from "@neondatabase/serverless"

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

const runninghubBaseFields: (keyof RunninghubTaskRecord)[] = [
  'id', 
  'task_id', 
  'workflow_id', 
  'client_id', 
  'status', 
  'prompt_tips', 
  'request_body', 
  'result_body', 
  'complete', 
  'output_path', 
  'create_time'
]

export async function getRunninghubTaskById(id: number, client?: Client) {
  if (client) {
    const result = await client.query(`
      SELECT ${runninghubBaseFields.join(", ")}
      FROM runninghub_task
      WHERE id = $1
      LIMIT 1
    `, [id])
    const row = result.rows[0]
    return row && mapTask(row)
  } else {
    const sql = getSql()
    const [row] = await sql`
        SELECT ${sql.unsafe(runninghubBaseFields.join(", "))}
        FROM runninghub_task
        WHERE id = ${id}
        LIMIT 1
    `

    return row && mapTask(row)
  }
}

export async function listNotCreated(page: number, pageSize: number) {
  const offset = (page - 1) * pageSize
  const sql = getSql()
  const rows = await sql`
      SELECT ${sql.unsafe(runninghubBaseFields.join(", "))}
      FROM runninghub_task
      WHERE task_id IS NULL
      LIMIT ${pageSize} OFFSET ${offset}
  `

  return rows.map(mapTask)
}

export async function listNotCompleted(page: number, pageSize: number) {
  const offset = (page - 1) * pageSize
  const sql = getSql()
  const rows = await sql`
      SELECT ${sql.unsafe(runninghubBaseFields.join(", "))}
      FROM runninghub_task
      WHERE complete = false
      AND status <> 'CANCEL'
      AND task_id IS NOT NULL
      LIMIT ${pageSize} OFFSET ${offset}
  `

  return rows.map(mapTask)
}

export async function insertRunninghubTask(workflowId: string, requestBody: string, client?: Client) {
  const sql = `
    INSERT INTO runninghub_task (workflow_id, status, request_body)
    VALUES ($1, 'QUEUED', $2)
    RETURNING id
  `
  let id: number
  if (client) {
    const result = await client.query(sql, [workflowId, requestBody])
    id = result.rows[0].id
  } else {
    const [result] = await getSql().query(sql, [workflowId, requestBody])
    id = result.id
  }

  return getRunninghubTaskById(id, client)
}

export async function updateRunninghubTask(
  id: number, 
  input: Partial<RunninghubTaskRepo>
) {
  const fields = []
  const values = []
  let paramIndex = 1

  if (input.taskId !== undefined) {
    fields.push(`task_id = $${paramIndex++}`)
    values.push(input.taskId)
  }
  if (input.status !== undefined) {
    fields.push(`status = $${paramIndex++}`)
    values.push(input.status)
  }
  if (input.promptTips !== undefined) {
    fields.push(`prompt_tips = $${paramIndex++}`)
    values.push(input.promptTips)
  }
  if (input.resultBody !== undefined) {
    fields.push(`result_body = $${paramIndex++}`)
    values.push(input.resultBody)
  }
  if (input.complete !== undefined) {
    fields.push(`complete = $${paramIndex++}`)
    values.push(input.complete ? 1 : 0)
  }
  if (input.outputPath !== undefined) {
    fields.push(`output_path = $${paramIndex++}`)
    values.push(input.outputPath)
  }

  if (fields.length === 0) {
    return getRunninghubTaskById(id)
  }

  values.push(id)

  await getSql().query(`
    UPDATE runninghub_task
    SET ${fields.join(", ")}
    WHERE id = $${paramIndex}
  `, values)

  return getRunninghubTaskById(id)
}

function mapTask(row: Record<string, unknown>): RunninghubTaskRepo {
  return {
    id: row.id as number,
    taskId: row.task_id as number | null,
    workflowId: row.workflow_id as string,
    clientId: row.client_id as string | null,
    status: row.status as string,
    promptTips: row.prompt_tips as string,
    requestBody: row.request_body as string,
    resultBody: row.result_body as string,
    complete: bitToBoolean(row.complete as BitLike),
    outputPath: row.output_path as string | null,
    createTime: row.create_time as string,
  }
}
