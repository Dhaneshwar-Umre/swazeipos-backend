
import 'reflect-metadata';
import 'dotenv/config';
import * as bcrypt from 'bcrypt';
import { AppDataSource } from '../data-source';

async function seed() {
  await AppDataSource.initialize();

  try {
    const merchantRepo = AppDataSource.getRepository('Merchant');
    const storeRepo = AppDataSource.getRepository('Store');
    const userRepo = AppDataSource.getRepository('User');
    const productRepo = AppDataSource.getRepository('Product');
    const inventoryRepo = AppDataSource.getRepository('Inventory');

    let merchant = await merchantRepo.findOne({
      where: { name: 'Demo Store' },
    });

    if (!merchant) {
      merchant = await merchantRepo.save(
        merchantRepo.create({
          name: 'Demo Store',
          email: 'demo@example.com',
        }),
      );
    }

    let store = await storeRepo.findOne({
      where: { name: 'Main Branch' },
    });

    if (!store) {
      store = await storeRepo.save(
        storeRepo.create({
          name: 'Main Branch',
          address: 'Bhopal, Madhya Pradesh',
          phone: '9999999999',
          merchant,
          isActive: true,
        }),
      );
    }

    let admin = await userRepo.findOne({
      where: { email: 'admin@demo-pos.com' },
    });

    if (!admin) {
      const passwordHash = await bcrypt.hash('Demo@12345', 10);

      admin = await userRepo.save(
        userRepo.create({
          name: 'Demo Admin',
          email: 'admin@demo-pos.com',
          passwordHash,
          role: 'MERCHANT_ADMIN',
          merchant,
          store,
          isActive: true,
        }),
      );
    }

    const products = [
      { name: 'Rice 1kg', sku: 'RICE-001', price: 60 },
      { name: 'Wheat Flour 1kg', sku: 'FLOUR-001', price: 45 },
      { name: 'Sugar 1kg', sku: 'SUGAR-001', price: 50 },
      { name: 'Cooking Oil 1L', sku: 'OIL-001', price: 140 },
      { name: 'Tea 250g', sku: 'TEA-001', price: 120 },
    ];

    for (const item of products) {
      let product = await productRepo.findOne({
        where: { sku: item.sku, merchant: { id: merchant.id } },
      });

      if (!product) {
        product = await productRepo.save(
          productRepo.create({
            ...item,
            merchant,
            isActive: true,
          }),
        );
      }

      const existingInventory = await inventoryRepo.findOne({
        where: {
          store: { id: store.id },
          product: { id: product.id },
        },
      });

      if (!existingInventory) {
        await inventoryRepo.save(
          inventoryRepo.create({
            store,
            product,
            quantity: 100,
            lowStockThreshold: 10,
          }),
        );
      }
    }

    console.log('Sample data seeded successfully!');
    console.log('Admin: admin@demo-pos.com');
    console.log('Password: Demo@12345');
  } finally {
    await AppDataSource.destroy();
  }
}

seed().catch((error) => {
  console.error('Seed failed:', error);
  process.exit(1);
});
