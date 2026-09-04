# System Domain Architecture

## 1. Core Design Principle

The platform must separate:

1. Organizational membership
2. Meeting schedules
3. Expected meetings
4. Actual meetings
5. Attendance events
6. Verification evidence
7. Historical audit records

Do not collapse these concepts into a single meeting table.

---

# 2. Core Entities

## Profile

Represents a system identity.

```text
profiles
```

Fields:

```text
id
full_name
unique_member_id
phone_number
status
created_at
updated_at
```

---

# 3. Groups

```text
groups
```

Fields:

```text
id
name
status
created_at
updated_at
```

Statuses:

```text
ACTIVE
INACTIVE
SUSPENDED
ARCHIVED
```

---

# 4. Member Group Assignments

Do not store only:

```text
member.group_id
```

Use historical assignments.

```text
member_group_assignments
```

Fields:

```text
id
member_id
group_id

assignment_type

start_date
end_date

previous_group_id

created_by
created_at
```

Assignment types:

```text
PERMANENT
TEMPORARY
```

Constraint:

A member may only have one active assignment at a time.

---

# 5. Leadership Assignments

```text
group_leadership_assignments
```

Fields:

```text
id
group_id
member_id

start_date
end_date

assigned_by
created_at
```

Historical leadership must remain preserved.

---

# 6. Meeting Schedules

```text
meeting_schedules
```

Fields:

```text
id
group_id

name

schedule_type

start_date
end_date

timezone

created_by
created_at
updated_at
```

Schedule types:

```text
ONE_TIME
RECURRING
```

Recurrence configuration should support:

```text
frequency
interval
days_of_week
day_of_month
specific_dates
```

---

# 7. Expected Meeting Occurrences

This is one of the most important tables.

```text
meeting_occurrences
```

Fields:

```text
id
schedule_id
group_id

expected_start_at
expected_end_at

status

created_at
updated_at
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

A scheduled occurrence exists even when the leader never starts a meeting.

---

# 8. Actual Meetings

```text
meetings
```

Fields:

```text
id
occurrence_id nullable

group_id
leader_id

meeting_type

title
agenda

latitude
longitude
location_radius

scheduled_start_at
actual_start_at
actual_end_at

status

created_at
updated_at
```

Meeting types:

```text
SCHEDULED
EXTRA
```

Extra meetings may not have an occurrence.

---

# 9. Attendance Records

```text
attendance_records
```

Fields:

```text
id

meeting_id
member_id

check_in_at
check_out_at

check_in_method
check_out_method

status

created_at
updated_at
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

# 10. Verification Events

Verification evidence must be separate from attendance.

```text
verification_events
```

Fields:

```text
id

attendance_id
member_id
meeting_id

verification_type

success

timestamp

latitude
longitude
gps_accuracy

device_id

risk_flags

metadata
```

Types:

```text
QR_SCAN
GPS_VALIDATION
FACE_MATCH
LIVENESS_CHECK
```

This structure allows multiple verification attempts.

Example:

```text
Face Verification Failed
Face Verification Failed
Face Verification Successful
```

All events remain historically visible.

---

# 11. Face Enrollment

```text
identity_enrollments
```

Fields:

```text
id
member_id

enrollment_type

reference_data

enrolled_at
enrolled_by

status
```

Types:

```text
FACE
SIGNATURE
```

The implementation should minimize sensitive biometric storage.

---

# 12. Meeting Content

```text
meeting_summaries
```

Fields:

```text
id
meeting_id

summary

created_by
created_at
updated_at
```

---

# 13. Decisions

```text
meeting_decisions
```

Fields:

```text
id
meeting_id

decision

created_by
created_at
```

---

# 14. Action Items

```text
meeting_action_items
```

Fields:

```text
id
meeting_id

description

assigned_to nullable

status

due_date

created_at
updated_at
```

Statuses:

```text
OPEN
IN_PROGRESS
COMPLETED
CANCELLED
```

---

# 15. Notifications

```text
notifications
```

Fields:

```text
id

recipient_id

type

title
body

status

related_entity_type
related_entity_id

created_at
sent_at
read_at
```

Statuses:

```text
PENDING
SENT
DELIVERED
READ
FAILED
```

---

# 16. Audit Events

```text
audit_events
```

Fields:

```text
id

actor_id

event_type

entity_type
entity_id

previous_data
new_data

reason

ip_address nullable

created_at
```

Audit events are append-only.

Audit records must never be editable through normal application workflows.

---

# 17. Core Relationships

```text
GROUP
 │
 ├── Member Assignments
 │
 ├── Leadership Assignments
 │
 └── Meeting Schedules
        │
        ▼
   Meeting Occurrences
        │
        ▼
      Meetings
        │
        ├── Attendance Records
        │       │
        │       ▼
        │  Verification Events
        │
        ├── Summary
        ├── Decisions
        └── Action Items
```

---

# 18. Critical Historical Rules

Never rewrite historical reality.

If:

```text
Member moves Group A → Group B
```

Previous attendance remains associated with Group A.

If:

```text
Leader is replaced
```

Old meetings still show the previous leader.

If:

```text
Group is archived
```

Historical meetings remain available.

If:

```text
Member is removed
```

Historical attendance remains available.

Historical data must not change simply because the current organizational structure changes.
