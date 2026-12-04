const { prisma } = require('../config/prisma');

const STAFF_ROLES = ['StoreOwner', 'OrdersAdmin'];

const ROLE_META = {
  StoreOwner: {
    label: 'Store Owner',
    description: 'Full store administration, staff management, and store settings access',
  },
  OrdersAdmin: {
    label: 'Orders Admin',
    description: 'Order processing, fulfillment, and order status management access',
  },
  Customer: {
    label: 'Customer',
    description: 'Standard storefront customer account',
  },
};

function parseBooleanFlag(value) {
  if (typeof value === 'boolean') return value;
  if (value === 'true') return true;
  if (value === 'false') return false;
  return undefined;
}

async function ensureStaffRolesExist() {
  for (const roleName of STAFF_ROLES) {
    const existing = await prisma.role.findFirst({
      where: { roleName },
      select: { id: true },
    });

    if (!existing) {
      await prisma.role.create({
        data: { roleName },
      });
    }
  }
}

async function listRolesLookup(query = {}) {
  await ensureStaffRolesExist();

  const includeCustomerFlag = parseBooleanFlag(query.includeCustomer);
  const includeAll = query.scope === 'all' || includeCustomerFlag === true;

  const where = includeAll
    ? {}
    : {
        roleName: {
          in: STAFF_ROLES,
        },
      };

  const roles = await prisma.role.findMany({
    where,
    orderBy: { id: 'asc' },
    select: {
      id: true,
      roleName: true,
    },
  });

  // Sort staff roles deterministically: StoreOwner then OrdersAdmin, then any others
  const orderIndex = (name) => {
    const idx = STAFF_ROLES.indexOf(name);
    return idx === -1 ? STAFF_ROLES.length + 1 : idx;
  };

  const sortedRoles = [...roles].sort((a, b) => {
    const diff = orderIndex(a.roleName) - orderIndex(b.roleName);
    return diff !== 0 ? diff : a.id - b.id;
  });

  return sortedRoles.map((r) => {
    const meta = ROLE_META[r.roleName] || {
      label: r.roleName,
      description: `${r.roleName} role`,
    };

    return {
      id: r.id,
      roleName: r.roleName,
      name: r.roleName,
      label: meta.label,
      description: meta.description,
    };
  });
}

module.exports = {
  listRolesLookup,
};
