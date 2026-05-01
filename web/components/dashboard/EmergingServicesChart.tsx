'use client';

import type { EmergingService } from '@/lib/types';

interface EmergingServicesChartProps {
  services: EmergingService[];
  loading?: boolean;
}

const ACTION_COLORS: Record<string, string> = {
  'Recruter': 'bg-red-100 text-red-700',
  'Former': 'bg-blue-100 text-blue-700',
  'Promouvoir': 'bg-green-100 text-green-700',
  'Observer': 'bg-gray-100 text-gray-600',
  'Développer': 'bg-purple-100 text-purple-700',
};

function getActionColor(action: string): string {
  for (const [key, cls] of Object.entries(ACTION_COLORS)) {
    if (action.toLowerCase().includes(key.toLowerCase())) return cls;
  }
  return 'bg-gray-100 text-gray-600';
}

export function EmergingServicesChart({ services, loading = false }: EmergingServicesChartProps) {
  if (loading) {
    return (
      <div className="space-y-3 animate-pulse">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="flex items-center gap-3">
            <div className="w-32 h-4 bg-gray-200 rounded" />
            <div className="flex-1 h-6 bg-gray-200 rounded" />
            <div className="w-16 h-4 bg-gray-200 rounded" />
          </div>
        ))}
      </div>
    );
  }

  const maxCount = Math.max(...services.map((s) => s.mention_count), 1);

  return (
    <div className="space-y-6">
      {/* Bar chart */}
      <div className="space-y-3">
        {services.map((service, idx) => {
          const pct = Math.round((service.mention_count / maxCount) * 100);
          return (
            <div key={service.service} className="flex items-center gap-3">
              <span className="w-6 text-xs font-medium text-gray-400 flex-shrink-0">
                {idx + 1}
              </span>
              <span className="w-40 text-sm font-medium text-gray-700 truncate flex-shrink-0">
                {service.service}
              </span>
              <div className="flex-1 bg-gray-100 rounded-full h-7 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-blue-500 to-blue-400 rounded-full flex items-center pl-3 transition-all duration-500"
                  style={{ width: `${Math.max(pct, 8)}%` }}
                >
                  <span className="text-white text-xs font-semibold whitespace-nowrap">
                    {service.mention_count}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-lg border border-gray-200 mt-2">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 text-left">
              <th className="px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">#</th>
              <th className="px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Service émergent</th>
              <th className="px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Mentions</th>
              <th className="px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Tendance</th>
              <th className="px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Action recommandée</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {services.map((service, idx) => {
              const pct = Math.round((service.mention_count / maxCount) * 100);
              return (
                <tr key={service.service} className="hover:bg-gray-50 transition-colors">
                  <td className="px-5 py-3 text-gray-400 font-medium">{idx + 1}</td>
                  <td className="px-5 py-3 font-medium text-gray-800">{service.service}</td>
                  <td className="px-5 py-3">
                    <span className="font-semibold text-gray-900">{service.mention_count}</span>
                    <span className="text-gray-400 text-xs ml-1">mentions</span>
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-1">
                      <div className="w-16 bg-gray-200 rounded-full h-1.5">
                        <div
                          className="h-1.5 rounded-full bg-blue-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-xs text-gray-500">{pct}%</span>
                    </div>
                  </td>
                  <td className="px-5 py-3">
                    <span className={`text-xs font-medium px-2 py-1 rounded-full ${getActionColor(service.action)}`}>
                      {service.action}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
