import { Module } from '@nestjs/common';

import { InventoryController } from './controller/inventory.controller';

import { DatabaseModule } from '../database/database.module';
import { InventoryService } from './services/inventory.service';

@Module({
  imports: [DatabaseModule],
  controllers: [InventoryController],
  providers: [InventoryService],
  exports: [InventoryService],
})
export class InventoryModule {}