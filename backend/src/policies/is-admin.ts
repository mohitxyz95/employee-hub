import { getCurrentUser, isAdmin } from '../utils/roles';

// Returns true only if the logged-in user has the "Admin" role
export default async (policyContext: any, config: any, { strapi }: { strapi: any }) => {
  const user = await getCurrentUser(strapi, policyContext);
  return isAdmin(user);
};