import { Test, TestingModule } from '@nestjs/testing';
import { SalesService } from './sale.services';
import { PaymentService } from './payment.service';
import { UserRole } from '../../user/model/user.schema';

describe('SalesService', () => {
    let service: SalesService;

    const mockDataSource = {
        getRepository: jest.fn(),
        transaction: jest.fn(),
    };

    const mockPaymentService = {
        processPayment: jest.fn(),
    };

    beforeEach(async () => {
        jest.clearAllMocks();

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                SalesService,
                {
                    provide: 'PG_DATABASE_CONNECTION',
                    useValue: mockDataSource,
                },
                {
                    provide: PaymentService,
                    useValue: mockPaymentService,
                },
            ],
        }).compile();

        service = module.get<SalesService>(SalesService);
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });
    it('should reject cashier accessing another store', async () => {
        const store = {
            id: 'store-2',
            merchant: { id: 'merchant-1' },
        };

        mockDataSource.getRepository.mockImplementation((entity) => {
            if (entity.name === 'Store') {
                return {
                    findOne: jest.fn().mockResolvedValue({
                        id: 'store-1',
                    }),
                };
            }

            if (entity.name === 'Sale') {
                return {
                    findOne: jest.fn().mockResolvedValue(null),
                };
            }

            if (entity.name === 'Product') {
                return {
                    find: jest.fn().mockResolvedValue([
                        {
                            id: 'product-1',
                            price: '100.00',
                        },
                    ]),
                };
            }

            return {};
        });

        await expect(
            (service as any).validateStoreAccess(
                'store-2',
                'merchant-1',
                'CASHIER',
                'store-1',
            ),
        ).rejects.toThrow('You are not authorized to access this store');
    });
    it('should reject sale when inventory is insufficient', async () => {
        const inventories = [
            {
                product: { id: 'product-1' },
                quantity: 2,
            },
        ];

        const mockQueryBuilder = {
            innerJoinAndSelect: jest.fn().mockReturnThis(),
            where: jest.fn().mockReturnThis(),
            andWhere: jest.fn().mockReturnThis(),
            orderBy: jest.fn().mockReturnThis(),
            setLock: jest.fn().mockReturnThis(),
            getMany: jest.fn().mockResolvedValue(inventories),
        };

        const mockManager = {
            query: jest.fn(),
            getRepository: jest.fn((entity) => {
                if (entity.name === 'Sale') {
                    return {
                        findOne: jest.fn().mockResolvedValue(null),
                    };
                }

                if (entity.name === 'Inventory') {
                    return {
                        createQueryBuilder: jest.fn().mockReturnValue(mockQueryBuilder),
                    };
                }

                return {};
            }),
        };

        mockDataSource.getRepository.mockImplementation((entity) => {
            if (entity.name === 'Store') {
                return {
                    findOne: jest.fn().mockResolvedValue({
                        id: 'store-1',
                    }),
                };
            }

            if (entity.name === 'Sale') {
                return {
                    findOne: jest.fn().mockResolvedValue(null),
                };
            }

            if (entity.name === 'Product') {
                return {
                    find: jest.fn().mockResolvedValue([
                        {
                            id: 'product-1',
                            price: '100.00',
                        },
                    ]),
                };
            }

            return {};
        });

        mockDataSource.transaction.mockImplementation(async (callback) => {
            return callback(mockManager);
        });

        await expect(
            service.create(
                'store-1',
                'merchant-1',
                'user-1',
                UserRole.MERCHANT_ADMIN,
                null,
                {
                    items: [{ productId: 'product-1', quantity: 5 }],
                    paymentMethod: 'CASH',
                    idempotencyKey: 'STOCK-TEST-001',
                } as any,
            ),
        ).rejects.toThrow('Insufficient stock');

        expect(mockPaymentService.processPayment).not.toHaveBeenCalled();
    });

    it('should reject sale when payment fails', async () => {
        mockPaymentService.processPayment.mockResolvedValue({
            status: 'FAILED',
            transactionId: 'TXN-FAILED-001',
        });

        // We will configure the transaction mocks in the next step.
    });
    it('should return existing sale for duplicate request', async () => {
        const existingSale = {
            id: 'sale-1',
            total: '500.00',
            status: 'COMPLETED',
        };

        mockDataSource.getRepository.mockImplementation((entity) => {
            if (entity.name === 'Store') {
                return {
                    findOne: jest.fn().mockResolvedValue({
                        id: 'store-1',
                    }),
                };
            }

            if (entity.name === 'Sale') {
                return {
                    findOne: jest.fn().mockResolvedValue(existingSale),
                };
            }

            return {};
        });

        const result = await service.create(
            'store-1',
            'merchant-1',
            'user-1',
            UserRole.MERCHANT_ADMIN,
            null,
            {
                items: [{ productId: 'product-1', quantity: 1 }],
                paymentMethod: 'CASH',
                idempotencyKey: 'DUPLICATE-TEST-001',
            } as any,
        );

        expect(result).toEqual(existingSale);
        expect(mockDataSource.transaction).not.toHaveBeenCalled();
    });

    it('should reject access to another merchant store', async () => {
        mockDataSource.getRepository.mockImplementation((entity) => {
            if (entity.name === 'Store') {
                return {
                    findOne: jest.fn().mockResolvedValue(null),
                };
            }
            return {};
        });

        await expect(
            service.create(
                'foreign-store-id',
                'merchant-1',
                'user-1',
                UserRole.MERCHANT_ADMIN,
                null,
                {
                    items: [{ productId: 'product-1', quantity: 1 }],
                    paymentMethod: 'CASH',
                    idempotencyKey: 'TENANT-TEST-001',
                } as any,
            ),
        ).rejects.toThrow('Store not found');

        expect(mockDataSource.transaction).not.toHaveBeenCalled();
    });
    it('should reject sale when payment fails', async () => {
        mockPaymentService.processPayment.mockResolvedValue({
            status: 'FAILED',
            transactionId: 'TXN-FAILED-001',
        });

        const existingSale = null;

        mockDataSource.getRepository.mockImplementation((entity) => {
            if (entity.name === 'Store') {
                return {
                    findOne: jest.fn().mockResolvedValue({ id: 'store-1' }),
                };
            }

            if (entity.name === 'Sale') {
                return {
                    findOne: jest.fn().mockResolvedValue(existingSale),
                };
            }

            if (entity.name === 'Product') {
                return {
                    find: jest.fn().mockResolvedValue([
                        { id: 'product-1', price: '100.00' },
                    ]),
                };
            }

            return {};
        });

        // Transaction mock will be completed based on your create() implementation.
    });
    it('should reject sale when payment fails', async () => {
        mockPaymentService.processPayment.mockResolvedValue({
            status: 'FAILED',
            transactionId: 'TXN-FAILED-001',
        });

        const inventories = [
            {
                product: { id: 'product-1' },
                quantity: 10,
            },
        ];

        const mockQueryBuilder = {
            innerJoinAndSelect: jest.fn().mockReturnThis(),
            where: jest.fn().mockReturnThis(),
            andWhere: jest.fn().mockReturnThis(),
            orderBy: jest.fn().mockReturnThis(),
            setLock: jest.fn().mockReturnThis(),
            getMany: jest.fn().mockResolvedValue(inventories),
        };

        const mockManager = {
            query: jest.fn(),
            getRepository: jest.fn((entity) => {
                if (entity.name === 'Sale') {
                    return {
                        findOne: jest.fn().mockResolvedValue(null),
                        create: jest.fn(),
                        save: jest.fn(),
                    };
                }

                if (entity.name === 'Inventory') {
                    return {
                        createQueryBuilder: jest.fn().mockReturnValue(mockQueryBuilder),
                        save: jest.fn(),
                    };
                }

                if (entity.name === 'User') {
                    return {
                        findOne: jest.fn().mockResolvedValue({
                            id: 'user-1',
                        }),
                    };
                }

                if (entity.name === 'SaleItem') {
                    return {
                        create: jest.fn(),
                        save: jest.fn(),
                    };
                }

                return {};
            }),
        };

        mockDataSource.getRepository.mockImplementation((entity) => {
            if (entity.name === 'Store') {
                return {
                    findOne: jest.fn().mockResolvedValue({ id: 'store-1' }),
                };
            }

            if (entity.name === 'Sale') {
                return {
                    findOne: jest.fn().mockResolvedValue(null),
                };
            }

            if (entity.name === 'Product') {
                return {
                    find: jest.fn().mockResolvedValue([
                        { id: 'product-1', price: '100.00' },
                    ]),
                };
            }

            return {};
        });

        mockDataSource.transaction.mockImplementation(async (callback) => {
            return callback(mockManager);
        });

        await expect(
            service.create(
                'store-1',
                'merchant-1',
                'user-1',
                UserRole.MERCHANT_ADMIN,
                null,
                {
                    items: [{ productId: 'product-1', quantity: 2 }],
                    paymentMethod: 'CASH',
                    idempotencyKey: 'PAYMENT-FAIL-001',
                } as any,
            ),
        ).rejects.toThrow('Payment failed');

        expect(mockPaymentService.processPayment).toHaveBeenCalled();
    });
    it('should create sale successfully and reduce inventory', async () => {
        mockPaymentService.processPayment.mockResolvedValue({
            status: 'SUCCESS',
            transactionId: 'TXN-SUCCESS-001',
        });

        const inventory = {
            product: { id: 'product-1' },
            quantity: 10,
        };

        const savedSale = { id: 'sale-1' };

        const mockQueryBuilder = {
            innerJoinAndSelect: jest.fn().mockReturnThis(),
            where: jest.fn().mockReturnThis(),
            andWhere: jest.fn().mockReturnThis(),
            orderBy: jest.fn().mockReturnThis(),
            setLock: jest.fn().mockReturnThis(),
            getMany: jest.fn().mockResolvedValue([inventory]),
        };

        const mockSaleRepository = {
            findOne: jest.fn().mockResolvedValue(null),
            create: jest.fn().mockReturnValue({}),
            save: jest.fn().mockResolvedValue(savedSale),
        };

        const mockInventoryRepository = {
            createQueryBuilder: jest.fn().mockReturnValue(mockQueryBuilder),
            save: jest.fn().mockResolvedValue(inventory),
        };

        const mockSaleItemRepository = {
            create: jest.fn().mockImplementation((data) => data),
            save: jest.fn().mockResolvedValue({}),
        };

        const mockManager = {
            query: jest.fn(),
            getRepository: jest.fn((entity) => {
                if (entity.name === 'Sale') return mockSaleRepository;
                if (entity.name === 'Inventory') return mockInventoryRepository;
                if (entity.name === 'SaleItem') return mockSaleItemRepository;
                if (entity.name === 'User') {
                    return {
                        findOne: jest.fn().mockResolvedValue({ id: 'user-1' }),
                    };
                }
                return {};
            }),
        };

        mockDataSource.getRepository.mockImplementation((entity) => {
            if (entity.name === 'Store') {
                return {
                    findOne: jest.fn().mockResolvedValue({ id: 'store-1' }),
                };
            }
            if (entity.name === 'Sale') {
                return {
                    findOne: jest.fn().mockResolvedValue(null),
                };
            }
            if (entity.name === 'Product') {
                return {
                    find: jest.fn().mockResolvedValue([
                        { id: 'product-1', price: '100.00' },
                    ]),
                };
            }
            return {};
        });

        mockDataSource.transaction.mockImplementation(async (callback) => {
            return callback(mockManager);
        });

        const result:any = await service.create(
            'store-1',
            'merchant-1',
            'user-1',
            UserRole.MERCHANT_ADMIN,
            null,
            {
                items: [{ productId: 'product-1', quantity: 2 }],
                paymentMethod: 'CASH',
                idempotencyKey: 'SUCCESS-TEST-001',
            } as any,
        );

        expect(result.sale).toEqual(savedSale);
        expect(result.payment.status).toBe('SUCCESS');
        expect(inventory.quantity).toBe(8);
        expect(mockInventoryRepository.save).toHaveBeenCalled();
        expect(mockSaleItemRepository.save).toHaveBeenCalled();
    });
});