const { PrismaClient } = require('@prisma/client');

// Singleton pattern: one Prisma instance for the whole app
const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
});

module.exports = prisma;
