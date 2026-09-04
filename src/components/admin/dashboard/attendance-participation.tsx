"use client";

import { useMemo } from "react";
import Link from "next/link";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from "recharts";
import { useLanguage } from "@/contexts/language-context";

export function AttendanceParticipation() {
  const { language } = useLanguage();

  // Mock data for trend
  const data = useMemo(() => [
    { week: "W1", attendance: 82 },
    { week: "W2", attendance: 85 },
    { week: "W3", attendance: 83 },
    { week: "W4", attendance: 88 },
    { week: "W5", attendance: 86 },
    { week: "W6", attendance: 91 },
  ], []);

  const mostReliable = [
    { id: "1", name: "Almaz Kebede", rate: 100 },
    { id: "2", name: "Marta Tadesse", rate: 98 },
    { id: "3", name: "Rahel Assefa", rate: 96 },
  ];

  const needsAttention = [
    { id: "4", name: "Hana Bekele", rate: 42, reason: "5 absences" },
    { id: "5", name: "Selam Getachew", rate: 51, reason: "3 absences" },
    { id: "6", name: "Meron Alemu", rate: 60, reason: "2 verification fails" },
  ];

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-gs-surface border border-gs-border shadow-md rounded-md p-2 px-3 text-[12px]">
          <span className="font-semibold text-gs-blue">{payload[0].value}%</span> attendance
        </div>
      );
    }
    return null;
  };

  return (
    <div className="w-full">
      {/* Chart */}
      <div className="h-[200px] w-full mb-10">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="colorAtt" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#0A3C6E" stopOpacity={0.2}/>
                <stop offset="95%" stopColor="#0A3C6E" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <XAxis 
              dataKey="week" 
              tick={{ fontSize: 10, fill: "#8E969F" }} 
              axisLine={false} 
              tickLine={false} 
            />
            <YAxis 
              domain={[40, 100]} 
              tick={{ fontSize: 10, fill: "#8E969F" }} 
              axisLine={false} 
              tickLine={false} 
              tickFormatter={(val) => `${val}%`}
            />
            <Tooltip content={<CustomTooltip />} />
            <Area type="monotone" dataKey="attendance" stroke="#0A3C6E" strokeWidth={2} fillOpacity={1} fill="url(#colorAtt)" />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Member Lists */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div>
          <h3 className="text-[12px] font-semibold text-gs-text-secondary uppercase tracking-widest mb-4">
            Most reliable
          </h3>
          <div className="space-y-3">
            {mostReliable.map(m => (
              <div key={m.id} className="flex items-center justify-between group">
                <Link href={`/admin/members/${m.id}`} className="text-[13.5px] font-medium text-gs-text-primary group-hover:text-gs-blue transition-colors">
                  {m.name}
                </Link>
                <div className="text-[13.5px] font-semibold text-gs-green">{m.rate}%</div>
              </div>
            ))}
          </div>
        </div>

        <div>
          <h3 className="text-[12px] font-semibold text-gs-text-secondary uppercase tracking-widest mb-4">
            Needs attention
          </h3>
          <div className="space-y-3">
            {needsAttention.map(m => (
              <div key={m.id} className="flex items-center justify-between group">
                <Link href={`/admin/members/${m.id}`} className="text-[13.5px] font-medium text-gs-text-primary group-hover:text-gs-blue transition-colors flex flex-col">
                  <span>{m.name}</span>
                  <span className="text-[11px] text-gs-text-tertiary font-normal">{m.reason}</span>
                </Link>
                <div className="text-[13.5px] font-semibold text-gs-red">{m.rate}%</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
