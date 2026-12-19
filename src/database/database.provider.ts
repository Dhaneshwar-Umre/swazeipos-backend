
import { postgressDbConfig } from '../config/postgress.config';
import { DataSource } from 'typeorm';
import { Merchant } from '../merchant/model/merchant.schema';
import { Store } from '../stores/model/store.schema';
import { User } from '../user/model/user.schema';
import { Product } from '../products/model/product.schema';
import { Inventory } from '../inventory/model/inventory.schema';
import { Sale } from '../sales/model/sales.schema';
import { SaleItem } from '../sales/model/sale.item.schema';

export const databaseProviders = [
  {
    provide: 'PG_DATABASE_CONNECTION',
    useFactory: async () => {
      const config = postgressDbConfig();

      const dataSource = new DataSource({
        type: 'postgres',
        host: config.host,
        port: Number(config.port),
        username: config.user,
        password: config.pass,
        database: config.db,
        // entities: [__dirname + '/../**/*.entity{.ts,.js}'],
        entities: [Merchant, Store, User, Product, Inventory, Sale, SaleItem],
        synchronize: true,
      });

      try {
        const connection = await dataSource.initialize();

        console.log('✅ PostgreSQL Database connected successfully!');

        return connection;
      } catch (error) {
        console.error('❌ PostgreSQL Database connection failed!', error);
        throw error;
      }
    },
  },
];
