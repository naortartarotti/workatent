import { LoadingRegion, PageHeaderSkeleton, SectionPanelSkeleton, TableSkeleton } from "@/components/shared/skeletons";

/** Mirrors Admin › Network rules: header with New version, drafts panel, published history table. */
export default function Loading() {
  return (
    <LoadingRegion className="grid gap-6">
      <PageHeaderSkeleton title="w-40" actions={["w-36"]} />
      <SectionPanelSkeleton title="w-20" lines={2} />
      <TableSkeleton
        title="w-24"
        rows={4}
        minWidth="min-w-[640px]"
        cellPadding="py-3"
        columns={[
          { head: "w-14", cell: "w-16" },
          { head: "w-16", cell: "w-24" },
          { head: "w-16", cell: "w-24" },
          { head: "w-20", cell: "w-32" },
        ]}
      />
    </LoadingRegion>
  );
}
