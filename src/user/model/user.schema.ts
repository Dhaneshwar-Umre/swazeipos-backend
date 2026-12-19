
import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    ManyToOne,
    JoinColumn,
    Index,
} from 'typeorm';

import { Merchant } from '../../merchant/model/merchant.schema';
import { Store } from '../../stores/model/store.schema';

export enum UserRole {
    MERCHANT_ADMIN = 'MERCHANT_ADMIN',
    STORE_MANAGER = 'STORE_MANAGER',
    CASHIER = 'CASHIER',
}

@Entity('users')
@Index('UQ_users_email', ['email'], { unique: true })
export class User {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ type: 'varchar', length: 150 })
    name: string;

    @Column({ type: 'varchar', length: 255 })
    email: string;

    @Column({ type: 'varchar', select: false })
    passwordHash: string;

    @Column({
        type: 'enum',
        enum: UserRole,
        default: UserRole.CASHIER,
    })
    role: UserRole;

    @Column({ type: 'boolean', default: true })
    isActive: boolean;

    @ManyToOne(() => Merchant, {
        nullable: false,
        onDelete: 'RESTRICT',
    })
    @JoinColumn({ name: 'merchant_id' })
    merchant: Merchant;

    @ManyToOne(() => Store, {
        nullable: true,
        onDelete: 'RESTRICT',
    })
    @JoinColumn({ name: 'store_id' })
    store: Store | null;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;
}
