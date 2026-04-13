import { Skeleton, SkeletonSummaryCards, SkeletonTable } from "@/components/ui/skeleton";

export default function CaseloadLoading() {
  return (
    <div className="space-y-6">
      <div>
        <Skeleton className="h-8 w-40" />
        <Skeleton className="mt-1 h-4 w-60" />
      </div>
      <SkeletonSummaryCards count={5} />
      <Skeleton className="h-10 w-80" />
      <SkeletonTable rows={8} cols={6} />
    </div>
  );
}
