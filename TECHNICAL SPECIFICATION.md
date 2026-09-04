# High-Integrity Group Meeting Platform

## Technical Architecture & Implementation Specification

---

# 1. Technology Stack

## Frontend

* Next.js
* TypeScript
* React
* Tailwind CSS
* shadcn/ui

Recommended supporting libraries:

* TanStack Query for server-state management where needed
* React Hook Form
* Zod
* Recharts for analytics
* Lucide React for icons

---

# 2. Backend

Supabase provides:

* PostgreSQL
* Authentication
* Row Level Security
* Realtime
* Storage
* Edge Functions
* Database functions
* Scheduled jobs where required

The application architecture should be:

```text
NEXT.JS APPLICATION
        │
        ├── Server Components
        ├── Server Actions
        ├── Route Handlers
        │
        ▼
SUPABASE
        │
        ├── PostgreSQL
        ├── Auth
        ├── RLS
        ├── Realtime
        ├── Storage
        └── Edge Functions
```

Do not build a separate Express backend unless a specific requirement later justifies it.

---

# 3. Application Architecture

The application should logically contain three experiences.

```text
APP
│
├── Admin Dashboard
│
├── Leader Experience
│
└── Member Experience
```

Suggested route structure:

```text
app/

├── (auth)/
│   ├── login/
│   └── onboarding/
│
├── admin/
│   ├── dashboard/
│   ├── members/
│   ├── groups/
│   ├── schedules/
│   ├── meetings/
│   ├── reports/
│   ├── analytics/
│   └── audit/
│
├── leader/
│   ├── dashboard/
│   ├── meetings/
│   └── attendance/
│
├── member/
│   ├── dashboard/
│   ├── meetings/
│   └── history/
│
└── api/
```

All role authorization must happen server-side.

Never rely exclusively on hidden navigation items.

---

# 4. Authentication & Roles

Use Supabase Auth.

Primary identity:

```text
auth.users
```

Application profile:

```sql
profiles
```

Recommended schema:

```sql
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,

  full_name text not null,

  unique_member_id text unique,

  phone_number text,

  role text not null default 'MEMBER',

  status text not null default 'ACTIVE',

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
```

Roles:

```text
SUPER_ADMIN
ADMIN
LEADER
MEMBER
```

A member may exist in the organizational database without having a Supabase Auth account initially.

This is important because many members do not own smartphones.

Therefore:

```text
PERSON RECORD
≠
APPLICATION ACCOUNT
```

A smartphone member can later be linked to:

```text
auth.users.id
```

---

# 5. People Architecture

Recommended separation:

```text
members
        │
        ├── profile/account
        │
        ├── group assignments
        │
        ├── leadership assignments
        │
        ├── identity enrollment
        │
        └── attendance history
```

Do not make the application account mandatory for all members.

---

# 6. Members Table

```sql
create table public.members (

  id uuid primary key default gen_random_uuid(),

  auth_user_id uuid unique references auth.users(id),

  full_name text not null,

  unique_member_id text not null unique,

  phone_number text,

  status text not null default 'ACTIVE',

  created_at timestamptz not null default now(),

  updated_at timestamptz not null default now()
);
```

Statuses:

```text
ACTIVE
SUSPENDED
REMOVED
```

Removed members must remain historically queryable.

Do not hard delete them.

---

# 7. Groups

```sql
create table public.groups (

  id uuid primary key default gen_random_uuid(),

  name text not null,

  status text not null default 'ACTIVE',

  created_at timestamptz not null default now(),

  updated_at timestamptz not null default now()
);
```

---

# 8. Member Group Assignment History

This table is critical.

```sql
create table public.member_group_assignments (

  id uuid primary key default gen_random_uuid(),

  member_id uuid not null
    references public.members(id),

  group_id uuid not null
    references public.groups(id),

  assignment_type text not null,

  starts_at timestamptz not null,

  ends_at timestamptz,

  previous_group_id uuid
    references public.groups(id),

  created_by uuid
    references auth.users(id),

  created_at timestamptz not null default now()
);
```

Assignment types:

```text
PERMANENT
TEMPORARY
```

Business rule:

```text
ONE MEMBER
=
ONE ACTIVE GROUP
```

The database should enforce this where practical.

A partial unique index can prevent multiple active assignments.

---

# 9. Leadership History

```sql
create table public.group_leadership_assignments (

  id uuid primary key default gen_random_uuid(),

  group_id uuid not null
    references public.groups(id),

  member_id uuid not null
    references public.members(id),

  starts_at timestamptz not null,

  ends_at timestamptz,

  assigned_by uuid
    references auth.users(id),

  created_at timestamptz not null default now()
);
```

Never overwrite historical leadership.

---

# 10. Meeting Schedules

```sql
create table public.meeting_schedules (

  id uuid primary key default gen_random_uuid(),

  group_id uuid not null
    references public.groups(id),

  title text,

  schedule_type text not null,

  timezone text not null default 'Africa/Addis_Ababa',

  start_date date not null,

  end_date date,

  recurrence_rule jsonb,

  status text not null default 'ACTIVE',

  created_by uuid
    references auth.users(id),

  created_at timestamptz not null default now(),

  updated_at timestamptz not null default now()
);
```

Schedule types:

```text
ONE_TIME
RECURRING
```

Example recurrence rule:

```json
{
  "frequency": "WEEKLY",
  "interval": 1,
  "days": ["TUESDAY"],
  "time": "17:00"
}
```

Do not depend entirely on frontend recurrence calculations.

Occurrence generation must happen server-side.

---

# 11. Meeting Occurrences

This table represents meetings that are expected to happen.

```sql
create table public.meeting_occurrences (

  id uuid primary key default gen_random_uuid(),

  schedule_id uuid
    references public.meeting_schedules(id),

  group_id uuid not null
    references public.groups(id),

  expected_start_at timestamptz not null,

  expected_end_at timestamptz,

  status text not null default 'UPCOMING',

  created_at timestamptz not null default now(),

  updated_at timestamptz not null default now()
);
```

Statuses:

```text
UPCOMING
DUE
ACTIVE
OVERDUE
UNRECORDED
COMPLETED
MISSED
CANCELLED
FLAGGED
```

This table is essential.

Without it, the system cannot know:

> What meetings should have happened but never got recorded.

---

# 12. Actual Meetings

```sql
create table public.meetings (

  id uuid primary key default gen_random_uuid(),

  occurrence_id uuid
    references public.meeting_occurrences(id),

  group_id uuid not null
    references public.groups(id),

  leader_id uuid not null
    references public.members(id),

  meeting_type text not null,

  title text not null,

  agenda text,

  latitude numeric,

  longitude numeric,

  location_radius_meters integer
    default 50,

  scheduled_start_at timestamptz,

  actual_start_at timestamptz,

  actual_end_at timestamptz,

  status text not null,

  created_at timestamptz not null default now(),

  updated_at timestamptz not null default now()
);
```

Meeting types:

```text
SCHEDULED
EXTRA
```

Meeting statuses:

```text
DRAFT
ACTIVE
CHECKOUT_PENDING
COMPLETED
CANCELLED
```

---

# 13. Attendance Records

One record per member per meeting.

```sql
create table public.attendance_records (

  id uuid primary key default gen_random_uuid(),

  meeting_id uuid not null
    references public.meetings(id),

  member_id uuid not null
    references public.members(id),

  check_in_at timestamptz,

  check_out_at timestamptz,

  check_in_method text,

  check_out_method text,

  status text not null default 'INVITED',

  created_at timestamptz not null default now(),

  updated_at timestamptz not null default now(),

  unique(meeting_id, member_id)
);
```

Methods:

```text
QR_GPS
FACE_LIVENESS
MANUAL_EXCEPTION
```

Statuses:

```text
INVITED
ABSENT
CHECKED_IN
COMPLETED
INCOMPLETE
FLAGGED
```

---

# 14. Verification Events

Do not put all verification information directly inside attendance records.

Verification attempts are historical events.

```sql
create table public.verification_events (

  id uuid primary key default gen_random_uuid(),

  attendance_id uuid
    references public.attendance_records(id),

  meeting_id uuid not null
    references public.meetings(id),

  member_id uuid not null
    references public.members(id),

  verification_type text not null,

  success boolean not null,

  latitude numeric,

  longitude numeric,

  gps_accuracy numeric,

  device_identifier text,

  risk_flags jsonb,

  metadata jsonb,

  created_at timestamptz not null default now()
);
```

Types:

```text
QR_SCAN
GPS_VALIDATION
FACE_MATCH
LIVENESS_CHECK
```

---

# 15. QR Architecture

Dynamic QR codes must never contain:

```text
meeting_id only
```

That would be trivial to reuse.

Instead:

```text
QR
│
▼
SHORT-LIVED SIGNED TOKEN
│
├── Meeting ID
├── Session Type
├── Expiration
├── Random Nonce
└── Signature
```

Example conceptual payload:

```json
{
  "meeting": "uuid",
  "type": "CHECK_IN",
  "nonce": "random-value",
  "expires_at": 1234567890
}
```

QR codes should rotate regularly while the attendance window is active.

Recommended architecture:

```text
LEADER DEVICE
      │
      ▼
Request Attendance Token
      │
      ▼
SERVER / EDGE FUNCTION
      │
      ▼
Create Short-Lived Token
      │
      ▼
DISPLAY QR
```

When scanned:

```text
MEMBER
   │
   ▼
Scan Token
   │
   ▼
Send Token + GPS
   │
   ▼
SERVER VALIDATES
   │
   ├── Meeting Active?
   ├── Token Valid?
   ├── Token Expired?
   ├── Member Eligible?
   ├── Already Checked In?
   └── GPS Within Radius?
```

Only the server decides whether attendance is valid.

---

# 16. GPS Validation

GPS distance must be calculated server-side.

Inputs:

```text
Meeting Latitude
Meeting Longitude

Member Latitude
Member Longitude
```

Use the Haversine formula or a PostGIS geographic query.

Recommended future upgrade:

```text
PostGIS
```

For V1:

A PostgreSQL function is sufficient.

Validation:

```text
distance <= location_radius
```

Also inspect:

```text
gps_accuracy
```

Example:

```text
Distance:
42 meters

GPS Accuracy:
8 meters

✓ Valid
```

But:

```text
Distance:
45 meters

GPS Accuracy:
120 meters

⚠ Location unreliable
```

---

# 17. Face and Liveness Architecture

Face verification should not be implemented as a random frontend library with no security model.

The system needs two separate processes.

## Face Verification

Question:

> Does this live face match the enrolled member?

## Liveness

Question:

> Is this a real person physically in front of the camera right now?

Recommended architecture:

```text
LEADER DEVICE CAMERA
       │
       ▼
CAPTURE LIVE INPUT
       │
       ▼
LIVENESS ENGINE
       │
       ▼
FACE MATCH ENGINE
       │
       ▼
VERIFICATION RESULT
       │
       ▼
SUPABASE FUNCTION
       │
       ▼
ATTENDANCE RECORD
```

Do not store unnecessary raw biometric media.

Store only what is required for future verification and audit requirements.

The biometric provider should be abstracted.

Example interface:

```text
IdentityVerificationProvider

enrollFace()

verifyFace()

checkLiveness()
```

This allows changing providers later.

---

# 18. Meeting Content

## Summaries

```sql
create table public.meeting_summaries (

  id uuid primary key default gen_random_uuid(),

  meeting_id uuid not null
    unique
    references public.meetings(id),

  summary text not null,

  created_by uuid
    references auth.users(id),

  created_at timestamptz not null default now(),

  updated_at timestamptz not null default now()
);
```

---

# 19. Decisions

```sql
create table public.meeting_decisions (

  id uuid primary key default gen_random_uuid(),

  meeting_id uuid not null
    references public.meetings(id),

  content text not null,

  created_by uuid
    references auth.users(id),

  created_at timestamptz not null default now()
);
```

---

# 20. Action Items

```sql
create table public.meeting_action_items (

  id uuid primary key default gen_random_uuid(),

  meeting_id uuid not null
    references public.meetings(id),

  description text not null,

  assigned_member_id uuid
    references public.members(id),

  due_date date,

  status text not null default 'OPEN',

  created_at timestamptz not null default now(),

  updated_at timestamptz not null default now()
);
```

---

# 21. Audit Logs

Audit logs are mandatory.

```sql
create table public.audit_events (

  id uuid primary key default gen_random_uuid(),

  actor_id uuid
    references auth.users(id),

  event_type text not null,

  entity_type text not null,

  entity_id uuid,

  previous_data jsonb,

  new_data jsonb,

  reason text,

  created_at timestamptz not null default now()
);
```

Examples:

```text
MEMBER_CREATED
MEMBER_MOVED
MEMBER_SUSPENDED

GROUP_CREATED
GROUP_ARCHIVED

LEADER_ASSIGNED
LEADER_REPLACED

MEETING_STARTED
MEETING_COMPLETED

SCHEDULE_CREATED
SCHEDULE_CHANGED
```

The frontend must never allow editing audit records.

---

# 22. Realtime Architecture

Use Supabase Realtime selectively.

Realtime should power:

```text
LIVE MEETING ATTENDANCE
```

Example:

```text
Leader starts meeting

Attendance:
0

Member checks in

Attendance:
1

Member checks in

Attendance:
2
```

The leader interface updates automatically.

Admin dashboard may subscribe to:

```text
ACTIVE MEETINGS
```

This allows:

```text
LIVE GROUP ACTIVITY

Group A
Meeting Active
14 / 23 Present

Group B
No Activity

Group C
Completed
```

Do not subscribe the entire application to every database table.

Scope realtime subscriptions narrowly.

---

# 23. Supabase Storage

Use buckets such as:

```text
private-identity-enrollment

meeting-reports

temporary-verification
```

Identity and verification assets must never use public buckets.

Access must be controlled through RLS and signed URLs.

---

# 24. Row Level Security

RLS must be enabled on all application tables.

Basic authorization model:

## Admin

```text
Full organizational access.
```

## Leader

```text
Can access:

Assigned group
Assigned members
Assigned meetings
Attendance for assigned meetings
```

Cannot access unrelated groups.

## Member

```text
Can access:

Own profile
Own attendance
Own meetings
Authorized summaries
```

A member must never query:

```text
Other members' identity data
Other groups' attendance
```

---

# 25. Security Rules

Never trust:

* Client-side role checks
* Client GPS distance calculations
* QR validation in the browser
* Attendance status sent directly from the client

Sensitive operations should go through:

```text
Server Action
or
Supabase Edge Function
```

Examples:

```text
startMeeting()

generateAttendanceToken()

verifyCheckIn()

verifyCheckOut()

verifyFaceAttendance()

completeMeeting()
```

---

# 26. Important Database Functions

Create database functions or RPC endpoints for complex atomic operations.

Examples:

## start_meeting()

Must atomically:

```text
Validate Leader
+
Validate Group
+
Validate Meeting
+
Validate Occurrence
+
Create Meeting State
+
Set Actual Start Time
+
Create Audit Event
```

---

## check_in_member()

Must atomically:

```text
Validate Meeting Active
+
Validate Member
+
Validate Token
+
Validate GPS
+
Prevent Duplicate Check-In
+
Create Verification Event
+
Update Attendance
+
Create Audit Event
```

---

## complete_meeting()

Must:

```text
Require Summary
+
Require Meeting Active
+
Set Checkout Complete
+
Finalize Attendance States
+
Set Meeting Completed
+
Update Occurrence
+
Create Audit Event
```

---

# 27. Analytics Queries

Do not calculate everything on the frontend.

Use SQL views.

Example:

```text
group_compliance_summary
```

Returns:

```text
Group

Expected Meetings
Completed Meetings
Unrecorded Meetings
Attendance Percentage
Compliance Percentage
```

Another:

```text
member_attendance_summary
```

Returns:

```text
Member

Expected
Completed
Absent
Incomplete

Attendance %
```

This makes the dashboard fast and consistent.

---

# 28. Suggested Project Structure

```text
src/

├── app/
│
├── components/
│   ├── ui/
│   ├── admin/
│   ├── leader/
│   └── member/
│
├── features/
│   ├── members/
│   ├── groups/
│   ├── schedules/
│   ├── meetings/
│   ├── attendance/
│   ├── verification/
│   └── analytics/
│
├── lib/
│   ├── supabase/
│   ├── auth/
│   ├── permissions/
│   ├── geo/
│   └── validation/
│
├── actions/
│
└── types/
```

Feature logic should not be scattered randomly across page components.

---

# 29. Recommended Development Sequence

## Sprint 1

Foundation.

```text
Next.js
Supabase
Auth
Roles
RLS
```

## Sprint 2

Organization management.

```text
Members
Groups
Assignments
Leadership
```

## Sprint 3

Scheduling.

```text
Schedules
Occurrences
Compliance States
```

## Sprint 4

Leader workflow.

```text
Start Meeting
Live Meeting
Summary
Complete
```

## Sprint 5

Attendance.

```text
Dynamic QR
GPS
Check-In
Check-Out
Realtime
```

## Sprint 6

Admin monitoring.

```text
Dashboard
Compliance
Analytics
Activity Feed
```

## Sprint 7

Reports.

```text
Meeting Reports
PDF Export
```

## Sprint 8

Advanced identity verification.

```text
Face Enrollment
Face Match
Liveness
Assisted Verification
```

---

# 30. Critical Engineering Rules

1. Never hard-delete historical records.

2. Never overwrite historical group assignments.

3. Expected meetings and actual meetings are separate concepts.

4. Attendance verification must be server-authoritative.

5. QR tokens must expire.

6. GPS validation happens server-side.

7. Audit events are append-only.

8. RLS is mandatory.

9. Biometric verification must be abstracted behind a provider interface.

10. Build the normal meeting workflow before implementing advanced biometrics.

---

# Definition of Done

The initial production-ready version should allow an administrator to:

```text
Create Groups
      ↓
Register Members
      ↓
Assign Leaders
      ↓
Create Recurring Meeting Schedules
      ↓
Automatically Generate Expected Meetings
      ↓
Leader Starts Meeting
      ↓
Members Check In
      ↓
Attendance Updates Live
      ↓
Leader Records Summary
      ↓
Members Check Out
      ↓
Meeting Completes
      ↓
Admin Sees Compliance
      ↓
Historical Records Remain Auditable
```

The advanced face and liveness verification system should be implemented as an additional verification layer without requiring a redesign of the core attendance architecture.
