
import {
    Controller,
    Post,
    Get,
    Put,
    Delete,
    Body,
    Param,
    ParseUUIDPipe,
} from '@nestjs/common';
import { UseGuards } from '@nestjs/common';

import { StoresService } from '../services/store.services';
import { CreateStoreDto, UpdateStoreDto } from '../dto/store.dto';
import { JwtAuthGuard } from '../../auth/guard/jwt.auth.guard';


@Controller('merchants/:merchantId/stores')
export class StoresController {
    constructor(
        private readonly storesService: StoresService,
    ) { }

    @Post()
    create(
        @Param('merchantId', ParseUUIDPipe) merchantId: string,
        @Body() dto: CreateStoreDto,
    ) {
        return this.storesService.create(merchantId, dto);
    }

    @UseGuards(JwtAuthGuard)
    @Get()
    findAll(
        @Param('merchantId', ParseUUIDPipe) merchantId: string,
    ) {
        return this.storesService.findAll(merchantId);
    }

    @Get(':storeId')
    findOne(
        @Param('merchantId', ParseUUIDPipe) merchantId: string,
        @Param('storeId', ParseUUIDPipe) storeId: string,
    ) {
        return this.storesService.findOne(merchantId, storeId);
    }

    @Put(':storeId')
    update(
        @Param('merchantId', ParseUUIDPipe) merchantId: string,
        @Param('storeId', ParseUUIDPipe) storeId: string,
        @Body() dto: UpdateStoreDto,
    ) {
        return this.storesService.update(
            merchantId,
            storeId,
            dto,
        );
    }

    @Delete(':storeId')
    remove(
        @Param('merchantId', ParseUUIDPipe) merchantId: string,
        @Param('storeId', ParseUUIDPipe) storeId: string,
    ) {
        return this.storesService.remove(merchantId, storeId);
    }
}
