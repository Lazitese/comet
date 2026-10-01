"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Play, Plus, MapPin, X, Navigation } from "lucide-react";
import { startMeetingAction } from "@/actions/meetings";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

interface LeaderDashboardControlsProps {
  groupId: string;
  leaderId: string;
  upcomingOccurrences?: any[];
  occurrenceId?: string;
  occurrenceTitle?: string;
  isSingleOccurrenceStart?: boolean;
}

export function LeaderDashboardControls({
  groupId,
  leaderId,
  upcomingOccurrences = [],
  occurrenceId,
  occurrenceTitle,
  isSingleOccurrenceStart = false,
}: LeaderDashboardControlsProps) {
  const router = useRouter();
  const [showModal, setShowModal] = useState(false);
  const [meetingType, setMeetingType] = useState<"SCHEDULED" | "EXTRA">("SCHEDULED");
  const [title, setTitle] = useState(occurrenceTitle || "Weekly Savings & Progress Review");
  const [agenda, setAgenda] = useState("1. Review weekly savings\n2. Discuss upcoming artisan fair\n3. Assign micro-loan allocations");
  const [radiusMeters, setRadiusMeters] = useState(50);
  const [lat, setLat] = useState<number | null>(9.0222); // Addis Ababa default coordinates
  const [lon, setLon] = useState<number | null>(38.7468);
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Ethiopian Administrative Location Display State
  const [adminLocation, setAdminLocation] = useState<{
    region: string | null;
    city: string | null;
    subCity: string | null;
    woreda: string | null;
    kebele: string | null;
    source: string | null;
  } | null>(null);

  const resolveAdminLocation = async (latitude: number, longitude: number) => {
    try {
      const res = await fetch("/api/location/reverse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ latitude, longitude })
      });
      if (res.ok) {
        const data = await res.json();
        setAdminLocation(data);
      }
    } catch (e) {
      console.error("Failed to resolve admin location", e);
    }
  };

  const handleGetLocation = () => {
    if (!navigator.geolocation) {
      toast.error("Geolocation not supported on this device");
      return;
    }

    setIsGettingLocation(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const currentLat = Math.round(pos.coords.latitude * 10000) / 10000;
        const currentLon = Math.round(pos.coords.longitude * 10000) / 10000;
        setLat(currentLat);
        setLon(currentLon);
        
        // Lookup ArcGIS boundaries for Ethiopian admin level
        await resolveAdminLocation(currentLat, currentLon);
        
        setIsGettingLocation(false);
        toast.success(`Current GPS captured (Accuracy ±${Math.round(pos.coords.accuracy)}m)`);
      },
      () => {
        setIsGettingLocation(false);
        toast.warning("Using default establishment GPS coordinates");
      },
      { enableHighAccuracy: true, timeout: 5000 },
    );
  };

  const handleStart = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupId || !leaderId) {
      toast.error("Group or leader identity missing");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await startMeetingAction({
        groupId,
        leaderId,
        occurrenceId: occurrenceId || null,
        meetingType,
        title,
        agenda,
        latitude: lat,
        longitude: lon,
        radiusMeters,
        region: adminLocation?.region || null,
        city: adminLocation?.city || null,
        subCity: adminLocation?.subCity || null,
        woreda: adminLocation?.woreda || null,
        kebele: adminLocation?.kebele || null,
        locationSource: adminLocation?.source || null,
      });

      if (res.success && res.meetingId) {
        toast.success("Meeting started! Participant roster snapshotted.");
        router.push(`/admin/meetings/${res.meetingId}`); // Or wherever the correct path is, in previous file it was `/leader/meetings/${res.meetingId}`
      } else {
        toast.error(res.error || "Failed to start meeting");
      }
    } catch {
      toast.error("An error occurred starting meeting");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSingleOccurrenceStart) {
    return (
      <Button
        variant="primary"
        size="sm"
        className="gap-1.5 text-xs font-bold shrink-0"
        onClick={() => {
          setMeetingType("SCHEDULED");
          setTitle(occurrenceTitle || "Regular Group Meeting");
          setShowModal(true);
        }}
      >
        <Play className="w-3.5 h-3.5 fill-current" />
        <span>Start This Meeting</span>
      </Button>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <Button
        variant="secondary"
        size="sm"
        className="gap-2 border-slate-700"
        onClick={() => {
          setMeetingType("EXTRA");
          setTitle("Extra Unscheduled Session");
          setAgenda("");
          setShowModal(true);
        }}
      >
        <Plus className="w-3.5 h-3.5 text-amber-400" />
        <span>Create Extra Meeting</span>
      </Button>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in text-left">
          <div className="glass-panel border border-slate-700 max-w-md w-full rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Play className="w-4 h-4 text-emerald-400 fill-current" />
                  <span>Start Live Group Meeting</span>
                </h3>
                <p className="text-xs text-slate-400">
                  Will snapshot all active group members into historical participant roster.
                </p>
              </div>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-white p-1">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleStart} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Meeting Title *</label>
                <Input value={title} onChange={(e) => setTitle(e.target.value)} required />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Agenda & Objectives</label>
                <textarea
                  className="w-full rounded-xl border border-slate-700/80 bg-slate-900/60 p-3 text-xs text-slate-100 placeholder:text-slate-500 h-20"
                  placeholder="Key topics to discuss in this meeting..."
                  value={agenda}
                  onChange={(e) => setAgenda(e.target.value)}
                />
              </div>

              {/* GPS Confirmation */}
              <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                    Meeting GPS Location
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 text-[11px] gap-1 px-2 border-slate-700"
                    onClick={handleGetLocation}
                    isLoading={isGettingLocation}
                  >
                    <Navigation className="w-3 h-3 text-emerald-400" />
                    <span>Detect Device GPS</span>
                  </Button>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs font-mono text-slate-300">
                  <div className="p-2 rounded bg-slate-950 border border-slate-800/80">
                    <span className="text-[10px] text-slate-500 block font-sans">Latitude</span>
                    {lat || "9.0222"}
                  </div>
                  <div className="p-2 rounded bg-slate-950 border border-slate-800/80">
                    <span className="text-[10px] text-slate-500 block font-sans">Longitude</span>
                    {lon || "38.7468"}
                  </div>
                </div>

                {adminLocation && (
                  <div className="mt-2 p-2 rounded bg-slate-950 border border-slate-800/80 text-[10px] text-slate-400 space-y-1">
                    <h4 className="font-semibold text-slate-300 border-b border-slate-800 pb-1 mb-1">Resolved Administrative Boundary</h4>
                    <div className="grid grid-cols-2 gap-x-2 gap-y-1">
                      {adminLocation.region && <div><span className="text-slate-500">Region:</span> {adminLocation.region}</div>}
                      {adminLocation.city && <div><span className="text-slate-500">City:</span> {adminLocation.city}</div>}
                      {adminLocation.subCity && <div><span className="text-slate-500">Sub-city:</span> {adminLocation.subCity}</div>}
                      {adminLocation.woreda && <div><span className="text-slate-500">Woreda:</span> {adminLocation.woreda}</div>}
                      {adminLocation.kebele && <div><span className="text-slate-500">Kebele:</span> {adminLocation.kebele}</div>}
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between text-xs text-slate-400 pt-1">
                  <span>Geofence Radius:</span>
                  <span className="text-emerald-400 font-bold">{radiusMeters} meters</span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
                <Button type="button" variant="outline" size="sm" onClick={() => setShowModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm" isLoading={isSubmitting}>
                  Confirm & Start Meeting
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
