import type { Core } from '@strapi/strapi';
import { factories } from '@strapi/strapi';
import { getCurrentUser, isAdmin, isEmployee, isHR } from '../../../utils/roles';

const EMPLOYEE_UID = 'api::employee.employee';
const USER_UID = 'plugin::users-permissions.user';
const ROLE_UID = 'plugin::users-permissions.role';

// An Employee-role user may only change these fields on their OWN profile
const SELF_EDITABLE_FIELDS = ['firstName', 'lastName', 'phone', 'photo'];

export default factories.createCoreController(
  EMPLOYEE_UID,
  ({ strapi }: { strapi: Core.Strapi }) => ({
    // ---------- POST /api/employees ----------
    async create(ctx) {
      const selectedUserDocumentId = ctx.request.body?.data?.user;
      if (typeof selectedUserDocumentId !== 'string' || !selectedUserDocumentId) {
        return ctx.badRequest('Select an existing user account to link to this employee');
      }

      const actor = await getCurrentUser(strapi, ctx);
      if (!actor || (!isAdmin(actor) && !isHR(actor))) {
        return ctx.forbidden('Only HR or Admin can link an account to an employee profile');
      }

      const account: any = await strapi.db.query(USER_UID).findOne({
        where: { documentId: selectedUserDocumentId },
        populate: ['role'],
      });
      if (
        !account ||
        !account.confirmed ||
        account.blocked ||
        ['admin', 'hr'].includes(String(account.role?.name ?? '').toLowerCase())
      ) {
        return ctx.badRequest('Choose a verified, active user account');
      }
      if (String(ctx.request.body.data.email ?? '').trim().toLowerCase() !== account.email.toLowerCase()) {
        return ctx.badRequest('Employee email must match the selected account email');
      }

      const employeeRole: any = await strapi.db.query(ROLE_UID).findOne({
        where: { name: 'Employee' },
      });
      if (!employeeRole) {
        return ctx.badRequest('The Employee role is not configured');
      }

      const existingLink = await strapi.db.query(EMPLOYEE_UID).findOne({
        where: { user: { id: account.id } },
      });
      if (existingLink) {
        return ctx.badRequest('That account is already linked to an employee profile');
      }

      const employeeData = ctx.request.body.data;
      delete employeeData.user;
      const response = await super.create(ctx);
      const createdDocumentId = response?.data?.documentId;
      try {
        const createdEmployee: any = createdDocumentId
          ? await strapi.db.query(EMPLOYEE_UID).findOne({
              where: { documentId: createdDocumentId },
              select: ['id'],
            })
          : null;
        if (!createdEmployee) {
          throw new Error('Could not load the newly created employee profile');
        }

        await strapi.db.query(EMPLOYEE_UID).update({
          where: { id: createdEmployee.id },
          data: { user: account.id },
        });

        if (account.role?.id !== employeeRole.id) {
          await strapi.db.query(USER_UID).update({
            where: { id: account.id },
            data: { role: employeeRole.id },
          });
        }
      } catch (error) {
        try {
          if (createdDocumentId) {
            await strapi.documents(EMPLOYEE_UID).delete({ documentId: createdDocumentId });
          }
        } catch (rollbackError) {
          strapi.log.error('Failed to roll back an employee profile after account linking failed', rollbackError);
        }
        throw error;
      }

      return response;
    },

    // ---------- GET /api/employees ----------
    // Employees can see the directory, but not anyone's salary
    async find(ctx) {
      const response = await super.find(ctx);
      const user = await getCurrentUser(strapi, ctx);

      if (user && isEmployee(user) && Array.isArray(response.data)) {
        response.data = response.data.map(({ salary, ...rest }: any) => rest);
      }
      return response;
    },

    // ---------- GET /api/employees/:id ----------
    async findOne(ctx) {
      const response = await super.findOne(ctx);
      const user = await getCurrentUser(strapi, ctx);

      if (user && isEmployee(user) && response.data) {
        const own = await strapi.documents(EMPLOYEE_UID).findFirst({
          filters: {
            documentId: { $eq: ctx.params.id },
            user: { id: { $eq: user.id } },
          },
        });
        // Not their own record -> hide salary
        if (!own) {
          const { salary, ...rest } = response.data as any;
          response.data = rest;
        }
      }
      return response;
    },

    // ---------- PUT /api/employees/:id ----------
    async update(ctx) {
      const user = await getCurrentUser(strapi, ctx);

      if (user && isEmployee(user)) {
        const target: any = await strapi.documents(EMPLOYEE_UID).findOne({
          documentId: ctx.params.id,
          populate: ['user'],
        });

        if (!target) return ctx.notFound('Employee not found');
        if (!target.user || target.user.id !== user.id) {
          return ctx.forbidden('You can only edit your own profile');
        }

        // Keep only whitelisted fields (blocks salary, status, department, user, email...)
        const incoming = ctx.request.body?.data ?? {};
        const safeData = Object.fromEntries(
          Object.entries(incoming).filter(([key]) => SELF_EDITABLE_FIELDS.includes(key))
        );
        ctx.request.body = { data: safeData };
      }

      return super.update(ctx);
    },
  })
);