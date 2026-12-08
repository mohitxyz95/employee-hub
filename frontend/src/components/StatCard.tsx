import { Link } from 'react-router-dom';

interface StatCardProps {
  label: string;
  value: number | undefined;
  color?: string; // Tailwind text color class
  to?: string;
}

export default function StatCard({ label, value, color = 'text-slate-800', to }: StatCardProps) {
  const content = (
    <div className="rounded-xl bg-white p-4 shadow transition hover:shadow-md">
      <p className="text-xs text-slate-500">{label}</p>
      <p className={`text-2xl font-bold ${color}`}>{value ?? '-'}</p>
    </div>
  );

  return to ? <Link to={to}>{content}</Link> : content;
}