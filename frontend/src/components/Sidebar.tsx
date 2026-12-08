import { NavLink } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import type { RoleName } from '../types';
import Avatar from './Avatar';

interface NavItem {
  to: string;
  label: string;
  roles: RoleName[];
  icon: 'dashboard' | 'employees' | 'departments' | 'attendance' | 'users';
}

const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Dashboard', roles: ['Admin', 'HR', 'Employee'], icon: 'dashboard' },
  { to: '/employees', label: 'Employees', roles: ['Admin', 'HR', 'Employee'], icon: 'employees' },
  {
    to: '/departments',
    label: 'Departments',
    roles: ['Admin', 'HR', 'Employee'],
    icon: 'departments',
  },
  {
    to: '/attendance',
    label: 'Attendance',
    roles: ['Admin', 'HR', 'Employee'],
    icon: 'attendance',
  },
  { to: '/users', label: 'Users & Roles', roles: ['Admin'], icon: 'users' },
];

const ICON_PATHS: Record<NavItem['icon'], string> = {
  dashboard: 'M3 3h7v7H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 14h7v7H3z',
  employees: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m7-10a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm8-7.5a4 4 0 0 1 0 7.75M22 21v-2a4 4 0 0 0-3-3.87',
  departments: 'M3 21h18M5 21V5l7-3 7 3v16M9 9h.01M15 9h.01M9 13h.01M15 13h.01M10 21v-4h4v4',
  attendance: 'M8 2v4m8-4v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14H3V6a2 2 0 0 1 2-2Zm3 11 2.5 2.5L16 13',
  users: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m7-10a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm13 10v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',
};

function NavIcon({ name }: { name: NavItem['icon'] }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className="h-5 w-5 shrink-0"
      aria-hidden="true"
    >
      <path
        d={ICON_PATHS[name]}
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function Sidebar() {
  const { hasRole, user } = useAuth();

  return (
    <aside className="w-full shrink-0 bg-slate-950 text-slate-200 md:sticky md:top-0 md:flex md:h-screen md:w-64 md:flex-col">
      <div className="flex items-center gap-3 px-4 py-4 sm:px-6 md:py-7">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white p-1.5 shadow-lg shadow-indigo-950/30">
          <img src="/Employee-hub-logo.png" alt="" className="h-full w-full object-contain" />
        </span>
        <div>
          <p className="font-semibold tracking-tight text-white">Employee Hub</p>
          <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">
            People operations
          </p>
        </div>
      </div>
      <p className="hidden px-6 pb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500 md:block">
        Workspace
      </p>
      <nav className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col md:gap-1.5 md:pb-0">
        {NAV_ITEMS.filter((item) => hasRole(...item.roles)).map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) =>
              `flex shrink-0 items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                isActive
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-950/20'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`
            }
          >
            <NavIcon name={item.icon} />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="mt-auto hidden border-t border-white/10 p-4 md:block">
        <div className="flex items-center gap-3 rounded-xl bg-white/5 p-3">
          <Avatar
            photo={user?.employee?.photo}
            firstName={user?.employee?.firstName ?? user?.username}
            lastName={user?.employee?.lastName}
            size={36}
          />
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-white">
              {user?.employee?.firstName ?? user?.username}
            </p>
            <p className="truncate text-xs text-slate-400">{user?.role?.name ?? 'Member'}</p>
          </div>
        </div>
      </div>
    </aside>
  );
}