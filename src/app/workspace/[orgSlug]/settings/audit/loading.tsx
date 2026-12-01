import { LoadingRegion, TableSkeleton } from "@/components/shared/skeletons";

/** Settings › Audit log body: the events table. min-w-0 lets the table scroll inside its panel, like the page. */
export default function Loading() {
  return (
    <LoadingRegion className="min-w-0">
      <TableSkeleton
        rows={10}
        minWidth="min-w-[640px]"
        cellPadding="py-3"
        columns={[
          { head: "w-12", cell: "w-32" },
          { head: "w-12", cell: "w-28" },
          { head: "w-14", cell: "w-40" },
          { head: "w-12", cell: "w-20" },
        ]}
      />
    </LoadingRegion>
  );
}
