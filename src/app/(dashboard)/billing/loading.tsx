import { Skeleton, SkeletonSummaryCards, SkeletonTable } from "@/components/ui/skeleton";

export default function BillingLoading() {
  return (
    <div className="space-y-6">
      <div>
        <Skeleton className="h-8 w-32" />
        <Skeleton className="mt-1 h-4 w-56" />
      </div>
      <SkeletonSummaryCards count={4} />
      <SkeletonTable rows={8} cols={6} />
    </div>
  );
}
