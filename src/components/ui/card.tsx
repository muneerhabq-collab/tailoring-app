'use client';

import { cn } from '@/lib/utils';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  hoverable?: boolean;
}

export function Card({ children, className, onClick, hoverable }: CardProps) {
  return (
    <div
      onClick={onClick}
      className={cn(
        'bg-white border border-surface-200/60 rounded-2xl p-4 shadow-sm',
        hoverable && 'cursor-pointer hover:shadow-md hover:border-surface-300 transition-all press-effect',
        onClick && 'cursor-pointer',
        className
      )}
    >
      {children}
    </div>
  );
}
