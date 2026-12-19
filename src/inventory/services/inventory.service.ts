import {
    Injectable,
    Inject,
    NotFoundException,
    BadRequestException,
    ConflictException,
} from '@nestjs/common';

import { DataSource } from 'typeorm';


import { Store } from '../../stores/model/store.schema';
import { Product } from '../../products/model/product.schema';

import {
    CreateInventoryDto,
    UpdateInventoryDto,
} from '../dto/inventory.dto';
import { Inventory } from '../model/inventory.schema';

@Injectable()
export class InventoryService {
    private inventoryRepository;
    private storeRepository;
    private productRepository;

    constructor(
        @Inject('PG_DATABASE_CONNECTION')
        private readonly dataSource: DataSource,
    ) {
        this.inventoryRepository =
            this.dataSource.getRepository(Inventory);

        this.storeRepository =
            this.dataSource.getRepository(Store);

        this.productRepository =
            this.dataSource.getRepository(Product);
    }

    async create(storeId: string, merchantId: string, dto: CreateInventoryDto) {
        const store = await this.storeRepository.findOne({
            where: {
                id: storeId,
                merchant: { id: merchantId },
            },
            relations: {merchant:true}
        });

        if (!store) {
            throw new NotFoundException('Store not found');
        }

        const product = await this.productRepository.findOne({
            where: {
                id: dto.productId,
                merchant: { id: merchantId },
            },
            relations: { merchant: true }
        });

        if (!product) {
            throw new NotFoundException('Product not found');
        }

        const existing = await this.inventoryRepository.findOne({
            where: {
                store: { id: storeId },
                product: { id: dto.productId },
            },
        });

        if (existing) {
            throw new ConflictException(
                'Inventory already exists for this product and store',
            );
        }

        const inventory = this.inventoryRepository.create({
            store,
            product,
            quantity: dto.quantity,
            lowStockThreshold: dto.lowStockThreshold ?? 0,
        });

        return this.inventoryRepository.save(inventory);
    }

    async findAll(storeId: string, merchantId: string) {
        const store = await this.storeRepository.findOne({
            where: {
                id: storeId,
                merchant: { id: merchantId },
            },
        });

        if (!store) {
            throw new NotFoundException('Store not found');
        }

        return this.inventoryRepository.find({
            where: {
                store: { id: storeId },
            },
            relations: { store: true, product: true },
            order: { createdAt: 'DESC' },
        });
    }

    async findOne(
        storeId: string,
        productId: string,
        merchantId: string,
    ) {
        const store = await this.storeRepository.findOne({
            where: {
                id: storeId,
                merchant: { id: merchantId },
            },
        });

        if (!store) {
            throw new NotFoundException('Store not found');
        }

        const inventory = await this.inventoryRepository.findOne({
            where: {
                store: { id: storeId },
                product: { id: productId },
            },
            relations: { store: true, product: true }
        });

        if (!inventory) {
            throw new NotFoundException('Inventory not found');
        }

        return inventory;
    }

    async update(
        storeId: string,
        productId: string,
        merchantId: string,
        dto: UpdateInventoryDto,
    ) {
        const inventory = await this.findOne(
            storeId,
            productId,
            merchantId,
        );

        if (dto.quantity !== undefined) {
            inventory.quantity = dto.quantity;
        }

        if (dto.lowStockThreshold !== undefined) {
            inventory.lowStockThreshold = dto.lowStockThreshold;
        }

        return this.inventoryRepository.save(inventory);
    }
}