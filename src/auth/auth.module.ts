
import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';

import { DatabaseModule } from '../database/database.module';
import { AuthController } from './controller/auth.controller';
import { AuthService } from './services/auth.services';
import { JwtStrategy } from './jwt/jwt';
import { RolesGuard } from './guard/roles.guard';


@Module({
    imports: [
        DatabaseModule,
        PassportModule.register({
            defaultStrategy: 'jwt',
        }),
        JwtModule.register({
            secret: process.env.JWT_SECRET || 'development-secret',
            signOptions: {
                expiresIn: '1d',
            },
        }),
    ],
    controllers: [AuthController],
    providers: [
        AuthService,
        JwtStrategy,
        RolesGuard,
    ],
    exports: [
        AuthService,
        JwtModule,
        PassportModule,
    ],
})
export class AuthModule { }
