import { FilterBarSkeleton, LoadingRegion, PageHeaderSkeleton, TableSkeleton } from "@/components/shared/skeletons";

/** Mirrors Admin › Organizations: header, search form, results table. */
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
          { head: "w-10", cell: "w-16" },
          { head: "w-16", cell: "w-8" },
          { head: "w-14", cell: "w-20" },
          { head: "w-14", cell: "w-20" },
          { head: "w-12", kind: "pill" },
          { head: "w-0", cell: "w-0" },
        ]}
      />
    </LoadingRegion>
  );
}
