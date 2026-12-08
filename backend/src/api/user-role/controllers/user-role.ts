import type { Core } from '@strapi/strapi';

const USER_UID = 'plugin::users-permissions.user';
const ROLE_UID = 'plugin::users-permissions.role';
const EMPLOYEE_UID = 'api::employee.employee';

interface LinkedUserRole {
  id: number;
  name: string;
}

interface LinkedEmployee {
  documentId: string;
  firstName: string;
  lastName: string;
  user?: { id: number } | null;
}

interface ListUser {
  id: number;
  username: string;
  email: string;
  blocked: boolean;
  role?: LinkedUserRole | null;
}

interface ListUsersQuery {
  page?: string | number;
  pageSize?: string | number;
  search?: unknown;
}

interface ListUsersContext {
  query: ListUsersQuery;
  body: unknown;
}

// Only these roles can be assigned from the app
const ASSIGNABLE_ROLES = ['Admin', 'HR', 'Employee'];

export default ({ strapi }: { strapi: Core.Strapi }) => ({
  // GET /api/user-roles?page=1&pageSize=10&search=john
  async listUsers(ctx: { query: { page: any; pageSize: any; search: any; }; body: { data: { id: any; username: any; email: any; blocked: any; role: { id: any; name: any; } | null; employee: { documentId: any; firstName: any; lastName: any; } | null; }[]; meta: { pagination: { page: number; pageSize: number; pageCount: number; total: number; }; }; }; }) {
    const page = Math.max(1, Number(ctx.query.page) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(ctx.query.pageSize) || 10));
    const search = String(ctx.query.search ?? '').trim();

    const where: any = {};
    if (search) {
      where.$or = [{ username: { $containsi: search } }, { email: { $containsi: search } }];
    }

    const [users, total] = await Promise.all([
      strapi.db.query(USER_UID).findMany({
        where,
        populate: ['role'],
        orderBy: { username: 'asc' },
        offset: (page - 1) * pageSize,
        limit: pageSize,
      }),
      strapi.db.query(USER_UID).count({ where }),
    ]);

    // Which employee (if any) is linked to each user on this page
    const ids = users.map((user: any) => user.id);
    const employees: any[] = ids.length
      ? await strapi.db.query(EMPLOYEE_UID).findMany({
          where: { user: { id: { $in: ids } } },
          populate: ['user'],
        })
      : [];
    const employeeByUser = new Map(employees.map((employee) => [employee.user.id, employee]));

    ctx.body = {
      data: users.map((user: any) => {
        const employee = employeeByUser.get(user.id);
        return {
          id: user.id,
          username: user.username,
          email: user.email,
          blocked: user.blocked,
          role: user.role ? { id: user.role.id, name: user.role.name } : null,
          employee: employee
            ? {
                documentId: employee.documentId,
                firstName: employee.firstName,
                lastName: employee.lastName,
              }
            : null,
        };
      }),
      meta: {
        pagination: {
          page,
          pageSize,
          pageCount: Math.max(1, Math.ceil(total / pageSize)),
          total,
        },
      },
    };
  },

  // GET /api/user-roles/roles
  async listRoles(ctx: { body: { data: { id: any; name: any; }[]; }; }) {
    const roles: any[] = await strapi.db
      .query(ROLE_UID)
      .findMany({ where: { name: { $in: ASSIGNABLE_ROLES } } });

    roles.sort((a, b) => ASSIGNABLE_ROLES.indexOf(a.name) - ASSIGNABLE_ROLES.indexOf(b.name));
    ctx.body = { data: roles.map((role) => ({ id: role.id, name: role.name })) };
  },

  // GET /api/user-roles/unlinked-employees
  async unlinkedEmployees(ctx: { body: { data: { documentId: any; firstName: any; lastName: any; email: any; }[]; }; }) {
    const employees: any[] = await strapi.db.query(EMPLOYEE_UID).findMany({
      populate: ['user'],
      orderBy: { firstName: 'asc' },
      limit: 500,
    });

    ctx.body = {
      data: employees
        .filter((employee) => !employee.user)
        .map((employee) => ({
          documentId: employee.documentId,
          firstName: employee.firstName,
          lastName: employee.lastName,
          email: employee.email,
        })),
    };
  },

  // GET /api/user-roles/unlinked-users
  async unlinkedUsers(ctx: { body: { data: { documentId: string; username: string; email: string; phone?: string | null; }[]; }; }) {
    const users: any[] = await strapi.db.query(USER_UID).findMany({
      where: {
        confirmed: true,
        blocked: false,
      },
      select: ['id', 'documentId', 'username', 'email', 'phone'],
      populate: ['role'],
      orderBy: { username: 'asc' },
      limit: 1000,
    });

    const eligibleUsers = users.filter(
      (user) => !['admin', 'hr'].includes(String(user.role?.name ?? '').toLowerCase())
    );
    if (eligibleUsers.length === 0) {
      ctx.body = { data: [] };
      return;
    }

    const linkedEmployees: any[] = await strapi.db.query(EMPLOYEE_UID).findMany({
      where: { user: { id: { $in: eligibleUsers.map((user) => user.id) } } },
      populate: ['user'],
    });
    const linkedUserIds = new Set(linkedEmployees.map((employee) => employee.user?.id));

    ctx.body = {
      data: eligibleUsers
        .filter((user) => !linkedUserIds.has(user.id))
        .map(({ documentId, username, email, phone }) => ({
          documentId,
          username,
          email,
          phone,
        })),
    };
  },

  // PUT /api/user-roles/:id    body: { "roleId": 3 }
  async updateRole(ctx: { params: { id: any; }; request: { body: {}; }; badRequest: (arg0: string) => any; state: { user: { id: number; }; }; notFound: (arg0: string) => any; body: { id: any; username: any; email: any; role: any; }; }) {
    const userId = Number(ctx.params.id);
    const { roleId } = (ctx.request.body ?? {}) as { roleId?: number };

    if (!roleId) return ctx.badRequest('roleId is required');
    if (userId === ctx.state.user.id) return ctx.badRequest('You cannot change your own role');

    const role: any = await strapi.db.query(ROLE_UID).findOne({ where: { id: roleId } });
    if (!role || !ASSIGNABLE_ROLES.includes(role.name)) return ctx.notFound('Role not found');

    const user = await strapi.db.query(USER_UID).findOne({ where: { id: userId } });
    if (!user) return ctx.notFound('User not found');

    const updated: any = await strapi.db.query(USER_UID).update({
      where: { id: userId },
      data: { role: role.id },
    });

    ctx.body = {
      id: updated.id,
      username: updated.username,
      email: updated.email,
      role: role.name,
    };
  },

  // PUT /api/user-roles/:id/employee    body: { "employeeId": "<employee documentId>" | null }
  async linkEmployee(ctx: { params: { id: any; }; request: { body: { employeeId?: string | null }; }; notFound: (arg0: string) => any; badRequest: (arg0: string) => any; body: { ok: boolean; }; }) {
    const userId = Number(ctx.params.id);
    const { employeeId } = ctx.request.body ?? {};

    const user = await strapi.db.query(USER_UID).findOne({ where: { id: userId } });
    if (!user) return ctx.notFound('User not found');

    // Validate the target employee first, so a failure changes nothing
    let target: any = null;
    if (employeeId) {
      target = await strapi.db
        .query(EMPLOYEE_UID)
        .findOne({ where: { documentId: employeeId }, populate: ['user'] });

      if (!target) return ctx.notFound('Employee not found');
      if (target.user && target.user.id !== userId) {
        return ctx.badRequest('That employee is already linked to another account');
      }
    }

    // Unlink whichever employee is currently linked to this user
    const current: any[] = await strapi.db
      .query(EMPLOYEE_UID)
      .findMany({ where: { user: { id: userId } } });
    for (const employee of current) {
      await strapi.db.query(EMPLOYEE_UID).update({ where: { id: employee.id }, data: { user: null } });
    }

    // Link the new one
    if (target) {
      await strapi.db.query(EMPLOYEE_UID).update({ where: { id: target.id }, data: { user: userId } });
    }

    ctx.body = { ok: true };
  },
});