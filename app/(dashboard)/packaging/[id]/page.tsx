import { PackagingClient } from "@/components/packaging/packaging-client"

interface PackagingPageProps {
  params: Promise<{ id: string }>
}

export default async function PackagingPage({ params }: PackagingPageProps) {
  const { id } = await params
  return <PackagingClient taskId={Number(id)} />
}
