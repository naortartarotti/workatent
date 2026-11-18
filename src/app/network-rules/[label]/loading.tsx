import { VersionsSkeleton } from "@/features/network-rules/components/versions-skeleton";

/** Mirrors one version: shell bar, header, language tabs, the version text (no history). */
export default function Loading() {
  return <VersionsSkeleton />;
}
