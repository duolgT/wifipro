

import type { LucideIcon } from "lucide-react";
import { TrendingDown, TrendingUp } from "lucide-react";

interface StatCardProps {
  title: string;
  value: string;
  icon: LucideIcon;
  change?: number;
  description?: string;
}

export default function StatCard({
  title,
  value,
  icon: Icon,
  change,
  description,
}: StatCardProps) {
  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm transition-shadow hover:shadow-md">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-gray-500">
          {title}
        </p>

        <div className="rounded-xl bg-blue-50 p-3">
          <Icon size={22} className="text-blue-600" />
        </div>
      </div>

      <h3 className="mt-4 text-3xl font-bold text-gray-900">
        {value}
      </h3>

      <div className="mt-3 flex items-center gap-2">
        {change !== undefined && (
          <span
            className={`flex items-center gap-1 text-sm font-semibold ${
              change >= 0 ? "text-green-600" : "text-red-600"
            }`}
          >
            {change >= 0 ? (
              <TrendingUp size={16} />
            ) : (
              <TrendingDown size={16} />
            )}

            {change > 0 ? "+" : ""}
            {change}%
          </span>
        )}

        {description && (
          <span className="text-xs text-gray-400">
            {description}
          </span>
        )}
      </div>
    </div>
  );
}
