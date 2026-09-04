# High-Integrity Group Meeting & Attendance Management Platform

## 1. Product Overview

This system is a dedicated internal platform for managing and monitoring recurring meetings of women's groups within a single establishment.

The primary purpose of the platform is not simply to record attendance.

The platform exists to answer the following questions:

* Did a required group meeting actually take place?
* Did it happen according to the group's required schedule?
* Who attended?
* Can attendance be verified with reasonable confidence?
* Did attendees remain until the meeting was completed?
* What was discussed and decided?
* Which groups are consistently meeting as required?
* Which groups or members require administrative attention?

The platform consists of:

1. Admin Web Dashboard
2. Team Leader Mobile Experience
3. Member Mobile Experience
4. Attendance Verification Engine
5. Meeting Scheduling & Compliance Engine
6. Meeting Repository & Reporting System
7. Audit and Event Logging System

The system is designed for one establishment and is not a multi-tenant SaaS platform.

---

# 2. Core Product Principle

The platform is an accountability and observability system.

It should not aggressively punish users.

Instead:

* Leaders receive helpful reminders.
* Administrators have complete visibility.
* Important actions become recorded events.
* Missing activity is visible as data.
* Historical records are preserved.

The platform must distinguish between:

> "The system has no record that a meeting occurred."

and:

> "The meeting definitely did not occur."

The system should only make claims supported by recorded evidence.

---

# 3. Organizational Structure

The structure is intentionally simple.

```text
ESTABLISHMENT

├── Group A
│   ├── Leader
│   └── Members
│
├── Group B
│   ├── Leader
│   └── Members
│
└── Group C
    ├── Leader
    └── Members
```

There are no additional hierarchy layers.

Groups are created and managed entirely by administrators.

---

# 4. User Roles

## 4.1 Super Admin

Full platform authority.

Can:

* Manage administrators
* Create and manage groups
* Create and manage members
* Assign and replace leaders
* Suspend members or leaders
* Remove members or groups operationally
* Create meeting schedules
* View all meetings
* View analytics
* View audit logs
* Manage platform settings

---

## 4.2 Admin / HR Administrator

Operational management authority.

Can:

* Create members
* Edit members
* Move members between groups
* Temporarily move members
* Suspend members
* Reactivate members
* Remove members operationally
* Create groups
* Edit groups
* Assign leaders
* Replace leaders
* Suspend leaders
* Manage meeting schedules
* View meetings
* View reports
* Monitor compliance

Sensitive actions must be recorded in the audit log.

---

## 4.3 Group Leader

Responsible for operating meetings.

Can:

* View their assigned group
* View group members
* View upcoming scheduled meetings
* Activate scheduled meetings
* Create extra or unexpected meetings
* Set or confirm meeting location
* Start meetings
* Display dynamic QR codes
* Monitor attendance
* Perform assisted identity verification
* Record summaries
* Record decisions
* Record action items
* Initiate meeting checkout
* Complete meetings

Leaders cannot manage organizational structure or permanently modify membership.

---

## 4.4 Member

Can:

* View upcoming meetings
* View meeting information
* Check in using QR
* Complete location verification
* Check out using QR
* View personal attendance history
* View meetings they attended
* View meeting summaries where authorized

---

# 5. Group Management

Administrators are the source of truth for groups.

Administrators can:

* Create groups
* Rename groups
* Assign leaders
* Replace leaders
* Activate groups
* Temporarily deactivate groups
* Archive groups

Groups should not be permanently deleted if historical records exist.

Historical meetings and attendance must remain available.

Group statuses:

```text
ACTIVE
INACTIVE
SUSPENDED
ARCHIVED
```

---

# 6. Member Management

Administrators manage the full member lifecycle.

Actions:

* Register member
* Edit member
* Assign member to group
* Move member to another group
* Temporarily move member
* Suspend member
* Reactivate member
* Remove member operationally

Member statuses:

```text
ACTIVE
SUSPENDED
REMOVED
```

Removal must preserve historical data.

The member should no longer appear as an active participant but previous attendance and meetings must remain historically accurate.

---

# 7. Group Assignment Rules

A member can belong to only one active group at a time.

```text
Maximum Active Group Assignments = 1
```

Historical assignments must be preserved.

Example:

```text
Almaz

Group A
January 10 → September 2

Group B
September 2 → Present
```

Attendance history must always reflect the group the member belonged to at the time of the meeting.

Assignments support:

```text
PERMANENT
TEMPORARY
```

Temporary assignments include:

```text
Start Date
End Date
Original Group
Temporary Group
```

When the temporary assignment ends, the system automatically restores the member to the original group.

---

# 8. Meeting Scheduling

Administrators can create:

## One-Time Schedules

Example:

```text
Group A

September 15
5:00 PM
```

## Recurring Schedules

Supported recurrence should include:

```text
Daily
Weekly
Every N Weeks
Monthly
Specific Dates
```

Example:

```text
Every Tuesday
5:00 PM

Start Date:
September 1

End Date:
December 31
```

Schedules generate expected meeting occurrences.

This is essential because the system must know when a meeting was expected to happen even if the leader does nothing.

---

# 9. Expected Meeting Occurrences

The scheduling engine generates meeting occurrences.

Example:

```text
Group A

September:

Sep 2
Expected Meeting

Sep 9
Expected Meeting

Sep 16
Expected Meeting

Sep 23
Expected Meeting
```

Each occurrence has a lifecycle.

```text
UPCOMING
DUE
ACTIVE
COMPLETED
OVERDUE
UNRECORDED
MISSED
CANCELLED
FLAGGED
```

The system should avoid immediately labeling a meeting as missed.

Real-world situations may include:

* Meeting started late
* Network problems
* Leader forgot to activate the application
* Meeting postponed
* Technical failure

Therefore the system should progress through states before reaching a final compliance classification.

---

# 10. Extra Meetings

Leaders can create meetings outside the official schedule.

These are classified as:

```text
EXTRA
UNSCHEDULED
```

Example:

```text
Scheduled Meetings:
4

Completed:
4

Extra Meetings:
2
```

Extra meetings must not alter the required meeting count.

---

# 11. Meeting Lifecycle

```text
UPCOMING

↓

DUE

↓

ACTIVE

↓

CHECKOUT_PENDING

↓

COMPLETED

↓

ARCHIVED
```

Additional states:

```text
OVERDUE
UNRECORDED
MISSED
CANCELLED
FLAGGED
```

Completed meetings should become locked.

Any later corrections must generate an audit event.

---

# 12. Attendance Verification

The platform supports two primary attendance paths.

## Smartphone Members

Verification requires:

```text
Authenticated Account
+
Dynamic QR Code
+
GPS Proximity Verification
+
Timestamp
```

The member scans a dynamic QR code displayed by the leader.

The backend validates:

* Meeting is active
* QR token is valid
* QR token is not expired
* Member belongs to the correct group
* Member is eligible
* Member is physically within the configured radius
* GPS accuracy is acceptable

---

## Members Without Smartphones

The leader performs assisted verification.

```text
Select Member
+
Live Camera
+
Face Verification
+
Liveness Detection
+
Timestamp
+
Leader Device GPS
```

The system verifies:

1. A live human is present.
2. The face matches the enrolled identity.
3. The member is physically present during verification.

This prevents a person from simply signing attendance for another absent member.

---

# 13. Identity Enrollment

During registration, members can be enrolled with:

* Full name
* Unique member ID
* Group
* Profile information
* Face enrollment reference
* Optional signature

Face data must be handled as highly sensitive information.

The implementation should store the minimum required identity reference and avoid unnecessary retention of raw images.

The exact biometric implementation must support appropriate privacy, access control, retention, and security requirements.

---

# 14. Check-In

When a meeting starts:

### Smartphone

```text
Dynamic QR
+
GPS
+
Timestamp
```

### Assisted Verification

```text
Face Match
+
Liveness
+
Timestamp
+
Leader GPS
```

Status becomes:

```text
CHECKED_IN
```

---

# 15. Check-Out

The same integrity concept applies at the end of the meeting.

### Smartphone

```text
Dynamic QR
+
GPS
+
Timestamp
```

### Assisted Verification

```text
Face Match
+
Liveness
+
Timestamp
```

Final attendance becomes:

```text
COMPLETED
```

Possible attendance statuses:

```text
INVITED
ABSENT
CHECKED_IN
COMPLETED
INCOMPLETE
FLAGGED
```

---

# 16. Notifications

Notifications should be helpful, not aggressive.

Example:

Before meeting:

> Your group meeting is scheduled for today at 5:00 PM.

When meeting is due:

> Your scheduled meeting is due now.

After expected start time:

> Your scheduled meeting has not been recorded yet.

Notifications are also recorded as system events.

Administrators should have complete visibility through the dashboard.

Administrators should not receive a push notification for every normal event.

Admin alerts should focus on:

* Meetings overdue
* Repeated inactivity
* Suspicious verification attempts
* Very low attendance
* Missing summaries
* Incomplete meetings

---

# 17. Meeting Documentation

Each meeting contains:

```text
Title
Date
Scheduled Time
Actual Start
Actual End
Location
Agenda
Summary
Decisions
Action Items
Attendance
Verification Evidence
Leader
```

The leader must complete the meeting summary before final completion.

---

# 18. Compliance Dashboard

The dashboard should answer:

> Are groups actually holding their required meetings?

Example:

| Group   | Required | Completed | Unrecorded | Compliance |
| ------- | -------: | --------: | ---------: | ---------: |
| Group A |        4 |         4 |          0 |       100% |
| Group B |        4 |         3 |          1 |        75% |
| Group C |        4 |         1 |          3 |        25% |

Additional metrics:

* Attendance percentage
* Missed meetings
* Unrecorded meetings
* Extra meetings
* Incomplete attendance
* Verification failures
* Leader compliance
* Member attendance history

---

# 19. Event and Audit Philosophy

Everything important becomes an event.

Examples:

```text
MEMBER_CREATED
MEMBER_MOVED
MEMBER_SUSPENDED
MEMBER_REACTIVATED

GROUP_CREATED
GROUP_ARCHIVED

LEADER_ASSIGNED
LEADER_REPLACED

MEETING_EXPECTED
MEETING_STARTED
MEETING_COMPLETED
MEETING_UNRECORDED

ATTENDANCE_CHECKED_IN
ATTENDANCE_CHECKED_OUT
ATTENDANCE_FLAGGED

IDENTITY_VERIFICATION_FAILED

SCHEDULE_CREATED
SCHEDULE_CHANGED

SUMMARY_UPDATED
```

Audit events include:

```text
Actor
Action
Entity
Entity ID
Timestamp
Previous Value
New Value
Reason
```

Sensitive actions require a reason.

---

# 20. Success Criteria

The platform is successful if administrators can reliably answer:

1. Which groups were expected to meet?
2. Which groups actually recorded meetings?
3. Which meetings remain unrecorded?
4. Who attended each meeting?
5. How was attendance verified?
6. Which members repeatedly miss meetings?
7. Which groups have poor meeting compliance?
8. What decisions were made?
9. Who changed important information?
10. When did the change happen?
