"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import {
  GroupComplianceSummary,
  MemberAttendanceSummary,
} from "@/types/database";

interface AnalyticsChartsProps {
  groupCompliance: GroupComplianceSummary[];
  memberAttendance: MemberAttendanceSummary[];
  compact?: boolean;
}

export function AnalyticsCharts({
  groupCompliance,
  memberAttendance,
  compact = false,
}: AnalyticsChartsProps) {
  const chartData = groupCompliance.map((g) => ({
    name: g.group_name
      .replace(" Group", "")
      .replace(" Initiative", "")
      .replace(" Circle", ""),
    Compliance: g.compliance_percentage || 0,
    Expected: g.total_expected_meetings || 0,
    Completed: g.completed_meetings || 0,
    Unrecorded: g.unrecorded_meetings || 0,
  }));

  const attendanceDistribution = [
    {
      range: "90% - 100%",
      count: memberAttendance.filter(
        (m) => (m.attendance_percentage || 0) >= 90,
      ).length,
      fill: "#22C55E", // gs-green
    },
    {
      range: "75% - 89%",
      count: memberAttendance.filter(
        (m) =>
          (m.attendance_percentage || 0) >= 75 &&
          (m.attendance_percentage || 0) < 90,
      ).length,
      fill: "#3B82F6", // gs-blue
    },
    {
      range: "50% - 74%",
      count: memberAttendance.filter(
        (m) =>
          (m.attendance_percentage || 0) >= 50 &&
          (m.attendance_percentage || 0) < 75,
      ).length,
      fill: "#F5B942", // gs-yellow
    },
    {
      range: "< 50%",
      count: memberAttendance.filter((m) => (m.attendance_percentage || 0) < 50)
        .length,
      fill: "#EF4444", // gs-red
    },
  ];

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-gs-elevated border border-gs-border rounded-lg p-2 shadow-xl">
          <p className="text-xs font-medium text-gs-text-primary mb-1">
            {label}
          </p>
          <p className="text-[11px] text-gs-text-secondary">
            {payload[0].name}:{" "}
            <span className="font-mono text-gs-text-primary">
              {payload[0].value}%
            </span>
          </p>
        </div>
      );
    }
    return null;
  };

  const DistributionTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-gs-elevated border border-gs-border rounded-lg p-2 shadow-xl">
          <p className="text-xs font-medium text-gs-text-primary mb-1">
            Attendance: {label}
          </p>
          <p className="text-[11px] text-gs-text-secondary">
            Members:{" "}
            <span className="font-mono text-gs-text-primary">
              {payload[0].value}
            </span>
          </p>
        </div>
      );
    }
    return null;
  };

  if (compact) {
    return (
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={chartData}
          margin={{ top: 0, right: 0, left: -20, bottom: 0 }}
        >
          <XAxis
            dataKey="name"
            stroke="#5A6374"
            fontSize={10}
            interval={0}
            tickFormatter={(val) =>
              val.slice(0, 10) + (val.length > 10 ? "..." : "")
            }
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            stroke="#5A6374"
            fontSize={10}
            domain={[0, 100]}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            cursor={{ fill: "rgba(255,255,255,0.03)" }}
            content={<CustomTooltip />}
          />
          <Bar dataKey="Compliance" radius={[2, 2, 0, 0]}>
            {chartData.map((entry, index) => (
              <Cell
                key={`cell-${index}`}
                fill={
                  entry.Compliance >= 75
                    ? "#3B82F6"
                    : entry.Compliance >= 50
                      ? "#F5B942"
                      : "#EF4444"
                }
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Group Compliance % Chart */}
      <div className="bg-gs-surface rounded-xl border border-gs-border p-5">
        <div className="mb-4">
          <h3 className="text-xs font-mono font-medium text-gs-text-tertiary uppercase tracking-widest">
            Meeting Compliance
          </h3>
          <p className="text-xs text-gs-text-secondary mt-1">
            Historical completion rate across established groups
          </p>
        </div>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              margin={{ top: 10, right: 10, left: -20, bottom: 20 }}
            >
              <XAxis
                dataKey="name"
                stroke="#5A6374"
                fontSize={10}
                interval={0}
                angle={-20}
                textAnchor="end"
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                stroke="#5A6374"
                fontSize={10}
                domain={[0, 100]}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                cursor={{ fill: "rgba(255,255,255,0.03)" }}
                content={<CustomTooltip />}
              />
              <Bar dataKey="Compliance" radius={[4, 4, 0, 0]}>
                {chartData.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={
                      entry.Compliance >= 75
                        ? "#3B82F6"
                        : entry.Compliance >= 50
                          ? "#F5B942"
                          : "#EF4444"
                    }
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Member Attendance Distribution Chart */}
      <div className="bg-gs-surface rounded-xl border border-gs-border p-5">
        <div className="mb-4">
          <h3 className="text-xs font-mono font-medium text-gs-text-tertiary uppercase tracking-widest">
            Attendance Distribution
          </h3>
          <p className="text-xs text-gs-text-secondary mt-1">
            Number of enrolled persons grouped by attendance bracket
          </p>
        </div>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={attendanceDistribution}
              margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
            >
              <XAxis
                dataKey="range"
                stroke="#5A6374"
                fontSize={10}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                stroke="#5A6374"
                fontSize={10}
                allowDecimals={false}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                cursor={{ fill: "rgba(255,255,255,0.03)" }}
                content={<DistributionTooltip />}
              />
              <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                {attendanceDistribution.map((entry, index) => (
                  <Cell key={`cell-att-${index}`} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
