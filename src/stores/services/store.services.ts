
import {
  Injectable,
  Inject,
  NotFoundException,
} from '@nestjs/common';

import { DataSource, Repository } from 'typeorm';
import { Store } from '../model/store.schema';
import { Merchant } from '../../merchant/model/merchant.schema';

import { CreateStoreDto ,UpdateStoreDto} from '../dto/store.dto';


@Injectable()
export class StoresService {
  private storeRepository: Repository<Store>;
  private merchantRepository: Repository<Merchant>;

  constructor(
    @Inject('PG_DATABASE_CONNECTION')
    private readonly dataSource: DataSource,
  ) {
    this.storeRepository = this.dataSource.getRepository(Store);
    this.merchantRepository =
      this.dataSource.getRepository(Merchant);
  }

  async create(merchantId: string, dto: CreateStoreDto) {
    const merchant = await this.merchantRepository.findOne({
      where: { id: merchantId },
    });

    if (!merchant) {
      throw new NotFoundException('Merchant not found');
    }

    const store = this.storeRepository.create({
      ...dto,
      merchant,
    });

    return await this.storeRepository.save(store);
  }

   async findAll(merchantId: string) {
    return this.storeRepository.find({
      where: {
        merchant: {
          id: merchantId,
        },
      },
      relations: {
        merchant: true,
      },
      order: {
        createdAt: 'DESC',
      },
    });
  }

  async findOne(merchantId: string, storeId: string) {
    const store = await this.storeRepository.findOne({
      where: {
        id: storeId,
        merchant: { id: merchantId },
      },
    });

    if (!store) {
      throw new NotFoundException('Store not found');
    }

    return store;
  }

  async update(
    merchantId: string,
    storeId: string,
    dto: UpdateStoreDto,
  ) {
    const store = await this.findOne(merchantId, storeId);

    Object.assign(store, dto);

    return await this.storeRepository.save(store);
  }

  async remove(merchantId: string, storeId: string) {
    const store = await this.findOne(merchantId, storeId);

    await this.storeRepository.remove(store);

    return {
      message: 'Store deleted successfully',
    };
  }
}
