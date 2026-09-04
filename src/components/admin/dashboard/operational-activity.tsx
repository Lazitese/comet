import { formatDistanceToNow } from "date-fns";
import { PlayCircle, CheckCircle, WarningCircle, UserPlus, XCircle, Prohibit } from "@phosphor-icons/react/dist/ssr";

interface OperationalActivityProps {
  activity: any[];
}

export function OperationalActivity({ activity }: OperationalActivityProps) {
  if (!activity || activity.length === 0) {
    return (
      <div className="py-8 text-gs-text-secondary text-[14px]">
        No recent operational activity.
      </div>
    );
  }

  const getEventIcon = (type: string) => {
    switch (type) {
      case "MEETING_STARTED": return <PlayCircle size={18} weight="fill" className="text-gs-blue" />;
      case "MEETING_COMPLETED": return <CheckCircle size={18} weight="fill" className="text-gs-green" />;
      case "MEMBER_VERIFIED": return <UserPlus size={18} weight="fill" className="text-gs-blue" />;
      case "MEETING_MISSED": return <XCircle size={18} weight="fill" className="text-gs-red" />;
      case "MEETING_CANCELLED": return <Prohibit size={18} weight="fill" className="text-gs-yellow" />;
      default: return <WarningCircle size={18} weight="fill" className="text-gs-text-tertiary" />;
    }
  };

  const getEventText = (event: any) => {
    switch (event.event_type) {
      case "MEETING_STARTED": return `Meeting started for ${event.target_id}`;
      case "MEETING_COMPLETED": return `Meeting completed with ${event.metadata?.presentCount || 0} members`;
      case "MEMBER_VERIFIED": return `Member verification via ${event.metadata?.method || 'GPS'}`;
      case "MEETING_MISSED": return `Meeting missed by group`;
      case "MEETING_CANCELLED": return `Meeting cancelled`;
      default: return event.event_type;
    }
  };

  return (
    <div className="space-y-5">
      {activity.map((event) => (
        <div key={event.id} className="flex items-start gap-4">
          <div className="mt-0.5 shrink-0 bg-gs-surface p-1 rounded-full border border-gs-border shadow-sm">
            {getEventIcon(event.event_type)}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-[13.5px] text-gs-text-primary leading-tight font-medium">
              {getEventText(event)}
            </div>
            <div className="text-[12px] text-gs-text-tertiary mt-1">
              {formatDistanceToNow(new Date(event.created_at), { addSuffix: true })}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
