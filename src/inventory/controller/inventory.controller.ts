import {
  Controller,
  Post,
  Get,
  Put,
  Body,
  Param,
  ParseUUIDPipe,
  UseGuards,
} from '@nestjs/common';



import {
  CreateInventoryDto,
  UpdateInventoryDto,
} from '../dto/inventory.dto';

import { JwtAuthGuard } from '../../auth/guard/jwt.auth.guard';
import { RolesGuard } from '../../auth/guard/roles.guard';
import { Roles } from '../../auth/decorators/roles.decorator';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { UserRole } from '../../user/model/user.schema';
import { InventoryService } from '../services/inventory.service';


@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('stores/:storeId/inventory')
export class InventoryController {
  constructor(
    private readonly inventoryService: InventoryService,
  ) {}

  @Post()
  @Roles(UserRole.MERCHANT_ADMIN, UserRole.STORE_MANAGER)
  create(
    @Param('storeId', ParseUUIDPipe) storeId: string,
    @Body() dto: CreateInventoryDto,
    @CurrentUser() user: any,
  ) {
    return this.inventoryService.create(
      storeId,
      user.merchantId,
      dto,
    );
  }

  @Get()
  @Roles(
    UserRole.MERCHANT_ADMIN,
    UserRole.STORE_MANAGER,
    UserRole.CASHIER,
  )
  findAll(
    @Param('storeId', ParseUUIDPipe) storeId: string,
    @CurrentUser() user: any,
  ) {
    return this.inventoryService.findAll(
      storeId,
      user.merchantId,
    );
  }

  @Get(':productId')
  @Roles(
    UserRole.MERCHANT_ADMIN,
    UserRole.STORE_MANAGER,
    UserRole.CASHIER,
  )
  findOne(
    @Param('storeId', ParseUUIDPipe) storeId: string,
    @Param('productId', ParseUUIDPipe) productId: string,
    @CurrentUser() user: any,
  ) {
    return this.inventoryService.findOne(
      storeId,
      productId,
      user.merchantId,
    );
  }

  @Put(':productId')
  @Roles(UserRole.MERCHANT_ADMIN, UserRole.STORE_MANAGER)
  update(
    @Param('storeId', ParseUUIDPipe) storeId: string,
    @Param('productId', ParseUUIDPipe) productId: string,
    @Body() dto: UpdateInventoryDto,
    @CurrentUser() user: any,
  ) {
    return this.inventoryService.update(
      storeId,
      productId,
      user.merchantId,
      dto,
    );
  }
}