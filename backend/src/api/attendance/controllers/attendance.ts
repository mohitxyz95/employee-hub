import type { Core } from '@strapi/strapi';
import { factories } from '@strapi/strapi';
import { getCurrentUser, isEmployee } from '../../../utils/roles';
import { todayString, isLate } from '../../../utils/time';

const ATTENDANCE_UID = 'api::attendance.attendance';
const EMPLOYEE_UID = 'api::employee.employee';

export default factories.createCoreController(
  ATTENDANCE_UID,
  ({ strapi }: { strapi: Core.Strapi }) => {
    // Finds the employee record linked to a login account
    const findMyEmployee = (userId: number) =>
      strapi.documents(EMPLOYEE_UID).findFirst({
        filters: { user: { id: { $eq: userId } } },
      });

    // Finds the attendance record of an employee for a given day
    const findRecordForDay = (employeeDocumentId: string, day: string) =>
      strapi.documents(ATTENDANCE_UID).findFirst({
        filters: {
          date: { $eq: day },
          employee: { documentId: { $eq: employeeDocumentId } },
        },
      });

    return {
      // ---------- POST /api/attendances/check-in ----------
      async checkIn(ctx) {
        const user = ctx.state.user;
        if (!user) return ctx.unauthorized('Please log in');

        const employee = await findMyEmployee(user.id);
        if (!employee) {
          return ctx.badRequest(
            'No employee profile is linked to your account. Please contact HR.'
          );
        }

        const today = todayString();
        const existing = await findRecordForDay(employee.documentId, today);
        if (existing) return ctx.badRequest('You have already checked in today');

        const now = new Date();
        const attendanceStatus: 'late' | 'present' = isLate(now) ? 'late' : 'present';
        const created = await strapi.documents(ATTENDANCE_UID).create({
          data: {
            date: today,
            checkIn: now.toISOString(),
            cstatus: attendanceStatus,
            attendanceStatus: attendanceStatus,
            employee: employee.documentId,
          },
        });

        ctx.status = 201;
        const sanitized = await this.sanitizeOutput(created, ctx);
        return this.transformResponse(sanitized);
      },

      // ---------- POST /api/attendances/check-out ----------
      async checkOut(ctx) {
        const user = ctx.state.user;
        if (!user) return ctx.unauthorized('Please log in');

        const employee = await findMyEmployee(user.id);
        if (!employee) {
          return ctx.badRequest(
            'No employee profile is linked to your account. Please contact HR.'
          );
        }

        const record = await findRecordForDay(employee.documentId, todayString());
        if (!record) return ctx.badRequest('You have not checked in today');
        if (record.checkOut) return ctx.badRequest('You have already checked out today');

        const updated = await strapi.documents(ATTENDANCE_UID).update({
          documentId: record.documentId,
          data: { checkOut: new Date().toISOString() },
        });

        const sanitized = await this.sanitizeOutput(updated, ctx);
        return this.transformResponse(sanitized);
      },

      // ---------- GET /api/attendances/today ----------
      // Used by the frontend to decide which button to show
      async today(ctx) {
        const user = ctx.state.user;
        if (!user) return ctx.unauthorized('Please log in');

        const employee = await findMyEmployee(user.id);
        if (!employee) {
          return ctx.badRequest(
            'No employee profile is linked to your account. Please contact HR.'
          );
        }

        const record = await findRecordForDay(employee.documentId, todayString());
        if (!record) {
          ctx.status = 200;
          return { data: null, meta: {} };
        }

        const sanitized = await this.sanitizeOutput(record, ctx);
        return this.transformResponse(sanitized);
      },

      // ---------- GET /api/attendances ----------
      // Employees only ever see their own records. HR/Admin see everything.
      async find(ctx) {
        const user = await getCurrentUser(strapi, ctx);

        if (user && isEmployee(user)) {
          const employee = await findMyEmployee(user.id);
          if (!employee) {
            return ctx.badRequest(
              'No employee profile is linked to your account. Please contact HR.'
            );
          }

          ctx.query = {
            ...ctx.query,
            filters: {
              $and: [
                ctx.query.filters ?? {},
                { employee: { documentId: { $eq: employee.documentId } } },
              ],
            },
          };
        }

        return super.find(ctx);
      },

      // ---------- GET /api/attendances/:id ----------
      async findOne(ctx) {
        const user = await getCurrentUser(strapi, ctx);

        if (user && isEmployee(user)) {
          const employee = await findMyEmployee(user.id);
          if (!employee) {
            return ctx.forbidden('You can only view your own attendance');
          }

          const own = await strapi.documents(ATTENDANCE_UID).findFirst({
            filters: {
              documentId: { $eq: ctx.params.id },
              employee: { documentId: { $eq: employee.documentId } },
            },
          });
          if (!own) return ctx.forbidden('You can only view your own attendance');
        }

        return super.findOne(ctx);
      },
            // ---------- POST /api/attendances (HR/Admin manual entry) ----------
      async create(ctx) {
        const data = ctx.request.body?.data ?? {};

        if (data.employee && data.date) {
          const existing = await findRecordForDay(String(data.employee), data.date);
          if (existing) {
            return ctx.badRequest('Attendance for this employee and date already exists');
          }
        }

        return super.create(ctx);
      },
    };
  }
);