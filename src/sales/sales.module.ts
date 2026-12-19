import { Module } from '@nestjs/common';


import { PaymentService } from './services/payment.service';
import { DatabaseModule } from '../database/database.module';
import { SalesController } from './controller/sale.controller';
import { SalesService } from './services/sale.services';

@Module({
  imports: [DatabaseModule],
  controllers: [SalesController],
  providers: [SalesService, PaymentService],
})
export class SalesModule {}