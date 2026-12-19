import 'reflect-metadata';
import 'dotenv/config';

import { DataSource } from 'typeorm';

import { Merchant } from '../merchant/model/merchant.schema';
import { Store } from '../stores/model/store.schema';
import { User } from '../user/model/user.schema';
import { Product } from '../products/model/product.schema';
import { Inventory } from '../inventory/model/inventory.schema';
import { Sale } from '../sales/model/sales.schema';
import { SaleItem } from '../sales/model/sale.item.schema';

export const AppDataSource = new DataSource({
    type: 'postgres',
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 5432),
    username: process.env.DB_USERNAME,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_DATABASE,
    // database: 'pos_backend_test',
    entities: [
        Merchant,
        Store,
        User,
        Product,
        Inventory,
        Sale,
        SaleItem,
    ],

    migrations: [__dirname + '/migrations/*{.ts,.js}'],

    synchronize: false,
});