import {
  Activity,
  AlarmClock,
  CalendarCheck,
  FileText,
  Film,
  Image as ImageIcon,
  Landmark,
  Languages,
  Lightbulb,
  List,
  ListChecks,
  MessageSquareText,
  Moon,
  Newspaper,
  Target,
  type LucideIcon,
} from "lucide-react";
import { ClientSceneLucideIcon } from "@/components/ClientSceneLucideIcon.js";

export type AutomationScheduledTemplateIconName =
  | "target"
  | "activity"
  | "file"
  | "list"
  | "newspaper"
  | "languages"
  | "moon"
  | "film"
  | "landmark"
  | "lightbulb"
  | "alarm"
  | "calendar-check"
  | "message"
  | "list-checks"
  | "image";

const TEMPLATE_ICONS: Record<AutomationScheduledTemplateIconName, LucideIcon> = {
  target: Target,
  activity: Activity,
  file: FileText,
  list: List,
  newspaper: Newspaper,
  languages: Languages,
  moon: Moon,
  film: Film,
  landmark: Landmark,
  lightbulb: Lightbulb,
  alarm: AlarmClock,
  "calendar-check": CalendarCheck,
  message: MessageSquareText,
  "list-checks": ListChecks,
  image: ImageIcon,
};

export function AutomationScheduledTemplateIcon({
  className,
  iconName,
  name,
}: {
  className?: string;
  iconName?: string;
  name: AutomationScheduledTemplateIconName;
}) {
  const Icon = TEMPLATE_ICONS[name];
  return (
    <ClientSceneLucideIcon
      className={className}
      name={iconName}
      aria-hidden="true"
      size={16}
      strokeWidth={2}
      fallback={
        <Icon
          aria-hidden="true"
          className={className}
          data-automation-template-icon={name}
          size={16}
          strokeWidth={2}
        />
      }
    />
  );
}
