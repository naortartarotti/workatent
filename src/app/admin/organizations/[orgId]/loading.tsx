import { LoadingRegion, PageHeaderSkeleton, SectionPanelSkeleton, TableSkeleton } from "@/components/shared/skeletons";

/** Mirrors an admin organization: header (logo tile, actions), details + activity panels, members and placements tables. */
export default function Loading() {
  return (
    <LoadingRegion className="grid gap-6">
      <PageHeaderSkeleton leading="avatar" eyebrow="w-32" title="w-48" description={false} actions={["w-28", "w-28"]} />
      <div className="grid gap-6 xl:grid-cols-3">
        <SectionPanelSkeleton title="w-20" lines={5} />
        <SectionPanelSkeleton title="w-20" lines={4} />
      </div>
      <TableSkeleton
        title="w-28"
        rows={4}
        minWidth="min-w-[640px]"
        cellPadding="py-3"
        columns={[
          { head: "w-12", kind: "avatar-sm" },
          { head: "w-10", cell: "w-20" },
          { head: "w-12", cell: "w-20" },
          { head: "w-12", kind: "pill" },
        ]}
      />
      <TableSkeleton
        title="w-28"
        rows={3}
        minWidth="min-w-[640px]"
        cellPadding="py-3"
        columns={[
          { head: "w-10", cell: "w-16" },
          { head: "w-14", cell: "w-28" },
          { head: "w-10", cell: "w-20" },
          { head: "w-10", cell: "w-20" },
          { head: "w-12", kind: "pill" },
        ]}
      />
    </LoadingRegion>
  );
}
