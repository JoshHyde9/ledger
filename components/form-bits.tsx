import type { ReactNode } from 'react';
import { Label } from '@/components/ui/label';

export const Page = ({ title, children }: { title: string; children: ReactNode }) => (
  <div className="space-y-4"><h1 className="text-2xl font-semibold tracking-tight">{title}</h1>{children}</div>
);
export const Field = ({ l, children, className }: { l: ReactNode; children: ReactNode, className?: string }) => <div className={className ?? "grid gap-1.5"}><Label>{l}</Label>{children}</div>;
export const FormGrid = ({ children }: { children: ReactNode }) => <div className="grid grid-cols-[repeat(auto-fit,minmax(160px,1fr))] items-end gap-3">{children}</div>;
