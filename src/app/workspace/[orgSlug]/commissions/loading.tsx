import { LoadingRegion, PageHeaderSkeleton, StatTileSkeleton, TableSkeleton } from "@/components/shared/skeletons";

/** Mirrors Commissions: header, the four totals, the placements table. */
export default function Loading() {
  return (
    <LoadingRegion className="grid gap-6">
      <PageHeaderSkeleton title="w-44" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <StatTileSkeleton key={i} />
        ))}
      </div>
      <TableSkeleton
        rows={6}
        minWidth="min-w-[760px]"
        cellPadding="py-3.5"
        columns={[
          { head: "w-20", kind: "stacked" },
          { head: "w-12", cell: "w-24" },
          { head: "w-10", align: "right", cell: "w-24" },
          { head: "w-12", align: "right", cell: "w-20" },
          { head: "w-14", align: "right", kind: "pill", cell: "w-28" },
        ]}
      />
    </LoadingRegion>
  );
}
