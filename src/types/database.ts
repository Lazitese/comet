export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type UserRole = "SUPER_ADMIN" | "ADMIN" | "LEADER" | "MEMBER";
export type MemberStatus = "ACTIVE" | "SUSPENDED" | "REMOVED";
export type GroupStatus = "ACTIVE" | "INACTIVE" | "SUSPENDED" | "ARCHIVED";
export type AssignmentType = "PERMANENT" | "TEMPORARY";
export type ScheduleType = "ONE_TIME" | "RECURRING";
export type OccurrenceStatus =
  | "UPCOMING"
  | "DUE"
  | "ACTIVE"
  | "OVERDUE"
  | "UNRECORDED"
  | "COMPLETED"
  | "MISSED"
  | "CANCELLED"
  | "FLAGGED";

export type MeetingType = "SCHEDULED" | "EXTRA";
export type MeetingStatus =
  | "DRAFT"
  | "ACTIVE"
  | "CHECKOUT_PENDING"
  | "COMPLETED"
  | "CANCELLED";

export type AttendanceStatus =
  | "INVITED"
  | "ABSENT"
  | "CHECKED_IN"
  | "COMPLETED"
  | "INCOMPLETE"
  | "FLAGGED";

export type VerificationType =
  | "QR_SCAN"
  | "GPS_VALIDATION"
  | "FACE_MATCH"
  | "LIVENESS_CHECK"
  | "MANUAL_OVERRIDE";

export type AttendanceMethod = "QR_GPS" | "FACE_LIVENESS" | "MANUAL_EXCEPTION";

export interface Profile {
  id: string;
  full_name: string;
  unique_member_id: string | null;
  phone_number: string | null;

  grandfather_name?: string | null;
  gender?: string | null;
  age?: number | null;
  ethnicity?: string | null;
  membership_year?: string | null;
  membership_level?: string | null;

  role: UserRole;
  status: MemberStatus;
  created_at: string;
  updated_at: string;
}

export interface Member {
  id: string;
  auth_user_id: string | null;
  full_name: string;
  unique_member_id: string;
  phone_number: string | null;

  grandfather_name?: string | null;
  gender?: string | null;
  age?: number | null;
  ethnicity?: string | null;
  membership_year?: string | null;
  membership_level?: string | null;

  status: MemberStatus;
  created_at: string;
  updated_at: string;
}

export interface Group {
  id: string;
  name: string;
  description: string | null;

  subcity?: string | null;
  woreda?: string | null;
  union_name?: string | null;
  family_type?: string | null;

  status: GroupStatus;
  default_region?: string | null;
  default_city?: string | null;
  default_sub_city?: string | null;
  default_woreda?: string | null;
  default_kebele?: string | null;
  created_at: string;
  updated_at: string;
}

export interface MemberGroupAssignment {
  id: string;
  member_id: string;
  group_id: string;
  assignment_type: AssignmentType;
  starts_at: string;
  ends_at: string | null;
  previous_group_id: string | null;
  created_by: string | null;
  created_at: string;
  member?: Member;
  group?: Group;
}

export interface GroupLeadershipAssignment {
  id: string;
  group_id: string;
  member_id: string;
  starts_at: string;
  ends_at: string | null;
  assigned_by: string | null;
  created_at: string;
  member?: Member;
  group?: Group;
}

export interface RecurrenceRule {
  frequency: "DAILY" | "WEEKLY" | "BIWEEKLY" | "MONTHLY";
  interval: number;
  days?: ("MONDAY" | "TUESDAY" | "WEDNESDAY" | "THURSDAY" | "FRIDAY" | "SATURDAY" | "SUNDAY")[];
  time: string;
}

export interface MeetingSchedule {
  id: string;
  group_id: string;
  title: string | null;
  schedule_type: ScheduleType;
  timezone: string;
  start_date: string;
  end_date: string | null;
  recurrence_rule: RecurrenceRule;
  status: string;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  group?: Group;
}

export interface MeetingOccurrence {
  id: string;
  schedule_id: string;
  group_id: string;
  expected_start_at: string;
  expected_end_at: string | null;
  status: OccurrenceStatus;
  created_at: string;
  updated_at: string;
  group?: Group;
  schedule?: MeetingSchedule;
}

export interface Meeting {
  id: string;
  occurrence_id: string | null;
  group_id: string;
  leader_id: string;
  meeting_type: MeetingType;
  title: string;
  agenda: string | null;
  latitude: number | null;
  longitude: number | null;
  location_radius_meters: number;
  scheduled_start_at: string | null;
  actual_start_at: string | null;
  actual_end_at: string | null;
  status: MeetingStatus;
  region?: string | null;
  city?: string | null;
  sub_city?: string | null;
  woreda?: string | null;
  kebele?: string | null;
  location_source?: string | null;
  location_resolved_at?: string | null;
  created_at: string;
  updated_at: string;
  group?: Group;
  leader?: Member;
}

export interface MeetingParticipant {
  id: string;
  meeting_id: string;
  member_id: string;
  group_assignment_id: string | null;
  expected_at: string;
  attendance_required: boolean;
  created_at: string;
  member?: Member;
}

export interface AttendanceRecord {
  id: string;
  meeting_id: string;
  member_id: string;
  check_in_at: string | null;
  check_out_at: string | null;
  check_in_method: AttendanceMethod | null;
  check_out_method: AttendanceMethod | null;
  status: AttendanceStatus;
  created_at: string;
  updated_at: string;
  member?: Member;
}

export interface VerificationEvent {
  id: string;
  attendance_id: string | null;
  meeting_id: string;
  member_id: string;
  verification_type: VerificationType;
  success: boolean;
  latitude: number | null;
  longitude: number | null;
  gps_accuracy: number | null;
  device_identifier: string | null;
  risk_flags: Json | null;
  metadata: Json | null;
  created_at: string;
}

export interface AttendanceToken {
  id: string;
  meeting_id: string;
  token: string;
  phase: "CHECK_IN" | "CHECK_OUT";
  nonce: string;
  expires_at: string;
  created_at: string;
}

export interface MeetingSummary {
  id: string;
  meeting_id: string;
  summary: string;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface MeetingDecision {
  id: string;
  meeting_id: string;
  content: string;
  created_by: string | null;
  created_at: string;
}

export interface MeetingActionItem {
  id: string;
  meeting_id: string;
  description: string;
  assigned_member_id: string | null;
  due_date: string | null;
  status: "OPEN" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
  created_at: string;
  updated_at: string;
  assigned_member?: Member;
}

export interface AuditEvent {
  id: string;
  actor_id: string | null;
  event_type: string;
  entity_type: string;
  entity_id: string | null;
  previous_data: Json | null;
  new_data: Json | null;
  reason: string | null;
  ip_address: string | null;
  created_at: string;
}

export interface GroupComplianceSummary {
  group_id: string;
  group_name: string;
  group_status: GroupStatus;
  total_expected_meetings: number;
  completed_meetings: number;
  unrecorded_meetings: number;
  extra_meetings: number;
  compliance_percentage: number;
}

export interface MemberAttendanceSummary {
  member_id: string;
  full_name: string;
  unique_member_id: string;
  member_status: MemberStatus;
  current_group_id: string | null;
  current_group_name: string | null;
  total_expected_meetings: number;
  completed_attendances: number;
  incomplete_attendances: number;
  absences: number;
  attendance_percentage: number;
}

export interface ActiveMeetingMonitor {
  meeting_id: string;
  title: string;
  meeting_type: MeetingType;
  actual_start_at: string;
  status: MeetingStatus;
  latitude: number | null;
  longitude: number | null;
  location_radius_meters: number;
  group_id: string;
  group_name: string;
  leader_name: string;
  total_expected: number;
  present_count: number;
  completed_count: number;
}
