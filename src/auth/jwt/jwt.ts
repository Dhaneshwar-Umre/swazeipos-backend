
import {
    Injectable,
    UnauthorizedException,
    Inject,
} from '@nestjs/common';

import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { DataSource } from 'typeorm';
import { User } from '../../user/model/user.schema';


@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
    private userRepository;

    constructor(
        @Inject('PG_DATABASE_CONNECTION')
        private readonly dataSource: DataSource,
    ) {
        super({
            jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
            ignoreExpiration: false,
            secretOrKey: process.env.JWT_SECRET || 'development-secret',
        });

        this.userRepository = this.dataSource.getRepository(User);
    }

    async validate(payload: any) {
        const user = await this.userRepository.findOne({
            where: {
                id: payload.sub,
                isActive: true,
            },
            relations: { merchant: true, store: true },
        });

        if (!user) {
            throw new UnauthorizedException('User is inactive or not found');
        }

        return {
            userId: user.id,
            merchantId: user.merchant.id,
            storeId: user.store?.id ?? null,
            role: user.role,
            email: user.email,
        };
    }
}
