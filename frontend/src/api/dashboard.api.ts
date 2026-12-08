import api from './axiosClient';
import { countActiveEmployees, countAttendances } from './attendance.api';
import { monthRange } from '../utils/datetime';

export interface TeamStats {
  employees: number;
  departments: number;
  present: number;
  late: number;
  leave: number;
  absent: number;
  notRecorded: number;
}

export interface MonthStats {
  present: number;
  late: number;
  leave: number;
  absent: number;
}

const countDepartments = () =>
  api
    .get('/departments', { params: { pagination: { page: 1, pageSize: 1 } } })
    .then((res) => res.data.meta.pagination.total as number);

export async function getTeamStats(day: string): Promise<TeamStats> {
  const count = (status: string) =>
    countAttendances({ dateFrom: day, dateTo: day, employeeId: '', status });

  const [employees, departments, present, late, leave, absent] = await Promise.all([
    countActiveEmployees(),
    countDepartments(),
    count('present'),
    count('late'),
    count('leave'),
    count('absent'),
  ]);

  const recorded = present + late + leave + absent;
  return { employees, departments, present, late, leave, absent, notRecorded: Math.max(0, employees - recorded) };
}

export async function getMyMonthStats(employeeId: string, month: string): Promise<MonthStats> {
  const { from, to } = monthRange(month);
  const count = (status: string) =>
    countAttendances({ dateFrom: from, dateTo: to, employeeId, status });

  const [present, late, leave, absent] = await Promise.all([
    count('present'),
    count('late'),
    count('leave'),
    count('absent'),
  ]);
  return { present, late, leave, absent };
}