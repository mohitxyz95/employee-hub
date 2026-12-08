export default function Placeholder({ title }: { title: string }) {
  return (
    <div className="app-card p-6 sm:p-8">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo-600">Coming soon</p>
      <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">{title}</h2>
      <p className="mt-2 text-sm text-slate-500">This workspace is being prepared for you.</p>
    </div>
  );
}