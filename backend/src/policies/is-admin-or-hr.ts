import { getCurrentUser, isAdmin, isHR } from '../utils/roles';

export default async (policyContext: any, config: any, { strapi }: { strapi: any }) => {
  const user = await getCurrentUser(strapi, policyContext);
  return isAdmin(user) || isHR(user);
};
