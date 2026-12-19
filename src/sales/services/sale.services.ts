import {
    Injectable,
    Inject,
    NotFoundException,
    BadRequestException,
    ForbiddenException,
    ConflictException,
} from '@nestjs/common';

import { DataSource } from 'typeorm';
import { Store } from '../../stores/model/store.schema';
import { Product } from '../../products/model/product.schema';



import { PaymentService, PaymentStatus } from './payment.service';
import { CreateSaleDto } from '../dto/sale.dto';
import { Inventory } from '../../inventory/model/inventory.schema';
import { Sale, SaleStatus } from '../model/sales.schema';
import { SaleItem } from '../model/sale.item.schema';
import { User, UserRole } from '../../user/model/user.schema';

@Injectable()
export class SalesService {
    constructor(
        @Inject('PG_DATABASE_CONNECTION')
        private readonly dataSource: DataSource,
        private readonly paymentService: PaymentService,
    ) { }


    private async validateStoreAccess(
        storeId: string,
        merchantId: string,
        role: UserRole,
        assignedStoreId: string | null,
    ) {
        const store = await this.dataSource.getRepository(Store).findOne({
            where: {
                id: storeId,
                merchant: { id: merchantId },
            },
        });

        if (!store) {
            throw new NotFoundException('Store not found');
        }

        if (
            role !== UserRole.MERCHANT_ADMIN &&
            assignedStoreId !== storeId
        ) {
            throw new ForbiddenException(
                'You are not authorized to access this store',
            );
        }

        return store;
    }

    async findAll(
        storeId: string,
        merchantId: string,
        role: UserRole,
        assignedStoreId: string | null,
    ) {
        await this.validateStoreAccess(
            storeId,
            merchantId,
            role,
            assignedStoreId,
        );

        return this.dataSource.getRepository(Sale).find({
            where: {
                store: { id: storeId },
            },
            relations: {
                cashier: true,
                items: {
                    product: true,
                },
            },
            order: {
                createdAt: 'DESC',
            },
        });
    }

    async findOne(
        storeId: string,
        saleId: string,
        merchantId: string,
        role: UserRole,
        assignedStoreId: string | null,
    ) {
        await this.validateStoreAccess(
            storeId,
            merchantId,
            role,
            assignedStoreId,
        );
        const sale = await this.dataSource
            .getRepository(Sale)
            .findOne({
                where: {
                    id: saleId,
                    store: {
                        id: storeId,
                        merchant: {
                            id: merchantId,
                        },
                    },
                },
                relations: {
                    cashier: true,
                    items: {
                        product: true,
                    },
                },
            });

        if (!sale) {
            throw new NotFoundException('Sale not found');
        }

        return sale;
    }

    async create(
        storeId: string,
        merchantId: string,
        userId: string,
        role: UserRole,
        assignedStoreId: string | null,
        dto: CreateSaleDto,
    ) {
        const store = await this.validateStoreAccess(
            storeId,
            merchantId,
            role,
            assignedStoreId,
        );
        // const store = await this.dataSource.getRepository(Store).findOne({
        //     where: {
        //         id: storeId,
        //         merchant: { id: merchantId },
        //     },
        // });

        // if (!store) {
        //     throw new NotFoundException('Store not found');
        // }
        const existingSale = await this.dataSource
            .getRepository(Sale)
            .findOne({
                where: {
                    store: { id: storeId },
                    idempotencyKey: dto.idempotencyKey,
                },
                relations: {
                    items: {
                        product: true,
                    },
                },
            });

        if (existingSale) {
            return existingSale;
        }
        const productIds = [...new Set(dto.items.map(item => item.productId))];

        if (productIds.length !== dto.items.length) {
            throw new BadRequestException(
                'Duplicate products are not allowed in one sale',
            );
        }

        // Read current product prices from database.
        const products = await this.dataSource.getRepository(Product).find({
            where: productIds.map(id => ({
                id,
                merchant: { id: merchantId },
            })),
        });

        if (products.length !== productIds.length) {
            throw new NotFoundException('One or more products were not found');
        }

        const productMap = new Map(products.map(product => [product.id, product]));

        let total = 0;

        for (const item of dto.items) {
            const product = productMap.get(item.productId);

            if (!product) {
                throw new NotFoundException('Product not found');
            }

            total += Number(product.price) * item.quantity;
        }

        total = Number(total.toFixed(2));

        // const payment = await this.paymentService.processPayment(
        //     total,
        //     dto.paymentMethod,
        // );

        // if (payment.status === PaymentStatus.FAILED) {
        //     throw new BadRequestException('Payment failed');
        // }

        return this.dataSource.transaction(async manager => {
            // 1. Lock duplicate requests
            await manager.query(
                'SELECT pg_advisory_xact_lock(hashtextextended($1, 0))',
                [`${storeId}:${dto.idempotencyKey}`],
            );

            // 2. Check if sale already exists
            const existingSale = await manager.getRepository(Sale).findOne({
                where: {
                    store: { id: storeId },
                    idempotencyKey: dto.idempotencyKey,
                },
                relations: {
                    items: {
                        product: true,
                    },
                },
            });

            if (existingSale) {
                return {
                    message: 'Sale already processed',
                    sale: existingSale,
                };
            }
            const inventoryRepository = manager.getRepository(Inventory);
            const saleRepository = manager.getRepository(Sale);
            const saleItemRepository = manager.getRepository(SaleItem);

            const inventories = await inventoryRepository
                .createQueryBuilder('inventory')
                .innerJoinAndSelect('inventory.store', 'store')
                .innerJoinAndSelect('inventory.product', 'product')
                .where('store.id = :storeId', { storeId })
                .andWhere('product.id IN (:...productIds)', { productIds })
                .orderBy('product.id', 'ASC')
                .setLock('pessimistic_write')
                .getMany();

            if (inventories.length !== productIds.length) {
                throw new BadRequestException(
                    'Inventory not found for one or more products',
                );
            }

            for (const item of dto.items) {
                const inventory = inventories.find(
                    inv => inv.product?.id === item.productId,
                );

                if (!inventory || inventory.quantity < item.quantity) {
                    throw new BadRequestException(
                        `Insufficient stock for product ${item.productId}`,
                    );
                }
            }
            // 3. Process payment after stock validation
            const payment = await this.paymentService.processPayment(
                total,
                dto.paymentMethod,
                dto.idempotencyKey,
            );

            if (payment.status === PaymentStatus.FAILED) {
                throw new BadRequestException('Payment failed');
            }

            const cashier = await manager.getRepository(User).findOne({
                where: {
                    id: userId,
                    merchant: { id: merchantId },
                    isActive: true,
                },
            });

            if (!cashier) {
                throw new ForbiddenException('Cashier not found or inactive');
            }

            const sale = saleRepository.create({
                store,
                cashier,
                subtotal: total,
                total,
                status: SaleStatus.COMPLETED,
                customerName: dto.customerName ?? null,
                customerMobile: dto.customerMobile ?? null,
                idempotencyKey: dto.idempotencyKey,
            });

            const savedSale = await saleRepository.save(sale);

            for (const item of dto.items) {
                const inventory = inventories.find(
                    inv => inv.product?.id === item.productId,
                )!;

                inventory.quantity -= item.quantity;
                await inventoryRepository.save(inventory);

                const product = productMap.get(item.productId)!;

                const saleItem = saleItemRepository.create({
                    sale: savedSale,
                    product,
                    quantity: item.quantity,
                    unitPrice: Number(product.price),
                    lineTotal: Number(
                        (Number(product.price) * item.quantity).toFixed(2),
                    ),
                });

                await saleItemRepository.save(saleItem);
            }

            return {
                message: 'Sale completed successfully',
                sale: savedSale,
                payment,
            };
        });
    }
}