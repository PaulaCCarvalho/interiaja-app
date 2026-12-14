import { Skeleton } from "../../ui/skeleton";

export function ReportsSkeleton() {
  return (
    <div className="min-h-screen ">
      <div className="container mx-auto p-6 space-y-6">
        <div className="flex justify-between">
          <div>
            <Skeleton className="h-10 w-64 bg-gradient-to-br from-slate-100 to-slate-50 dark:from-slate-950 dark:to-slate-900" />
            <Skeleton className="h-4 w-96 mt-2 bg-gradient-to-br from-slate-100 to-slate-100 dark:from-slate-950 dark:to-slate-900" />
          </div>
          <Skeleton className="h-10 w-32 bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-950 dark:to-slate-900" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-32 bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-950 dark:to-slate-900" />
          ))}
        </div>
        <Skeleton className="h-[400px] bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-950 dark:to-slate-900" />
      </div>
    </div>
  );
}