export default {
  register() {},

  async bootstrap({ strapi }: { strapi: any }) {
    const roleQuery = strapi.db.query('plugin::users-permissions.role');
    const permissionQuery = strapi.db.query('plugin::users-permissions.permission');
    const publicRole = await roleQuery.findOne({ where: { type: 'public' } });
    if (!publicRole) {
      console.log('>>> PUBLIC ROLE NOT FOUND');
      return;
    }

    const grantPermission = async (roleId: number, action: string) => {
      const exists = await permissionQuery.findOne({
        where: { action, role: roleId },
      });
      if (!exists) {
        await permissionQuery.create({ data: { action, role: roleId } });
      }
    };

    await grantPermission(publicRole.id, 'plugin::users-permissions.auth.callback');
    await grantPermission(publicRole.id, 'plugin::users-permissions.auth.register');

    const roles = await roleQuery.findMany();
    for (const role of roles) {
      if (role.id !== publicRole.id) {
        await grantPermission(role.id, 'api::profile.profile.me');
      }
    }

    const employeeManagers = await roleQuery.findMany({
      where: { name: { $in: ['Admin', 'HR'] } },
    });
    for (const role of employeeManagers) {
      await grantPermission(role.id, 'api::employee.employee.create');
      await grantPermission(role.id, 'api::user-role.user-role.unlinkedUsers');
    }

    const perms = await permissionQuery.findMany({ where: { role: publicRole.id } });
    console.log('>>> PUBLIC PERMISSIONS:', perms.map((p: any) => p.action));
  },
};