
import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1797649800868 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);
        await queryRunner.query(`CREATE SCHEMA IF NOT EXISTS pos`);

        await queryRunner.query(`
            CREATE TYPE pos.users_role_enum AS ENUM (
                'MERCHANT_ADMIN',
                'STORE_MANAGER',
                'CASHIER'
            )
        `);

        await queryRunner.query(`
            CREATE TYPE pos.sales_status_enum AS ENUM (
                'COMPLETED',
                'FAILED'
            )
        `);

        await queryRunner.query(`
            CREATE TABLE pos.merchants (
                id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
                name VARCHAR(150) NOT NULL,
                email VARCHAR(255),
                "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
                "updatedAt" TIMESTAMP NOT NULL DEFAULT now()
            )
        `);

        await queryRunner.query(`
            CREATE TABLE pos.stores (
                id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
                name VARCHAR(150) NOT NULL,
                address VARCHAR(255),
                phone VARCHAR(20),
                "isActive" BOOLEAN NOT NULL DEFAULT true,
                merchant_id UUID NOT NULL,
                "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
                "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT fk_stores_merchant
                    FOREIGN KEY (merchant_id)
                    REFERENCES pos.merchants(id)
                    ON DELETE RESTRICT
            )
        `);

        await queryRunner.query(`
            CREATE TABLE pos.products (
                id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
                name VARCHAR(150) NOT NULL,
                sku VARCHAR(100) NOT NULL,
                description TEXT,
                price NUMERIC(10,2) NOT NULL,
                "isActive" BOOLEAN NOT NULL DEFAULT true,
                "merchantId" UUID NOT NULL,
                "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
                "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT fk_products_merchant
                    FOREIGN KEY ("merchantId")
                    REFERENCES pos.merchants(id)
            )
        `);

        await queryRunner.query(`
            CREATE UNIQUE INDEX "UQ_products_merchant_sku"
            ON pos.products ("merchantId", sku)
        `);

        await queryRunner.query(`
            CREATE TABLE pos.users (
                id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
                name VARCHAR(150) NOT NULL,
                email VARCHAR(255) NOT NULL,
                "passwordHash" VARCHAR NOT NULL,
                role pos.users_role_enum NOT NULL DEFAULT 'CASHIER',
                "isActive" BOOLEAN NOT NULL DEFAULT true,
                merchant_id UUID NOT NULL,
                store_id UUID,
                "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
                "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT fk_users_merchant
                    FOREIGN KEY (merchant_id)
                    REFERENCES pos.merchants(id)
                    ON DELETE RESTRICT,
                CONSTRAINT fk_users_store
                    FOREIGN KEY (store_id)
                    REFERENCES pos.stores(id)
                    ON DELETE RESTRICT
            )
        `);

        await queryRunner.query(`
            CREATE UNIQUE INDEX "UQ_users_email"
            ON pos.users(email)
        `);

        await queryRunner.query(`
            CREATE TABLE pos.inventories (
                id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
                store_id UUID NOT NULL,
                product_id UUID NOT NULL,
                quantity INTEGER NOT NULL DEFAULT 0,
                "lowStockThreshold" INTEGER NOT NULL DEFAULT 0,
                "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
                "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT fk_inventory_store
                    FOREIGN KEY (store_id)
                    REFERENCES pos.stores(id)
                    ON DELETE RESTRICT,
                CONSTRAINT fk_inventory_product
                    FOREIGN KEY (product_id)
                    REFERENCES pos.products(id)
                    ON DELETE RESTRICT,
                CONSTRAINT uq_inventory_store_product
                    UNIQUE (store_id, product_id)
            )
        `);

        await queryRunner.query(`
            CREATE TABLE pos.sales (
                id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
                store_id UUID NOT NULL,
                "customerName" VARCHAR(150),
                "customerMobile" VARCHAR(15),
                cashier_id UUID NOT NULL,
                subtotal NUMERIC(12,2) NOT NULL,
                total NUMERIC(12,2) NOT NULL,
                status pos.sales_status_enum NOT NULL DEFAULT 'COMPLETED',
                "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
                "idempotencyKey" VARCHAR(100) NOT NULL,
                CONSTRAINT fk_sales_store
                    FOREIGN KEY (store_id)
                    REFERENCES pos.stores(id),
                CONSTRAINT fk_sales_cashier
                    FOREIGN KEY (cashier_id)
                    REFERENCES pos.users(id),
                CONSTRAINT uq_sales_store_idempotency
                    UNIQUE (store_id, "idempotencyKey")
            )
        `);

        await queryRunner.query(`
            CREATE TABLE pos.sale_items (
                id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
                sale_id UUID NOT NULL,
                product_id UUID NOT NULL,
                quantity INTEGER NOT NULL,
                "unitPrice" NUMERIC(12,2) NOT NULL,
                "lineTotal" NUMERIC(12,2) NOT NULL,
                CONSTRAINT fk_sale_items_sale
                    FOREIGN KEY (sale_id)
                    REFERENCES pos.sales(id)
                    ON DELETE CASCADE,
                CONSTRAINT fk_sale_items_product
                    FOREIGN KEY (product_id)
                    REFERENCES pos.products(id)
            )
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE IF EXISTS pos.sale_items`);
        await queryRunner.query(`DROP TABLE IF EXISTS pos.sales`);
        await queryRunner.query(`DROP TABLE IF EXISTS pos.inventories`);
        await queryRunner.query(`DROP TABLE IF EXISTS pos.users`);
        await queryRunner.query(`DROP TABLE IF EXISTS pos.products`);
        await queryRunner.query(`DROP TABLE IF EXISTS pos.stores`);
        await queryRunner.query(`DROP TABLE IF EXISTS pos.merchants`);
        await queryRunner.query(`DROP TYPE IF EXISTS pos.sales_status_enum`);
        await queryRunner.query(`DROP TYPE IF EXISTS pos.users_role_enum`);
    }
}
