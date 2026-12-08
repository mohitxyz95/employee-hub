import { useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import PageHeading from '../../components/PageHeading';
import MyAttendance from './MyAttendance';
import TeamAttendance from './TeamAttendance';

type Tab = 'mine' | 'team';

export default function Attendance() {
  const { hasRole } = useAuth();
  const canViewTeam = hasRole('Admin', 'HR');
  const [tab, setTab] = useState<Tab>('mine');

  const tabClass = (name: Tab) =>
    `rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
      tab === name ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-600 hover:bg-white'
    }`;

  return (
    <div className="space-y-6">
      <PageHeading
        title="Attendance"
        description="Track work hours and review attendance history."
        actions={
          canViewTeam && (
            <div className="flex gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1">
              <button className={tabClass('mine')} onClick={() => setTab('mine')}>
                My attendance
              </button>
              <button className={tabClass('team')} onClick={() => setTab('team')}>
                Team attendance
              </button>
            </div>
          )
        }
      />

      {tab === 'team' && canViewTeam ? <TeamAttendance /> : <MyAttendance />}
    </div>
  );
}