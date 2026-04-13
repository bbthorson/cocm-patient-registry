import { Skeleton, SkeletonSummaryCards, SkeletonTable } from "@/components/ui/skeleton";

export default function TasksLoading() {
  return (
    <div className="space-y-6">
      <div>
        <Skeleton className="h-8 w-36" />
        <Skeleton className="mt-1 h-4 w-72" />
      </div>
      <SkeletonSummaryCards count={4} />
      <div className="flex gap-2">
        <Skeleton className="h-10 w-36" />
        <Skeleton className="h-10 w-36" />
        <Skeleton className="h-10 w-36" />
      </div>
      <SkeletonTable rows={8} cols={7} />
    </div>
  );
}
