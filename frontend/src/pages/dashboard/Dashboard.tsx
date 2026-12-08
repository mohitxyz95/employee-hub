import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getErrorMessage } from '../../api/axiosClient';
import { getToday } from '../../api/attendance.api';
import { getMyMonthStats, getTeamStats, type MonthStats, type TeamStats } from '../../api/dashboard.api';
import { getRecentEmployees } from '../../api/employee.api';
import Avatar from '../../components/Avatar';
import AttendanceBadge from '../../components/AttendanceBadge';
import StatCard from '../../components/StatCard';
import { useAuth } from '../../hooks/useAuth';
import type { Attendance, Employee } from '../../types';
import { formatTime, todayString, workedDuration } from '../../utils/datetime';

export default function Dashboard() {
  const { user, hasRole } = useAuth();
  const canViewTeam = hasRole('Admin', 'HR');
  const employee = user?.employee;
  const employeeId = employee?.documentId ?? '';

  const [team, setTeam] = useState<TeamStats | null>(null);
  const [recent, setRecent] = useState<Employee[]>([]);
  const [mine, setMine] = useState<MonthStats | null>(null);
  const [today, setToday] = useState<Attendance | null>(null);
  const [todayLoaded, setTodayLoaded] = useState(false);
  const [error, setError] = useState('');

  // Company numbers (Admin / HR)
  useEffect(() => {
    if (!canViewTeam) return;
    let ignore = false;

    Promise.all([getTeamStats(todayString()), getRecentEmployees(5)])
      .then(([stats, employees]) => {
        if (ignore) return;
        setTeam(stats);
        setRecent(employees);
      })
      .catch((err) => {
        if (!ignore) setError(getErrorMessage(err));
      });

    return () => {
      ignore = true;
    };
  }, [canViewTeam]);

  // My own attendance (anyone with a linked employee)
  useEffect(() => {
    if (!employeeId) return;
    let ignore = false;

    Promise.all([getToday(), getMyMonthStats(employeeId, todayString().slice(0, 7))])
      .then(([record, stats]) => {
        if (ignore) return;
        setToday(record);
        setMine(stats);
        setTodayLoaded(true);
      })
      .catch((err) => {
        if (!ignore) setError(getErrorMessage(err));
      });

    return () => {
      ignore = true;
    };
  }, [employeeId]);

  return (
    <div className="space-y-6">
      <div className="rounded-xl bg-white p-6 shadow">
        <h2 className="text-lg font-semibold text-slate-800">Hello, {employee?.firstName ?? user?.username}</h2>
        <p className="text-sm text-slate-500">
          {user?.role?.name}
          {employee?.designation ? ` · ${employee.designation}` : ''}
          {employee?.department?.name ? ` · ${employee.department.name}` : ''}
        </p>
      </div>

      {!employee && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          Your account is not linked to an employee profile yet. Please ask HR to create and link your
          employee profile so you can use attendance.
        </div>
      )}

      {error && <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}

      {/* Admin / HR overview */}
      {canViewTeam && (
        <section className="space-y-3">
          <h3 className="font-semibold text-slate-800">Company overview (today)</h3>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            <StatCard label="Active employees" value={team?.employees} to="/employees" />
            <StatCard label="Departments" value={team?.departments} to="/departments" />
            <StatCard label="Present" value={team?.present} color="text-green-600" to="/attendance" />
            <StatCard label="Late" value={team?.late} color="text-amber-600" to="/attendance" />
            <StatCard label="On leave" value={team?.leave} color="text-blue-600" to="/attendance" />
            <StatCard label="Not recorded" value={team?.notRecorded} color="text-slate-600" to="/attendance" />
          </div>

          <div className="rounded-xl bg-white shadow">
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
              <h4 className="font-medium text-slate-800">Recently added employees</h4>
              <Link to="/employees" className="text-sm text-indigo-600 hover:underline">
                View all
              </Link>
            </div>
            {recent.length === 0 ? (
              <p className="px-4 py-6 text-center text-sm text-slate-500">No employees yet.</p>
            ) : (
              <ul>
                {recent.map((item) => (
                  <li key={item.documentId} className="border-b border-slate-100 last:border-0">
                    <Link
                      to={`/employees/${item.documentId}`}
                      className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50"
                    >
                      <Avatar photo={item.photo} firstName={item.firstName} lastName={item.lastName} />
                      <div>
                        <p className="text-sm font-medium text-slate-800">
                          {item.firstName} {item.lastName}
                        </p>
                        <p className="text-xs text-slate-500">
                          {item.designation}
                          {item.department?.name ? ` · ${item.department.name}` : ''}
                        </p>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}

      {/* My attendance (anyone with a linked employee) */}
      {employee && (
        <section className="space-y-3">
          <h3 className="font-semibold text-slate-800">My attendance</h3>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white p-4 shadow">
            <div className="text-sm text-slate-700">
              {!todayLoaded && 'Loading...'}
              {todayLoaded && !today && 'You have not checked in today.'}
              {today && !today.checkOut && (
                <span>
                  Checked in at <strong>{formatTime(today.checkIn)}</strong>{' '}
                  <AttendanceBadge status={today.attendanceStatus} />
                </span>
              )}
              {today?.checkOut && (
                <span>
                  Today: {formatTime(today.checkIn)} to {formatTime(today.checkOut)} (
                  {workedDuration(today.checkIn, today.checkOut)})
                </span>
              )}
            </div>
            <Link
              to="/attendance"
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
            >
              {today ? 'Open attendance' : 'Check in now'}
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <StatCard label="Present this month" value={mine?.present} color="text-green-600" />
            <StatCard label="Late this month" value={mine?.late} color="text-amber-600" />
            <StatCard label="Leave this month" value={mine?.leave} color="text-blue-600" />
            <StatCard label="Absent this month" value={mine?.absent} color="text-red-600" />
          </div>
        </section>
      )}
    </div>
  );
}