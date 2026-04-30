import React from 'react';

type KPIColor = 'blue' | 'green' | 'yellow' | 'red' | 'purple' | 'indigo';

interface KPICardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  change?: number;
  icon?: React.ReactNode;
  color?: KPIColor;
  loading?: boolean;
}

const colorMap: Record<KPIColor, { bg: string; icon: string; text: string; badge: string }> = {
  blue: {
    bg: 'bg-blue-50',
    icon: 'text-blue-600',
    text: 'text-blue-600',
    badge: 'bg-blue-100 text-blue-700',
  },
  green: {
    bg: 'bg-green-50',
    icon: 'text-green-600',
    text: 'text-green-600',
    badge: 'bg-green-100 text-green-700',
  },
  yellow: {
    bg: 'bg-yellow-50',
    icon: 'text-yellow-600',
    text: 'text-yellow-600',
    badge: 'bg-yellow-100 text-yellow-700',
  },
  red: {
    bg: 'bg-red-50',
    icon: 'text-red-600',
    text: 'text-red-600',
    badge: 'bg-red-100 text-red-700',
  },
  purple: {
    bg: 'bg-purple-50',
    icon: 'text-purple-600',
    text: 'text-purple-600',
    badge: 'bg-purple-100 text-purple-700',
  },
  indigo: {
    bg: 'bg-indigo-50',
    icon: 'text-indigo-600',
    text: 'text-indigo-600',
    badge: 'bg-indigo-100 text-indigo-700',
  },
};

export function KPICard({
  title,
  value,
  subtitle,
  change,
  icon,
  color = 'blue',
  loading = false,
}: KPICardProps) {
  const colors = colorMap[color];

  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 animate-pulse">
        <div className="flex items-center justify-between mb-4">
          <div className="w-24 h-4 bg-gray-200 rounded" />
          <div className="w-10 h-10 bg-gray-200 rounded-lg" />
        </div>
        <div className="w-32 h-8 bg-gray-200 rounded mb-2" />
        <div className="w-20 h-3 bg-gray-200 rounded" />
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-4">
        <p className="text-sm font-medium text-gray-600">{title}</p>
        {icon && (
          <div className={`w-10 h-10 rounded-lg ${colors.bg} flex items-center justify-center flex-shrink-0`}>
            <span className={colors.icon}>{icon}</span>
          </div>
        )}
      </div>

      <div className="flex items-end gap-3">
        <p className="text-2xl font-bold text-gray-900 leading-none">{value}</p>
        {change !== undefined && (
          <span
            className={`inline-flex items-center text-xs font-medium px-1.5 py-0.5 rounded mb-0.5 ${
              change >= 0
                ? 'bg-green-100 text-green-700'
                : 'bg-red-100 text-red-700'
            }`}
          >
            {change >= 0 ? '↑' : '↓'} {Math.abs(change)}%
          </span>
        )}
      </div>

      {subtitle && (
        <p className="text-xs text-gray-500 mt-1">{subtitle}</p>
      )}
    </div>
  );
}
