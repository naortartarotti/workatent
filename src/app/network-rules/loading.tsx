import { VersionsSkeleton } from "@/features/network-rules/components/versions-skeleton";

/** Mirrors the versions index: shell bar, header, language tabs, current version text, history. */
export default function Loading() {
  return <VersionsSkeleton history />;
}
