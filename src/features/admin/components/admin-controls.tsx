"use client";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { resolveDispute } from "../actions";
import { useT } from "@/i18n/client";

export function DisputeResolution({ disputeId }: { disputeId: string }) {
  const t = useT("admin");
  return (
    <div className="flex gap-2">
      <ConfirmDialog trigger={<Button size="sm">{t("dispute.resolve")}</Button>} title={t("dispute.resolveTitle")} description={t("dispute.resolveDescription")} confirmLabel={t("dispute.resolve")} reasonLabel={t("dispute.resolution")} reasonRequired onConfirm={(r) => resolveDispute({ disputeId, upheld: true, resolution: r })} />
      <ConfirmDialog trigger={<Button size="sm" variant="outline">{t("dispute.reject")}</Button>} title={t("dispute.rejectTitle")} description={t("dispute.rejectDescription")} confirmLabel={t("dispute.reject")} reasonLabel={t("dispute.reason")} reasonRequired onConfirm={(r) => resolveDispute({ disputeId, upheld: false, resolution: r })} />
    </div>
  );
}
