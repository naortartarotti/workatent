import { FilterBarSkeleton, LoadingRegion, PageHeaderSkeleton, TableSkeleton } from "@/components/shared/skeletons";

/** Mirrors Admin › Audit log: header, search form, results table. */
export default function Loading() {
  return (
    <LoadingRegion className="grid gap-6">
      <PageHeaderSkeleton title="w-40" />
      <FilterBarSkeleton select={false} />
      <TableSkeleton
        rows={10}
        minWidth="min-w-[760px]"
        cellPadding="py-3"
        columns={[
          { head: "w-12", cell: "w-32" },
          { head: "w-14", cell: "w-40" },
          { head: "w-12", cell: "w-28" },
          { head: "w-20", cell: "w-28" },
          { head: "w-12", cell: "w-20" },
        ]}
      />
    </LoadingRegion>
  );
}
