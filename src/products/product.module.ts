
import { Module } from '@nestjs/common';


import { DatabaseModule } from '../database/database.module';
import { ProductService } from './services/product.service';
import { ProductController } from './controller/product.controller';
import { RedisModule } from '../helper/redis/redis.module';

@Module({
  imports: [DatabaseModule,RedisModule],
  controllers: [ProductController],
  providers: [ProductService],
  exports: [ProductService],
})
export class ProductsModule {}
