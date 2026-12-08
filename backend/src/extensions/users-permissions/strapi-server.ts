import type { Core } from '@strapi/strapi';

const USER_UID = 'plugin::users-permissions.user';
const ROLE_UID = 'plugin::users-permissions.role';
const EMPLOYEE_UID = 'api::employee.employee';

interface RegisterContext {
  request: { body: Record<string, unknown> };
  body?: unknown;
  badRequest: (message: string) => unknown;
}

interface RouteSchema {
  passthrough: () => RouteSchema;
}

interface RegistrationRoute {
  method: string;
  path: string;
  request?: {
    body?: Record<string, RouteSchema>;
  };
}

interface RouteFactoryInput {
  strapi: Core.Strapi;
}

interface RouteFactoryResult {
  routes: RegistrationRoute[];
}

type RouteFactory = (input: RouteFactoryInput) => RouteFactoryResult;

interface AuthController {
  register: (ctx: RegisterContext) => Promise<unknown>;
}

type AuthControllerFactory = (input: RouteFactoryInput) => AuthController;

interface UsersPermissionsPlugin {
  controllers: {
    auth: AuthControllerFactory;
  };
  routes: {
    'content-api': RouteFactory;
  };
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const getRegisteredUserId = (response: unknown): number | null => {
  if (!isRecord(response) || !isRecord(response.user)) return null;
  return typeof response.user.id === 'number' ? response.user.id : null;
};

export default (plugin: UsersPermissionsPlugin) => {
  const createContentApiRoutes = plugin.routes['content-api'];
  plugin.routes['content-api'] = (input) => {
    const router = createContentApiRoutes(input);
    const registerRoute = router.routes.find(
      (route) => route.method === 'POST' && route.path === '/auth/local/register'
    );
    const bodySchema = registerRoute?.request?.body?.['application/json'];

    if (!registerRoute?.request?.body || !bodySchema) {
      throw new Error('Could not extend the users-permissions registration request schema');
    }

    registerRoute.request.body['application/json'] = bodySchema.passthrough();
    return router;
  };

  const createAuthController = plugin.controllers.auth;
  plugin.controllers.auth = (input) => {
    const controller = createAuthController(input);
    const register = controller.register;
    controller.register = async (ctx) => {
      const strapi = input.strapi;
      const requestBody = ctx.request.body;
      const firstName =
        typeof requestBody.firstName === 'string' ? requestBody.firstName.trim() : '';
      const lastName =
        typeof requestBody.lastName === 'string' ? requestBody.lastName.trim() : '';
      const username = requestBody.username;
      const email = requestBody.email;
      const password = requestBody.password;

      if (!firstName || !lastName) {
        return ctx.badRequest('First name and last name are required');
      }
      if (
        typeof username !== 'string' ||
        typeof email !== 'string' ||
        typeof password !== 'string'
      ) {
        return ctx.badRequest('Username, email, and password are required');
      }

      const employeeRole = await strapi.db.query(ROLE_UID).findOne({
        where: { name: 'Employee' },
      });
      if (!employeeRole) {
        return ctx.badRequest(
          'The Employee role is not configured. Please contact an administrator.'
        );
      }

      ctx.request.body = { username, email, password };
      try {
        await register(ctx);
      } finally {
        ctx.request.body = requestBody;
      }

      const userId = getRegisteredUserId(ctx.body);
      if (!userId) {
        throw new Error('User registration did not return a user ID');
      }

      let employeeDocumentId: string | undefined;
      try {
        const user = await strapi.db.query(USER_UID).findOne({
          where: { id: userId },
          select: ['documentId'],
        });
        if (!user?.documentId) {
          throw new Error('Could not load the newly registered user document ID');
        }

        const employee = await strapi.documents(EMPLOYEE_UID).create({
          data: {
            firstName,
            lastName,
            email: email.trim().toLowerCase(),
            designation: 'Employee',
            joiningDate: new Date().toISOString().slice(0, 10),
            cstatus: 'active',
            employmentStatus: 'active',
            user: user.documentId,
          },
          status: 'published',
        });
        employeeDocumentId = employee.documentId;

        await strapi.db.query(USER_UID).update({
          where: { id: userId },
          data: { role: employeeRole.id },
        });
      } catch (error) {
        try {
          if (employeeDocumentId) {
            await strapi.documents(EMPLOYEE_UID).delete({ documentId: employeeDocumentId });
          }
          await strapi.plugin('users-permissions').service('user').remove({ id: userId });
        } catch (cleanupError) {
          strapi.log.error('Failed to roll back incomplete employee registration', cleanupError);
        }
        throw error;
      }

      return ctx.body;
    };
    return controller;
  };

  return plugin;
};
