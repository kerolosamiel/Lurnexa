const path = require('node:path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env.test') });
const { prisma } = require('../src/config/prisma');

afterAll(async () => {
  await prisma.$disconnect();
});
