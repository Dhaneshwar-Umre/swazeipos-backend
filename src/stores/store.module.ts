
import { Module } from '@nestjs/common';

import { DatabaseModule } from '../database/database.module';
import { StoresController } from '../stores/controller/store.controller'
import { StoresService } from '../stores/services/store.services';
import { MerchantsModule } from '../merchant/merchant.module';

@Module({
    imports: [DatabaseModule, MerchantsModule],
    controllers: [StoresController],
    providers: [StoresService],
    exports: [StoresService],
})
export class StoresModule { }
