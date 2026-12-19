
import {
  Injectable,
  Inject,
  NotFoundException,
} from '@nestjs/common';

import { DataSource } from 'typeorm';
import { Merchant } from '../model/merchant.schema';
import { CreateMerchantDto } from '../dto/merchant.dto';
import { UpdateMerchantDto } from '../dto/merchant.dto';

@Injectable()
export class MerchantsService {
  private merchantRepository;

  constructor(
    @Inject('PG_DATABASE_CONNECTION')
    private readonly dataSource: DataSource,
  ) {
    this.merchantRepository =
      this.dataSource.getRepository(Merchant);
  }

  async create(dto: CreateMerchantDto) {
    const merchant = this.merchantRepository.create(dto);

    return await this.merchantRepository.save(merchant);
  }

  async findAll() {
    return await this.merchantRepository.find();
  }

  async findOne(id: string) {
    const merchant = await this.merchantRepository.findOne({
      where: { id },
    });

    if (!merchant) {
      throw new NotFoundException('Merchant not found');
    }

    return merchant;
  }

  async update(id: string, dto: UpdateMerchantDto) {
    const merchant = await this.findOne(id);

    Object.assign(merchant, dto);

    return await this.merchantRepository.save(merchant);
  }

  async remove(id: string) {
    const merchant = await this.findOne(id);

    await this.merchantRepository.remove(merchant);

    return {
      message: 'Merchant deleted successfully',
    };
  }
}
