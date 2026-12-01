import { FilterBarSkeleton, LoadingRegion, PageHeaderSkeleton, TableSkeleton } from "@/components/shared/skeletons";

/** Mirrors Candidates: header with Import/Add, search + status filter, the candidates table. */
export default function Loading() {
  return (
    <LoadingRegion className="grid gap-6">
      <PageHeaderSkeleton title="w-40" actions={["w-36", "w-40"]} />
      <FilterBarSkeleton select="sm:w-56" />
      <TableSkeleton
        rows={8}
        columns={[
          { head: "w-20", kind: "avatar" },
          { head: "w-16", cell: "w-16" },
          { head: "w-12", cell: "w-36" },
          { head: "w-16", cell: "w-20" },
          { head: "w-14", align: "right", kind: "pill" },
        ]}
      />
    </LoadingRegion>
  );
}
