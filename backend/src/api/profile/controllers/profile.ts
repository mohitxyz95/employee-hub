export default ({ strapi }: { strapi: any }) => ({
  // GET /api/profile/me
  // Returns the logged-in user + role + linked employee record
  async me(ctx: any) {
    const authUser = ctx.state.user;
    if (!authUser) return ctx.unauthorized('Please log in');

    const user: any = await strapi.db.query('plugin::users-permissions.user').findOne({
      where: { id: authUser.id },
      populate: ['role'],
    });
    if (!user) return ctx.unauthorized('Please log in');

    const employee = await strapi.documents('api::employee.employee').findFirst({
      filters: { user: { id: { $eq: authUser.id } } },
      populate: ['photo', 'department'],
    });

    ctx.body = {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role ? { id: user.role.id, name: user.role.name } : null,
      employee: employee ?? null,
    };
  },
});