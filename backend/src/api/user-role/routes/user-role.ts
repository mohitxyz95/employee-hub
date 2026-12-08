const policies = ['global::is-admin'];
const adminOrHrPolicies = ['global::is-admin-or-hr'];

export default {
  routes: [
    { method: 'GET', path: '/user-roles', handler: 'user-role.listUsers', config: { policies } },
    { method: 'GET', path: '/user-roles/roles', handler: 'user-role.listRoles', config: { policies } },
    {
      method: 'GET',
      path: '/user-roles/unlinked-users',
      handler: 'user-role.unlinkedUsers',
      config: { policies: adminOrHrPolicies },
    },
    {
      method: 'GET',
      path: '/user-roles/unlinked-employees',
      handler: 'user-role.unlinkedEmployees',
      config: { policies },
    },
    { method: 'PUT', path: '/user-roles/:id', handler: 'user-role.updateRole', config: { policies } },
    {
      method: 'PUT',
      path: '/user-roles/:id/employee',
      handler: 'user-role.linkEmployee',
      config: { policies },
    },
  ],
};