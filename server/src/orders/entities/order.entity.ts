import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToMany,
  CreateDateColumn,
} from 'typeorm';

import { OrderItem } from './order-item.entity';
import { OrderStatus } from '../../common/enums/order-status.enum';

@Entity('orders')
export class Order {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({
    length: 100,
  })
  customerName!: string;

  @Column('text')
  address!: string;

  @Column({
    length: 15,
  })
  phoneNumber!: string;

  @Column({
    type: 'enum',
    enum: OrderStatus,
    default: OrderStatus.ORDER_RECEIVED,
  })
  status!: OrderStatus;

  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
    default: 0,
  })
  totalAmount!: number;

  @OneToMany(
    () => OrderItem,
    (item) => item.order,
    {
      cascade: true,
      eager: true,
    },
  )
  items!: OrderItem[];

  @CreateDateColumn()
  createdAt!: Date;
}