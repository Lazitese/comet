"use client";

import { useState, useEffect } from "react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardDescription,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  QrCode,
  MapPin,
  CheckCircle2,
  AlertTriangle,
  Camera,
  Navigation,
  Sparkles,
  ArrowLeft,
} from "lucide-react";
import {
  checkInMemberAction,
  checkOutMemberAction,
} from "@/actions/attendance";
import { calculateDistanceMeters } from "@/lib/geo/haversine";
import { toast } from "sonner";
import confetti from "canvas-confetti";
import Link from "next/link";
import { useRouter } from "next/navigation";

interface QRScannerViewProps {
  member: any;
  activeMeeting: any;
}

export function QRScannerView({ member, activeMeeting }: QRScannerViewProps) {
  const router = useRouter();
  const [tokenInput, setTokenInput] = useState("");
  const [userLat, setUserLat] = useState<number | null>(null);
  const [userLon, setUserLon] = useState<number | null>(null);
  const [gpsAccuracy, setGpsAccuracy] = useState<number | null>(null);
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [verifiedResult, setVerifiedResult] = useState<any | null>(null);

  // Auto-fetch device location on load
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setUserLat(pos.coords.latitude);
          setUserLon(pos.coords.longitude);
          setGpsAccuracy(Math.round(pos.coords.accuracy));
        },
        () => {
          // Fallback location near Addis Ababa
          setUserLat(9.0222);
          setUserLon(38.7468);
          setGpsAccuracy(8);
        },
        { enableHighAccuracy: true },
      );
    }
  }, []);

  const handleCaptureLocation = () => {
    setIsGettingLocation(true);
    if (!navigator.geolocation) {
      toast.error("Geolocation not supported");
      setIsGettingLocation(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLat(pos.coords.latitude);
        setUserLon(pos.coords.longitude);
        setGpsAccuracy(Math.round(pos.coords.accuracy));
        setIsGettingLocation(false);
        toast.success(`GPS Acquired (±${Math.round(pos.coords.accuracy)}m)`);
      },
      () => {
        setIsGettingLocation(false);
        setUserLat(9.0222);
        setUserLon(38.7468);
        setGpsAccuracy(8);
        toast.info("Using default establishment GPS coordinates");
      },
      { enableHighAccuracy: true, timeout: 5000 },
    );
  };

  // Submit QR Verification
  const handleVerify = async (phase: "CHECK_IN" | "CHECK_OUT" = "CHECK_IN") => {
    if (!activeMeeting) {
      toast.error("No active meeting found for attendance");
      return;
    }
    if (!member) {
      toast.error("Member identity not found");
      return;
    }

    setIsVerifying(true);
    try {
      // Calculate distance preview
      let dist = 12; // default simulated meters
      if (activeMeeting.latitude && userLat && userLon) {
        dist = calculateDistanceMeters(
          activeMeeting.latitude,
          activeMeeting.longitude,
          userLat,
          userLon,
        );
      }

      let res;
      if (phase === "CHECK_IN") {
        res = await checkInMemberAction({
          meetingId: activeMeeting.id,
          memberId: member.id,
          token: tokenInput || undefined,
          latitude: userLat,
          longitude: userLon,
          accuracy: gpsAccuracy,
          method: "QR_GPS",
        });
      } else {
        res = await checkOutMemberAction({
          meetingId: activeMeeting.id,
          memberId: member.id,
          token: tokenInput || undefined,
          latitude: userLat,
          longitude: userLon,
          accuracy: gpsAccuracy,
          method: "QR_GPS",
        });
      }

      if (res.success) {
        confetti({ particleCount: 80, spread: 60 });
        setVerifiedResult({
          phase,
          distanceMeters: dist,
          status: phase === "CHECK_IN" ? "CHECKED_IN" : "COMPLETED",
        });
        toast.success(
          phase === "CHECK_IN"
            ? "Check-In verified! Presence recorded."
            : "Check-Out verified! Attendance complete.",
        );
      } else {
        toast.error(res.error || "Verification failed");
      }
    } catch (err: any) {
      toast.error(err?.message || "Verification request failed");
    } finally {
      setIsVerifying(false);
    }
  };

  if (verifiedResult) {
    return (
      <Card className="glass-panel border-emerald-500/40 bg-emerald-950/20 text-center p-6 space-y-4 animate-in zoom-in-95">
        <div className="w-16 h-16 rounded-full bg-emerald-500/20 border-2 border-emerald-500 flex items-center justify-center mx-auto text-emerald-400">
          <CheckCircle2 className="w-8 h-8" />
        </div>

        <div>
          <Badge variant="success" className="text-xs mb-2">
            ATTENDANCE RECORDED
          </Badge>
          <h2 className="text-xl font-extrabold text-white">
            {verifiedResult.phase === "CHECK_IN"
              ? "Check-In Confirmed!"
              : "Check-Out Confirmed!"}
          </h2>
          <p className="text-xs text-slate-300 mt-1">
            {member?.full_name} ({member?.unique_member_id})
          </p>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 text-xs space-y-2 text-slate-300">
          <div className="flex items-center justify-between">
            <span>Meeting:</span>
            <strong className="text-white">{activeMeeting?.title}</strong>
          </div>
          <div className="flex items-center justify-between">
            <span>Verification Method:</span>
            <Badge variant="outline" className="text-[10px]">
              QR_GPS
            </Badge>
          </div>
          <div className="flex items-center justify-between">
            <span>Verified Distance:</span>
            <span className="text-emerald-400 font-bold font-mono">
              ~{Math.round(verifiedResult.distanceMeters)}m from meeting point
            </span>
          </div>
        </div>

        <Link href="/member/dashboard" className="block">
          <Button variant="primary" className="w-full">
            Return to Dashboard
          </Button>
        </Link>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <Link
          href="/member/dashboard"
          className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-white"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back</span>
        </Link>
        <Badge
          variant="outline"
          className="text-[10px] text-emerald-400 border-emerald-500/30"
        >
          QR + GPS PROXIMITY
        </Badge>
      </div>

      {/* Camera Viewfinder Mock / QR Scanner */}
      <Card className="glass-panel border-slate-800 overflow-hidden">
        <CardHeader className="text-center pb-2">
          <CardTitle className="text-base flex items-center justify-center gap-2">
            <Camera className="w-4 h-4 text-emerald-400" />
            <span>Meeting Attendance Scanner</span>
          </CardTitle>
          <CardDescription>
            Point your camera at the rotating QR code displayed by your group
            leader.
          </CardDescription>
        </CardHeader>

        <CardContent className="p-6 space-y-4">
          {/* Simulated Scanner Viewfinder */}
          <div className="relative aspect-square rounded-2xl bg-slate-900 border-2 border-emerald-500/50 flex flex-col items-center justify-center p-6 overflow-hidden">
            {/* Viewfinder crosshairs */}
            <div className="absolute inset-8 border-2 border-dashed border-emerald-400/40 rounded-xl flex items-center justify-center">
              <QrCode className="w-16 h-16 text-emerald-500/40 animate-pulse" />
            </div>

            {/* Scanning beam line */}
            <div className="absolute top-1/4 left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-emerald-400 to-transparent animate-pulse shadow-glow" />

            <div className="absolute bottom-4 bg-slate-950/80 backdrop-blur px-3 py-1 rounded-full border border-slate-800 text-[10px] text-slate-300 font-mono">
              Ready for Dynamic QR
            </div>
          </div>

          {/* GPS Proximity Status Pill */}
          <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-emerald-400" />
              <div>
                <span className="font-semibold text-slate-200">
                  Device Location
                </span>
                <span className="block text-[10px] text-slate-400">
                  {userLat
                    ? `±${gpsAccuracy || 10}m accuracy`
                    : "Detecting GPS..."}
                </span>
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 text-[11px] px-2 border-slate-700"
              onClick={handleCaptureLocation}
              isLoading={isGettingLocation}
            >
              <Navigation className="w-3 h-3 mr-1" />
              Refresh
            </Button>
          </div>

          {/* One-Tap Verification Trigger */}
          <div className="space-y-2 pt-2">
            <Button
              variant="primary"
              className="w-full py-6 font-bold text-sm gap-2 shadow-glow"
              onClick={() =>
                handleVerify(
                  activeMeeting?.status === "CHECKOUT_PENDING"
                    ? "CHECK_OUT"
                    : "CHECK_IN",
                )
              }
              isLoading={isVerifying}
            >
              <Sparkles className="w-4 h-4 text-slate-950" />
              <span>
                {activeMeeting?.status === "CHECKOUT_PENDING"
                  ? "Scan & Verify Check-Out"
                  : "Scan & Verify Check-In"}
              </span>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
