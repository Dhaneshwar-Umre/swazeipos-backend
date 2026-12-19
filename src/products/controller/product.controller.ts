
import {
  Controller,
  Post,
  Get,
  Put,
  Delete,
  Body,
  Param,
  ParseUUIDPipe,
  UseGuards,
  ForbiddenException,
} from '@nestjs/common';


import {
  CreateProductDto,
  UpdateProductDto,
} from '../dto/product.dto';

import { JwtAuthGuard } from '../../auth/guard/jwt.auth.guard';
import { RolesGuard } from '../../auth/guard/roles.guard';

import { Roles } from '../../auth/decorators/roles.decorator';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { UserRole } from '../../user/model/user.schema';
import { ProductService } from '../services/product.service';



@UseGuards(JwtAuthGuard)
// @Roles(UserRole.MERCHANT_ADMIN)
@Controller('merchants/:merchantId/products')
export class ProductController {
  constructor(
    private readonly productsService: ProductService,
  ) {}

  // Tenant validation
  private validateMerchantAccess(
    merchantId: string,
    user: any,
  ) {
    if (merchantId !== user.merchantId) {
      throw new ForbiddenException(
        'You cannot access another merchant',
      );
    }
  }

  // Create Product
  @Post()
  create(
    @Param('merchantId', ParseUUIDPipe) merchantId: string,
    @Body() dto: CreateProductDto,
    @CurrentUser() user: any,
  ) {
    this.validateMerchantAccess(merchantId, user);

    return this.productsService.create(merchantId, dto);
  }

  // Get All Products
  @Get()
  findAll(
    @Param('merchantId', ParseUUIDPipe) merchantId: string,
    @CurrentUser() user: any,
  ) {
    this.validateMerchantAccess(merchantId, user);

    return this.productsService.findAll(merchantId);
  }

  // Get Single Product
  @Get(':productId')
  findOne(
    @Param('merchantId', ParseUUIDPipe) merchantId: string,
    @Param('productId', ParseUUIDPipe) productId: string,
    @CurrentUser() user: any,
  ) {
    this.validateMerchantAccess(merchantId, user);

    return this.productsService.findOne(merchantId, productId);
  }

  // Update Product
  @Put(':productId')
  update(
    @Param('merchantId', ParseUUIDPipe) merchantId: string,
    @Param('productId', ParseUUIDPipe) productId: string,
    @Body() dto: UpdateProductDto,
    @CurrentUser() user: any,
  ) {
    this.validateMerchantAccess(merchantId, user);

    return this.productsService.update(
      merchantId,
      productId,
      dto,
    );
  }

  // Delete Product
  @Delete(':productId')
  remove(
    @Param('merchantId', ParseUUIDPipe) merchantId: string,
    @Param('productId', ParseUUIDPipe) productId: string,
    @CurrentUser() user: any,
  ) {
    this.validateMerchantAccess(merchantId, user);

    return this.productsService.remove(
      merchantId,
      productId,
    );
  }
}
