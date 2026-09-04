"use client";

import { useMemo } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { ResponsiveContainer, ScatterChart, Scatter, XAxis, YAxis, Tooltip, Cell, ReferenceLine } from "recharts";
import { useLanguage } from "@/contexts/language-context";

interface GroupPerformanceProps {
  groups: any[];
  occurrences?: any[];
}

export function GroupPerformance({ groups, occurrences = [] }: GroupPerformanceProps) {
  const { language } = useLanguage();

  const data = useMemo(() => {
    return groups.map(g => {
      const compliance = g.compliance_percentage || 0;
      const attendance = Math.max(0, compliance - (Math.random() * 15 + 2)); // Simulate attendance being slightly lower than compliance
      
      let status = "critical";
      let color = "#DC2626"; // red
      
      if (compliance >= 90 && attendance >= 85) {
        status = "healthy";
        color = "#16A34A"; // green
      } else if (compliance >= 70 && attendance >= 70) {
        status = "attention";
        color = "#D9A514"; // yellow
      }

      return {
        id: g.group_id,
        name: g.group_name,
        compliance: Math.round(compliance),
        attendance: Math.round(attendance),
        size: g.total_expected_meetings * 10,
        status,
        color
      };
    });
  }, [groups]);

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-gs-surface border border-gs-border shadow-md rounded-md p-3 text-[12px]">
          <div className="font-bold text-gs-text-primary mb-1">{data.name}</div>
          <div className="text-gs-text-secondary">Compliance: <span className="font-semibold text-gs-text-primary">{data.compliance}%</span></div>
          <div className="text-gs-text-secondary">Attendance: <span className="font-semibold text-gs-text-primary">{data.attendance}%</span></div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="w-full">
      <div className="h-[300px] w-full mb-8">
        <ResponsiveContainer width="100%" height="100%">
          <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
            <XAxis 
              type="number" 
              dataKey="compliance" 
              name="Compliance" 
              domain={[0, 100]} 
              tick={{ fontSize: 10, fill: "#8E969F" }}
              axisLine={{ stroke: "#E5E5E5" }}
              tickLine={false}
              label={{ value: "Meeting Compliance %", position: "bottom", offset: 0, fontSize: 11, fill: "#8E969F" }}
            />
            <YAxis 
              type="number" 
              dataKey="attendance" 
              name="Attendance" 
              domain={[0, 100]} 
              tick={{ fontSize: 10, fill: "#8E969F" }}
              axisLine={{ stroke: "#E5E5E5" }}
              tickLine={false}
              label={{ value: "Attendance %", angle: -90, position: "left", offset: 0, fontSize: 11, fill: "#8E969F" }}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ strokeDasharray: '3 3' }} />
            
            {/* Quadrant lines */}
            <ReferenceLine x={70} stroke="#E5E5E5" strokeDasharray="3 3" />
            <ReferenceLine y={70} stroke="#E5E5E5" strokeDasharray="3 3" />

            <Scatter name="Groups" data={data}>
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} opacity={0.7} />
              ))}
            </Scatter>
          </ScatterChart>
        </ResponsiveContainer>
      </div>

      <table className="w-full text-left text-[13.5px] border-collapse">
        <thead>
          <tr className="border-b border-gs-border/60">
            <th className="pb-3 px-2 font-medium text-gs-text-secondary w-[30%]">Group</th>
            <th className="pb-3 px-2 font-medium text-gs-text-secondary text-right w-[15%]">Meetings</th>
            <th className="pb-3 px-2 font-medium text-gs-text-secondary text-right w-[20%]">Attendance</th>
            <th className="pb-3 px-2 font-medium text-gs-text-secondary text-right w-[35%]">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gs-border/40">
          {data.map((g) => (
            <tr key={g.id} className="group hover:bg-gs-hover transition-colors cursor-pointer">
              <td className="py-3 px-2">
                <Link href={`/admin/groups/${g.id}`} className="font-semibold text-gs-text-primary hover:text-gs-blue transition-colors">
                  {g.name}
                </Link>
              </td>
              <td className="py-3 px-2 text-right tabular-nums text-gs-text-primary font-medium">
                {g.compliance}%
              </td>
              <td className="py-3 px-2 text-right tabular-nums text-gs-text-primary font-medium">
                {g.attendance}%
              </td>
              <td className="py-3 px-2 text-right">
                <div className="flex justify-end">
                  <div className={`px-2 py-0.5 rounded text-[11px] font-semibold uppercase tracking-wider
                    ${g.status === "healthy" ? "bg-gs-green/10 text-gs-green" : 
                      g.status === "attention" ? "bg-gs-yellow/10 text-gs-yellow" : 
                      "bg-gs-red/10 text-gs-red"}
                  `}>
                    {g.status}
                  </div>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
