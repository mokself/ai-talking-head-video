import "server-only"

import { listTaskRecords } from "@/lib/repositories/task.repo"

export async function getTaskList() {
  return listTaskRecords()
}
