"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function checkInMemberAction(params: {
  meetingId: string;
  memberId: string;
  token?: string;
  latitude?: number | null;
  longitude?: number | null;
  accuracy?: number | null;
  method: "QR_GPS" | "FACE_LIVENESS" | "MANUAL_EXCEPTION";
  deviceId?: string;
}) {
  const supabase = await createClient();

  const { data, error } = await supabase.rpc("rpc_check_in_member", {
    p_meeting_id: params.meetingId,
    p_member_id: params.memberId,
    p_token: params.token || null,
    p_lat: params.latitude || null,
    p_lon: params.longitude || null,
    p_accuracy: params.accuracy || null,
    p_method: params.method,
    p_device_id: params.deviceId || null,
  });

  if (error) {
    return { success: false, error: error.message };
  }

  revalidatePath(`/leader/meetings/${params.meetingId}`);
  revalidatePath(`/member/dashboard`);
  return { success: true, data };
}

export async function checkOutMemberAction(params: {
  meetingId: string;
  memberId: string;
  token?: string;
  latitude?: number | null;
  longitude?: number | null;
  accuracy?: number | null;
  method: "QR_GPS" | "FACE_LIVENESS" | "MANUAL_EXCEPTION";
  deviceId?: string;
}) {
  const supabase = await createClient();

  const { data, error } = await supabase.rpc("rpc_check_out_member", {
    p_meeting_id: params.meetingId,
    p_member_id: params.memberId,
    p_token: params.token || null,
    p_lat: params.latitude || null,
    p_lon: params.longitude || null,
    p_accuracy: params.accuracy || null,
    p_method: params.method,
    p_device_id: params.deviceId || null,
  });

  if (error) {
    return { success: false, error: error.message };
  }

  revalidatePath(`/leader/meetings/${params.meetingId}`);
  revalidatePath(`/member/dashboard`);
  return { success: true, data };
}
