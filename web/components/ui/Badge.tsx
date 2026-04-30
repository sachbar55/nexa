import React from 'react';

type BadgeVariant = 'high' | 'medium' | 'low' | 'info' | 'success' | 'warning' | 'danger' | 'default';

interface BadgeProps {
  variant?: BadgeVariant;
  children: React.ReactNode;
  className?: string;
}

const variantClasses: Record<BadgeVariant, string> = {
  high:    'bg-red-100 text-red-700 border border-red-200',
  medium:  'bg-orange-100 text-orange-700 border border-orange-200',
  low:     'bg-yellow-100 text-yellow-700 border border-yellow-200',
  info:    'bg-blue-100 text-blue-700 border border-blue-200',
  success: 'bg-green-100 text-green-700 border border-green-200',
  warning: 'bg-amber-100 text-amber-700 border border-amber-200',
  danger:  'bg-red-100 text-red-700 border border-red-200',
  default: 'bg-gray-100 text-gray-700 border border-gray-200',
};

export function Badge({ variant = 'default', children, className = '' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${variantClasses[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
