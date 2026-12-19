import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    ManyToOne,
    JoinColumn,
    CreateDateColumn,
    OneToMany,
    Index
} from 'typeorm';

import { Store } from '../../stores/model/store.schema';
import { User } from '../../user/model/user.schema';
import { SaleItem } from './sale.item.schema';


export enum SaleStatus {
    COMPLETED = 'COMPLETED',
    FAILED = 'FAILED',
}

@Entity('sales')
@Index('UQ_sales_store_idempotency', ['store', 'idempotencyKey'], {
    unique: true,
})
export class Sale {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @ManyToOne(() => Store, { nullable: false })
    @JoinColumn({ name: 'store_id' })
    store: Store;

    @Column({ type: 'varchar', length: 150, nullable: true })
    customerName: string | null;

    @Column({ type: 'varchar', length: 15, nullable: true })
    customerMobile: string | null;

    @ManyToOne(() => User, { nullable: false })
    @JoinColumn({ name: 'cashier_id' })
    cashier: User;

    @Column({
        type: 'decimal',
        precision: 12,
        scale: 2,
    })
    subtotal: number;

    @Column({
        type: 'decimal',
        precision: 12,
        scale: 2,
    })
    total: number;

    @Column({
        type: 'enum',
        enum: SaleStatus,
        default: SaleStatus.COMPLETED,
    })
    status: SaleStatus;

    @CreateDateColumn()
    createdAt: Date;

    @OneToMany(() => SaleItem, (item) => item.sale)
    items: SaleItem[];

    @Column({ type: 'varchar', length: 100 })
    idempotencyKey: string;
}