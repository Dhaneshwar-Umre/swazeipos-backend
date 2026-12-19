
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
import { UsersService } from '../services/user.services';
import { CreateUserDto, UpdateUserDto } from '../dto/user.dto';
import { JwtAuthGuard } from '../../auth/guard/jwt.auth.guard';
import { RolesGuard } from '../../auth/guard/roles.guard';
import { Roles } from '../../auth/decorators/roles.decorator';
import { UserRole } from '../model/user.schema';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';


@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.MERCHANT_ADMIN)
@Controller('merchants/:merchantId/users')
export class UsersController {


    constructor(
        private readonly usersService: UsersService,
    ) { } private validateMerchantAccess(
        merchantId: string,
        user: any,
    ) {
        if (merchantId !== user.merchantId) {
            throw new ForbiddenException(
                'You cannot access another merchant',
            );
        }
    }

    @Post()
    create(
        @Param('merchantId', ParseUUIDPipe) merchantId: string,
        @Body() dto: CreateUserDto,
    ) {
        return this.usersService.create(merchantId, dto);
    }

    @Get()
    findAll(
        @Param('merchantId', ParseUUIDPipe) merchantId: string,
        @CurrentUser() user: any,
    ) {
        this.validateMerchantAccess(merchantId, user);
        return this.usersService.findAll(merchantId);
    }

    @Get(':userId')
    findOne(
        @Param('merchantId', ParseUUIDPipe) merchantId: string,
        @Param('userId', ParseUUIDPipe) userId: string,
    ) {
        return this.usersService.findOne(merchantId, userId);
    }

    @Put(':userId')
    update(
        @Param('merchantId', ParseUUIDPipe) merchantId: string,
        @Param('userId', ParseUUIDPipe) userId: string,
        @Body() dto: UpdateUserDto,
    ) {
        return this.usersService.update(merchantId, userId, dto);
    }

    @Delete(':userId')
    remove(
        @Param('merchantId', ParseUUIDPipe) merchantId: string,
        @Param('userId', ParseUUIDPipe) userId: string,
    ) {
        return this.usersService.remove(merchantId, userId);
    }
}
