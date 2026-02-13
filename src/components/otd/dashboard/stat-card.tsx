"use client";

import { BarChart3, MessageSquare, DollarSign } from "lucide-react";

type IconName = "bar-chart" | "message-square" | "dollar-sign";

interface StatCardProps {
  title: string;
  value: number;
  iconName: IconName;
  color: "neutral" | "amber" | "green";
  tooltip: string;
}

const iconMap = {
  "bar-chart": BarChart3,
  "message-square": MessageSquare,
  "dollar-sign": DollarSign,
};

const colorMap = {
  neutral: {
    bg: "bg-blue-50",
    icon: "text-blue-600",
    border: "border-blue-200",
  },
  amber: {
    bg: "bg-amber-50",
    icon: "text-amber-600",
    border: "border-amber-200",
  },
  green: {
    bg: "bg-green-50",
    icon: "text-green-600",
    border: "border-green-200",
  },
};

export default function StatCard({
  title,
  value,
  iconName,
  color,
  tooltip,
}: StatCardProps) {
  const colors = colorMap[color];
  const Icon = iconMap[iconName];

  return (
    <div
      className={`rounded-xl border ${colors.border} ${colors.bg} p-5 transition-shadow hover:shadow-md cursor-pointer`}
      title={tooltip}
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-muted-foreground">
            {title}
          </p>
          <p className="mt-1 text-3xl font-bold text-foreground">
            {value}
          </p>
        </div>
        <div className={`flex h-12 w-12 items-center justify-center rounded-lg ${colors.bg}`}>
          <Icon className={`h-6 w-6 ${colors.icon}`} />
        </div>
      </div>
    </div>
  );
}
