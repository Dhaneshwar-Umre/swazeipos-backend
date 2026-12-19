import { Module } from '@nestjs/common';

import { DatabaseModule } from '../database/database.module';
import { MerchantsController } from '../merchant/controller/merchant.controller';
import { MerchantsService } from '../merchant/service/merchant.service';

@Module({
  imports: [DatabaseModule],
  controllers: [MerchantsController],
  providers: [MerchantsService],
  exports: [MerchantsService],
})
export class MerchantsModule {}