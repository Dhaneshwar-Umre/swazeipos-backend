
import {
    Injectable,
    Inject,
    NotFoundException,
    ConflictException,
    BadRequestException,
} from '@nestjs/common';

import { DataSource, Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';


import { Merchant } from '../../merchant/model/merchant.schema';
import { Store } from '../../stores/model/store.schema';
import { CreateUserDto, UpdateUserDto } from '../dto/user.dto';
import { User, UserRole } from '../model/user.schema';



@Injectable()
export class UsersService {
    private userRepository: Repository<User>;
    private merchantRepository: Repository<Merchant>;
    private storeRepository: Repository<Store>;

    constructor(
        @Inject('PG_DATABASE_CONNECTION')
        private readonly dataSource: DataSource,
    ) {
        this.userRepository = this.dataSource.getRepository(User);
        this.merchantRepository = this.dataSource.getRepository(Merchant);
        this.storeRepository = this.dataSource.getRepository(Store);
    }

    async create(merchantId: string, dto: CreateUserDto) {
        // Check merchant
        const merchant = await this.merchantRepository.findOne({
            where: { id: merchantId },
        });

        if (!merchant) {
            throw new NotFoundException('Merchant not found');
        }

        // Check duplicate email
        const existingUser = await this.userRepository.findOne({
            where: { email: dto.email },
        });

        if (existingUser) {
            throw new ConflictException('Email already registered');
        }

        // Check store if provided
        let store: Store | null = null;

        if (dto.storeId) {
            store = await this.storeRepository.findOne({
                where: {
                    id: dto.storeId,
                    merchant: { id: merchantId },
                },
            });

            if (!store) {
                throw new BadRequestException(
                    'Store does not belong to this merchant',
                );
            }
        }

        const passwordHash = await bcrypt.hash(dto.password, 10);

        const user = this.userRepository.create({
            name: dto.name,
            email: dto.email.toLowerCase(),
            passwordHash,
            role: dto.role ?? UserRole.CASHIER,
            merchant,
            store,
        });

        const savedUser = await this.userRepository.save(user);

        const { passwordHash: _, ...result } = savedUser;

        return result;
    }

    async findAll(merchantId: string) {
        return this.userRepository.find({
            where: {
                merchant: { id: merchantId },
            },
            relations: {
                merchant: true,
                store: true,
            },
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                isActive: true,
                createdAt: true,
                updatedAt: true,
            },
        });
    }

    async findOne(merchantId: string, userId: string) {
        const user = await this.userRepository.findOne({
            where: {
                id: userId,
                merchant: { id: merchantId },
            },
            relations: {
                merchant: true,
                store: true,
            },
        });

        if (!user) {
            throw new NotFoundException('User not found');
        }

        return user;
    }

    async update(
        merchantId: string,
        userId: string,
        dto: UpdateUserDto,
    ) {
        const user = await this.findOne(merchantId, userId);

        if (dto.email && dto.email.toLowerCase() !== user.email.toLowerCase()) {
            const existingUser = await this.userRepository.findOne({
                where: { email: dto.email.toLowerCase() },
            });

            if (existingUser) {
                throw new ConflictException('Email already registered');
            }

            user.email = dto.email.toLowerCase();
        }

        if (dto.storeId !== undefined) {
            if (dto.storeId === null) {
                user.store = null;
            } else {
                const store = await this.storeRepository.findOne({
                    where: {
                        id: dto.storeId,
                        merchant: { id: merchantId },
                    },
                });

                if (!store) {
                    throw new BadRequestException(
                        'Store does not belong to this merchant',
                    );
                }

                user.store = store;
            }
        }

        if (dto.name !== undefined) user.name = dto.name;
        if (dto.role !== undefined) user.role = dto.role;
        if (dto.isActive !== undefined) user.isActive = dto.isActive;

        const updatedUser = await this.userRepository.save(user);

        const { passwordHash: _, ...result } = updatedUser;

        return result;
    }

    async remove(merchantId: string, userId: string) {
        const user = await this.findOne(merchantId, userId);

        // Soft-disable the user instead of permanently deleting them.
        user.isActive = false;

        await this.userRepository.save(user);

        return {
            message: 'User deactivated successfully',
        };
    }
}
