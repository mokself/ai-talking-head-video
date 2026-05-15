import { PackagingClient } from "@/components/packaging/packaging-client"
import { getRunninghubTaskById } from "@/lib/repositories/runninghub.repo"
import { notFound } from "next/navigation"

interface PackagingPageProps {
  params: Promise<{ id: string }>
}

export default async function PackagingPage({ params }: PackagingPageProps) {
  const { id } = await params
  const task = await getRunninghubTaskById(Number(id))

  if (!task || !task.outputPath) {
    notFound()
  }

  return <PackagingClient taskId={Number(id)} videoCosKey={task.outputPath} />
}
