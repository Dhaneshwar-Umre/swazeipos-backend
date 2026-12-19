import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    ManyToOne,
    JoinColumn,
    CreateDateColumn,
    UpdateDateColumn,
    Index,
} from 'typeorm';
import { Merchant } from '../../merchant/model/merchant.schema';



@Entity('products')
@Index('UQ_products_merchant_sku', ['merchant', 'sku'], {
    unique: true,
})
export class Product {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ type: 'varchar', length: 150 })
    name: string;

    @Column({ type: 'varchar', length: 100 })
    sku: string;

    @Column({ type: 'text', nullable: true })
    description: string | null;

    @Column({ type: 'numeric', precision: 10, scale: 2 })
    price: string;

    @Column({ type: 'boolean', default: true })
    isActive: boolean;

    @ManyToOne(() => Merchant, { nullable: false })
    @JoinColumn({ name: 'merchantId' })
    merchant: Merchant;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;
}