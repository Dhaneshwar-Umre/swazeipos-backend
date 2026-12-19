import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { DatabaseModule } from './database/database.module';
import { MerchantsModule } from './merchant/merchant.module';
import { StoresModule } from './stores/store.module';
import { UsersModule } from './user/user.module';
import { AuthModule } from './auth/auth.module';
import { ProductsModule } from './products/product.module';
import { InventoryModule } from './inventory/inventory.module';
import { SalesModule } from './sales/sales.module';

@Module({
  imports: [DatabaseModule,
    MerchantsModule,
    StoresModule,
    UsersModule,
    AuthModule,
    ProductsModule,
    InventoryModule,
    SalesModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule { }
