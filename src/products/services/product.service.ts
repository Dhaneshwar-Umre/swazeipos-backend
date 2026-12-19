
import {
    Injectable,
    Inject,
    NotFoundException,
    ConflictException,
} from '@nestjs/common';

import { DataSource, Repository } from 'typeorm';

import { Product } from '../model/product.schema';

import {
    CreateProductDto,
    UpdateProductDto,
} from '../dto/product.dto';
import { Merchant } from '../../merchant/model/merchant.schema';
import { RedisService } from '../../helper/redis/redis.service';

@Injectable()
export class ProductService {
    private productRepository: Repository<Product>;
    private merchantRepository: Repository<Merchant>;

    constructor(
        @Inject('PG_DATABASE_CONNECTION')
        private readonly dataSource: DataSource,
        private readonly redisService: RedisService,
    ) {
        this.productRepository =
            this.dataSource.getRepository(Product);

        this.merchantRepository =
            this.dataSource.getRepository(Merchant);
    }

    // Create Product
    async create(merchantId: string, dto: CreateProductDto) {
        const merchant = await this.merchantRepository.findOne({
            where: { id: merchantId },
        });

        if (!merchant) {
            throw new NotFoundException('Merchant not found');
        }

        const existingProduct = await this.productRepository.findOne({
            where: {
                sku: dto.sku,
                merchant: { id: merchantId },
            },
        });

        if (existingProduct) {
            throw new ConflictException('SKU already exists');
        }

        const product = this.productRepository.create({
            ...dto,
            price: dto.price.toFixed(2),
            merchant,
        });
        await this.redisService.del(`products:${merchantId}`);
        return this.productRepository.save(product);
    }

    // Get All Products
    async findAll(merchantId: string) {
        const cacheKey = `products:${merchantId}`;

        // 1. Check Redis cache
        const cachedProducts = await this.redisService.get(cacheKey);

        if (cachedProducts) {
            return JSON.parse(cachedProducts);
        }

        // 2. Fetch from PostgreSQL
        const products = await this.productRepository.find({
            where: {
                merchant: { id: merchantId },
                isActive: true,
            },
            order: {
                createdAt: 'DESC',
            },
        });

        // 3. Store in Redis for 60 seconds
        await this.redisService.set(
            cacheKey,
            JSON.stringify(products),
            60,
        );

        return products;
    }

    // Get Single Product
    async findOne(merchantId: string, productId: string) {
        const product = await this.productRepository.findOne({
            where: {
                id: productId,
                merchant: { id: merchantId },
            },
        });

        if (!product) {
            throw new NotFoundException('Product not found');
        }

        return product;
    }

    // Update Product
    async update(
        merchantId: string,
        productId: string,
        dto: UpdateProductDto,
    ) {
        const product = await this.findOne(merchantId, productId);

        if (dto.sku && dto.sku !== product.sku) {
            const existingProduct = await this.productRepository.findOne({
                where: {
                    sku: dto.sku,
                    merchant: { id: merchantId },
                },
            });

            if (existingProduct) {
                throw new ConflictException('SKU already exists');
            }
        }

        Object.assign(product, dto);
        await this.redisService.del(`products:${merchantId}`);
        return this.productRepository.save(product);
    }

    // Delete Product (Soft Deactivation)
    async remove(merchantId: string, productId: string) {
        const product = await this.findOne(merchantId, productId);

        product.isActive = false;

        await this.productRepository.save(product);
        await this.redisService.del(`products:${merchantId}`);
        return {
            message: 'Product deactivated successfully',
        };
    }
}
