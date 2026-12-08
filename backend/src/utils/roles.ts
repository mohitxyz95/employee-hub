import type { Core } from '@strapi/strapi';

/**
 * Loads the logged-in user from the DB together with their role.
 * Returns null if the request has no authenticated user.
 */
export async function getCurrentUser(strapi: Core.Strapi, ctx: any) {
  const authUser = ctx.state?.user;
  if (!authUser) return null;

  return strapi.db.query('plugin::users-permissions.user').findOne({
    where: { id: authUser.id },
    populate: ['role'],
  });
}

// Role names must match what you created in Users & Permissions
const roleName = (user: any): string => (user?.role?.name ?? '').toLowerCase();

export const isAdmin = (user: any) => roleName(user) === 'admin';
export const isHR = (user: any) => roleName(user) === 'hr';
export const isEmployee = (user: any) => roleName(user) === 'employee';