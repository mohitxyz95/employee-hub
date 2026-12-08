import { Link } from 'react-router-dom';

export default function Unauthorized() {
  return (
    <div className="app-card mx-auto max-w-xl p-8 text-center sm:p-10">
      <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-rose-50 text-xl font-bold text-rose-600">
        403
      </div>
      <h2 className="mt-4 text-2xl font-semibold tracking-tight text-slate-900">Access denied</h2>
      <p className="mt-2 text-slate-500">You don't have permission to view this page.</p>
      <Link to="/" className="app-button-primary mt-6">
        Back to dashboard
      </Link>
    </div>
  );
}