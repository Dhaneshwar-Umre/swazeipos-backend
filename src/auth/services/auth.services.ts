
import {
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import { Inject } from '@nestjs/common';
import { DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';
import { User } from '../../user/model/user.schema';
import { LoginDto } from '../dto/auth.dto';


@Injectable()
export class AuthService {
  private userRepository;

  constructor(
    @Inject('PG_DATABASE_CONNECTION')
    private readonly dataSource: DataSource,
    private readonly jwtService: JwtService,
  ) {
    this.userRepository = this.dataSource.getRepository(User);
  }

  async login(dto: LoginDto) {
    const user = await this.userRepository
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .leftJoinAndSelect('user.merchant', 'merchant')
      .leftJoinAndSelect('user.store', 'store')
      .where('LOWER(user.email) = LOWER(:email)', {
        email: dto.email,
      })
      .getOne();

    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    if (!user.isActive) {
      throw new UnauthorizedException('Your account is inactive');
    }

    const isPasswordValid = await bcrypt.compare(
      dto.password,
      user.passwordHash,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const payload = {
      sub: user.id,
      merchantId: user.merchant.id,
      storeId: user.store?.id ?? null,
      role: user.role,
    };

    const accessToken = await this.jwtService.signAsync(payload);

    return {
      message: 'Login successful',
      accessToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        merchantId: user.merchant.id,
        storeId: user.store?.id ?? null,
      },
    };
  }
}
