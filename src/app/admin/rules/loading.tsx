import { LoadingRegion, PageHeaderSkeleton, SectionPanelSkeleton, TableSkeleton } from "@/components/shared/skeletons";

/** Mirrors Admin › Commission rules: header, current rule (3/5) beside the publish form (2/5), history table. */
export default function Loading() {
  return (
    <LoadingRegion className="grid gap-6">
      <PageHeaderSkeleton title="w-44" />
      <div className="grid gap-6 xl:grid-cols-5">
        <SectionPanelSkeleton title="w-48" lines={4} className="xl:col-span-3" />
        <SectionPanelSkeleton title="w-36" lines={4} className="xl:col-span-2" />
      </div>
      <TableSkeleton
        title="w-24"
        rows={4}
        minWidth="min-w-[560px]"
        cellPadding="py-3"
        columns={[
          { head: "w-14", cell: "w-10" },
          { head: "w-12", cell: "w-28" },
          { head: "w-16", cell: "w-24" },
          { head: "w-12", kind: "pill" },
        ]}
      />
    </LoadingRegion>
  );
}
