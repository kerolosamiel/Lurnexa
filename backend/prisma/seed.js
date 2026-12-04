require('dotenv').config();
const bcrypt = require('bcrypt');
const { prisma } = require('../src/config/prisma');

async function ensureRole(roleName) {
  const existing = await prisma.role.findFirst({ where: { roleName } });
  if (existing) return existing;
  return prisma.role.create({ data: { roleName } });
}

async function ensureCategory(data) {
  return prisma.category.upsert({
    where: { categoryName: data.categoryName },
    update: {
      description: data.description,
      imageUrl: data.imageUrl,
      isActive: true,
    },
    create: data,
  });
}

async function ensureBrand(data) {
  return prisma.brand.upsert({
    where: { brandName: data.brandName },
    update: {
      logoUrl: data.logoUrl,
      isActive: true,
    },
    create: data,
  });
}

async function ensurePaymentMethod(methodName) {
  return prisma.paymentMethod.upsert({
    where: { methodName },
    update: { isActive: true },
    create: { methodName, isActive: true },
  });
}

async function ensureShippingZone(data) {
  return prisma.shippingZone.upsert({
    where: { cityName: data.cityName },
    update: {
      shippingPrice: data.shippingPrice,
      isActive: true,
    },
    create: data,
  });
}

async function ensureOrderStatus(statusName, sortOrder) {
  const existing = await prisma.orderStatus.findFirst({ where: { statusName } });
  if (existing) {
    return prisma.orderStatus.update({
      where: { id: existing.id },
      data: { sortOrder },
    });
  }
  return prisma.orderStatus.create({
    data: { statusName, sortOrder },
  });
}

async function ensureUser(data) {
  return prisma.user.upsert({
    where: { email: data.email },
    update: {
      firstName: data.firstName,
      lastName: data.lastName,
      roleId: data.roleId,
      isActive: true,
    },
    create: data,
  });
}

async function ensureProduct(data) {
  return prisma.product.upsert({
    where: { sku: data.sku },
    update: {
      productName: data.productName,
      description: data.description,
      price: data.price,
      brandId: data.brandId,
      categoryId: data.categoryId,
      updatedBy: data.updatedBy,
      isActive: true,
    },
    create: data,
  });
}

async function ensureProductImage(productId, imageUrl, isPrimary, displayOrder) {
  const existing = await prisma.productImage.findFirst({
    where: { productId, imageUrl },
  });
  if (existing) {
    return prisma.productImage.update({
      where: { id: existing.id },
      data: { isPrimary, displayOrder },
    });
  }
  return prisma.productImage.create({
    data: { productId, imageUrl, isPrimary, displayOrder },
  });
}

async function ensureInventory(inventoryName, address) {
  const existing = await prisma.inventory.findFirst({ where: { inventoryName } });
  if (existing) {
    return prisma.inventory.update({
      where: { id: existing.id },
      data: { address },
    });
  }
  return prisma.inventory.create({
    data: { inventoryName, address },
  });
}

async function ensureStock(productId, inventoryId, quantityInStock, reorderLevel) {
  return prisma.itemInventory.upsert({
    where: {
      productId_inventoryId: { productId, inventoryId },
    },
    update: {
      quantityInStock,
      reorderLevel,
      lastUpdated: new Date(),
    },
    create: {
      productId,
      inventoryId,
      quantityInStock,
      reorderLevel,
    },
  });
}

async function main() {
  console.log('Seeding Dental Store database (SQL Server)...');

  // 1. Roles
  const storeOwnerRole = await ensureRole('StoreOwner');
  const ordersAdminRole = await ensureRole('OrdersAdmin');
  const customerRole = await ensureRole('Customer');

  // 2. Order Statuses (Pending -> ... -> Delivered, Cancelled)
  await ensureOrderStatus('Pending', 1);
  await ensureOrderStatus('Confirmed', 2);
  await ensureOrderStatus('Processing', 3);
  await ensureOrderStatus('Shipped', 4);
  await ensureOrderStatus('Delivered', 5);
  await ensureOrderStatus('Cancelled', 6);

  // 3. 4 Categories
  const catEndodontics = await ensureCategory({
    categoryName: 'Endodontics',
    description: 'Root canal instruments, files, and obturation supplies',
    imageUrl: '/images/categories/endodontics.jpg',
    isActive: true,
  });

  const catRestorative = await ensureCategory({
    categoryName: 'Restorative & Composites',
    description: 'Dental composites, bonding agents, and curing materials',
    imageUrl: '/images/categories/restorative.jpg',
    isActive: true,
  });

  const catInfectionControl = await ensureCategory({
    categoryName: 'Infection Control & Sterilization',
    description: 'Autoclave pouches, sterilization indicators, and clinic hygiene supplies',
    imageUrl: '/images/categories/infection-control.jpg',
    isActive: true,
  });

  const catSurgical = await ensureCategory({
    categoryName: 'Oral Surgery & Implants',
    description: 'Surgical instruments, sutures, and implant accessories',
    imageUrl: '/images/categories/surgical.jpg',
    isActive: true,
  });

  // 4. Payment Methods
  await ensurePaymentMethod('Cash on Delivery');

  // 5. Shipping Zones
  await ensureShippingZone({
    cityName: 'Cairo',
    shippingPrice: 50.0,
    isActive: true,
  });
  await ensureShippingZone({
    cityName: 'Giza',
    shippingPrice: 60.0,
    isActive: true,
  });
  await ensureShippingZone({
    cityName: 'Alexandria',
    shippingPrice: 85.0,
    isActive: true,
  });

  // 6. Default Staff Accounts (and sample customer)
  const defaultPasswordHash = await bcrypt.hash('ChangeMe@123', 10);

  const ownerUser = await ensureUser({
    firstName: 'Store',
    lastName: 'Owner',
    email: 'owner@lurnexa.local',
    password: defaultPasswordHash,
    roleId: storeOwnerRole.id,
    isActive: true,
  });

  await ensureUser({
    firstName: 'Orders',
    lastName: 'Admin',
    email: 'orders.admin@lurnexa.local',
    password: defaultPasswordHash,
    roleId: ordersAdminRole.id,
    isActive: true,
  });

  await ensureUser({
    firstName: 'Demo',
    lastName: 'Customer',
    email: 'customer@lurnexa.local',
    password: defaultPasswordHash,
    roleId: customerRole.id,
    isActive: true,
  });

  // 7. Sample Brands
  const brand3M = await ensureBrand({
    brandName: '3M ESPE',
    logoUrl: '/images/brands/3m-espe.png',
    isActive: true,
  });

  const brandDentsply = await ensureBrand({
    brandName: 'Dentsply Sirona',
    logoUrl: '/images/brands/dentsply-sirona.png',
    isActive: true,
  });

  // 8. Sample Products
  const prodComposite = await ensureProduct({
    productName: 'Filtek Universal Restorative Composite Syringe',
    description: 'Nanohybrid universal composite for anterior and posterior restorations',
    sku: 'DEN-COMP-001',
    price: 1450.0,
    brandId: brand3M.id,
    categoryId: catRestorative.id,
    createdBy: ownerUser.id,
    updatedBy: ownerUser.id,
    isActive: true,
  });

  const prodFiles = await ensureProduct({
    productName: 'Rotary Endodontic Nickel-Titanium Files Kit',
    description: 'Precision root canal shaping files set with high cyclic fatigue resistance',
    sku: 'DEN-ENDO-002',
    price: 1950.0,
    brandId: brandDentsply.id,
    categoryId: catEndodontics.id,
    createdBy: ownerUser.id,
    updatedBy: ownerUser.id,
    isActive: true,
  });

  const prodPouches = await ensureProduct({
    productName: 'Self-Sealing Sterilization Pouches (200 Pack)',
    description: 'Medical-grade autoclave sterilization pouches with process indicators',
    sku: 'DEN-STER-003',
    price: 420.0,
    brandId: brand3M.id,
    categoryId: catInfectionControl.id,
    createdBy: ownerUser.id,
    updatedBy: ownerUser.id,
    isActive: true,
  });

  const prodSutures = await ensureProduct({
    productName: 'Dental Surgical Sutures Box (12 Pack)',
    description: 'Sterile braided silk sutures with reverse cutting needles for oral surgery',
    sku: 'DEN-SURG-004',
    price: 780.0,
    brandId: brandDentsply.id,
    categoryId: catSurgical.id,
    createdBy: ownerUser.id,
    updatedBy: ownerUser.id,
    isActive: true,
  });

  // 9. Sample Product Images
  await ensureProductImage(prodComposite.id, '/images/products/composite-syringe-1.jpg', true, 1);
  await ensureProductImage(prodFiles.id, '/images/products/endo-files-1.jpg', true, 1);
  await ensureProductImage(prodPouches.id, '/images/products/sterilization-pouches-1.jpg', true, 1);
  await ensureProductImage(prodSutures.id, '/images/products/surgical-sutures-1.jpg', true, 1);

  // 10. Sample Inventory & Stock
  const mainWarehouse = await ensureInventory(
    'Main Dental Warehouse',
    '15th of May City, Cairo, Egypt'
  );

  await ensureStock(prodComposite.id, mainWarehouse.id, 50, 10);
  await ensureStock(prodFiles.id, mainWarehouse.id, 35, 8);
  await ensureStock(prodPouches.id, mainWarehouse.id, 120, 25);
  await ensureStock(prodSutures.id, mainWarehouse.id, 40, 10);

  console.log('Seed completed successfully.');
}

main()
  .catch((err) => {
    console.error('Seed error:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
