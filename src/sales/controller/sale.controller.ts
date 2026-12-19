import {
    Controller,
    Get,
    Post,
    Body,
    Param,
    ParseUUIDPipe,
    UseGuards,
} from '@nestjs/common';


import { JwtAuthGuard } from '../../auth/guard/jwt.auth.guard';
import { RolesGuard } from '../../auth/guard/roles.guard';
import { Roles } from '../../auth/decorators/roles.decorator';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { SalesService } from '../services/sale.services';
import { UserRole } from '../../user/model/user.schema';
import { CreateSaleDto } from '../dto/sale.dto';


@Controller('stores/:storeId/sales')
@UseGuards(JwtAuthGuard, RolesGuard)
export class SalesController {
    constructor(private readonly salesService: SalesService) { }

    @Post()
    @Roles(
        UserRole.MERCHANT_ADMIN,
        UserRole.STORE_MANAGER,
        UserRole.CASHIER,
    )
    create(
        @Param('storeId', ParseUUIDPipe) storeId: string,
        @Body() dto: CreateSaleDto,
        @CurrentUser() user: any,
    ) {
        return this.salesService.create(
            storeId,
            user.merchantId,
            user.userId,
            user.role,
            user.storeId,
            dto,
        );
    }

    @Get()
    findAll(
        @Param('storeId', ParseUUIDPipe) storeId: string,
        @CurrentUser() user: any,
    ) {
        return this.salesService.findAll(
            storeId,
            user.merchantId,
            user.role,
            user.storeId,
        );
    }

    @Get(':saleId')
    findOne(
        @Param('storeId', ParseUUIDPipe) storeId: string,
        @Param('saleId', ParseUUIDPipe) saleId: string,
        @CurrentUser() user: any,
    ) {
        return this.salesService.findOne(
            storeId,
            saleId,
            user.merchantId,
            user.role,
            user.storeId,
        );
    }
}