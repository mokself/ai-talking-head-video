import "server-only"

import { listTaskRecords } from "@/lib/repositories/task.repo"

export async function getTaskList(page: number, pageSize: number) {
  return listTaskRecords({ page, pageSize })
}
