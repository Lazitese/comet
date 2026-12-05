"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle,
  Compass,
  LockOpen,
  MapTrifold,
  XCircle,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import { useLanguage } from "@/contexts/language-context";
import type { PendingLocationChangeRequest } from "@/lib/location-requests";
import { reviewLocationChangeRequestAction } from "@/actions/location-requests";

export function LocationChangeRequestsCard({
  initialRequests,
}: {
  initialRequests: PendingLocationChangeRequest[];
}) {
  const router = useRouter();
  const { language } = useLanguage();
  const isAm = language === "AM";
  const [requests, setRequests] =
    useState<PendingLocationChangeRequest[]>(initialRequests);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    setRequests(initialRequests);
  }, [initialRequests]);

  if (requests.length === 0) return null;

  const handleDecision = async (
    req: PendingLocationChangeRequest,
    decision: "APPROVE" | "REJECT",
    unlockOnly = false,
  ) => {
    setBusyId(req.id);
    const res = await reviewLocationChangeRequestAction({
      requestId: req.id,
      groupId: req.group_id,
      decision,
      unlockOnly,
    });
    setBusyId(null);

    if (!res.success) {
      toast.error(res.error || "Failed to review request");
      return;
    }

    toast.success(
      decision === "APPROVE"
        ? unlockOnly
          ? isAm
            ? "የቦታ ለውጥ ተፈቅዷል — ሰብሳቢው አዲሱን ቦታ መመዝገብ ይችላል።"
            : "Unlocked for leader re-registration."
          : isAm
            ? "አዲሱ የስብሰባ ቦታ ጸድቆ ተመዝግቧል።"
            : "New meeting coordinates approved."
        : isAm
          ? "የቦታ ለውጥ ጥያቄው ውድቅ ተደርጓል።"
          : "Location change request rejected.",
    );
    setRequests((prev) => prev.filter((r) => r.id !== req.id));
    router.refresh();
  };

  return (
    <section className="bg-white border border-amber-200 rounded-2xl overflow-hidden shadow-xs">
      <div className="px-5 py-4 bg-amber-50/70 border-b border-amber-200/80 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#005894] text-white flex items-center justify-center shrink-0">
            <Compass size={17} weight="bold" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-900 font-heading">
              {isAm
                ? "የስብሰባ ቦታ ለውጥ ጥያቄዎች"
                : "Pending Venue Change Requests"}
            </h2>
            <p className="text-[11px] text-slate-600">
              {isAm
                ? "ከቤተሰብ ሰብሳቢዎች የቀረቡ የቦታ ለውጥ ጥያቄዎች"
                : "Review new coordinates or unlock venue re-registration"}
            </p>
          </div>
        </div>

        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-200/70 text-amber-950 tabular-nums">
          {requests.length}
        </span>
      </div>

      <div className="divide-y divide-slate-900/[0.06]">
        {requests.map((req) => {
          const isBusy = busyId === req.id;
          const mapUrl = `https://www.google.com/maps/search/?api=1&query=${req.requested_latitude},${req.requested_longitude}`;
          return (
            <div
              key={req.id}
              className="p-4 sm:px-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#F5F8FC]/60 transition-colors"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/admin/families/${req.group_id}`}
                    className="text-sm font-semibold text-[#005894] hover:underline"
                  >
                    {req.groupName}
                  </Link>
                  {req.woreda && (
                    <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-[#E8F4FC] text-[#005F99]">
                      {req.woreda}
                    </span>
                  )}
                  {req.distance_from_current_meters != null && (
                    <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-amber-50 text-[#B87D0B] border border-amber-200 tabular-nums">
                      {isAm ? "ርቀት:" : "Shift:"}{" "}
                      {Math.round(req.distance_from_current_meters)}m
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                  {req.leaderName && <span>{req.leaderName}</span>}
                  <span className="font-mono text-[11px] text-slate-800 tabular-nums">
                    {Number(req.requested_latitude).toFixed(5)},{" "}
                    {Number(req.requested_longitude).toFixed(5)}
                  </span>
                  <a
                    href={mapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[#0077BE] hover:underline font-medium"
                  >
                    <MapTrifold size={13} weight="fill" />
                    <span>{isAm ? "ካርታ" : "Map"}</span>
                  </a>
                </div>

                {req.reason && (
                  <p className="text-xs text-slate-500">{req.reason}</p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => handleDecision(req, "APPROVE", false)}
                  className="h-9 px-3 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <CheckCircle size={15} weight="fill" />
                  <span>{isAm ? "አዲሱን ቦታ አጽድቅ" : "Approve Pin"}</span>
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => handleDecision(req, "APPROVE", true)}
                  className="h-9 px-3 rounded-lg bg-[#0077BE] hover:bg-[#005F99] text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <LockOpen size={15} weight="bold" />
                  <span>{isAm ? "እንደገና መዝግብ ፍቀድ" : "Unlock Edit"}</span>
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => handleDecision(req, "REJECT", false)}
                  className="h-9 px-3 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-medium inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <XCircle size={15} weight="bold" />
                  <span>{isAm ? "ውድቅ አድርግ" : "Reject"}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
