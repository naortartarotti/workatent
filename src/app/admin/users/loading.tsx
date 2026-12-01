import { FilterBarSkeleton, LoadingRegion, PageHeaderSkeleton, TableSkeleton } from "@/components/shared/skeletons";

/** Mirrors Admin › Users: header, search form, results table. */
export default function Loading() {
  return (
    <LoadingRegion className="grid gap-6">
      <PageHeaderSkeleton title="w-40" />
      <FilterBarSkeleton select="sm:w-56" />
      <TableSkeleton
        rows={10}
        minWidth="min-w-[760px]"
        cellPadding="py-3"
        columns={[
          { head: "w-12", kind: "avatar-sm" },
          { head: "w-24", cell: "w-32" },
          { head: "w-20", kind: "pill" },
          { head: "w-14", cell: "w-20" },
        ]}
      />
    </LoadingRegion>
  );
}
