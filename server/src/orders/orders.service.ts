import {
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Order } from './entities/order.entity';
import { OrderItem } from './entities/order-item.entity';
import { MenuItem } from '../menu/entities/menu-item.entity';

import { CreateOrderDto } from './dto/create-order.dto';
import { OrderStatus } from '../common/enums/order-status.enum';

import { OrderGateway } from '../gateway/order/order.gateway';


@Injectable()
export class OrdersService {
    constructor(
        @InjectRepository(Order)
        private readonly orderRepository: Repository<Order>,

        @InjectRepository(OrderItem)
        private readonly orderItemRepository: Repository<OrderItem>,

        @InjectRepository(MenuItem)
        private readonly menuRepository: Repository<MenuItem>,

        private readonly orderGateway: OrderGateway,
    ) { }

    private simulateOrderProgress(
        orderId: number,
    ) {
        setTimeout(() => {
            this.updateStatus(
                orderId,
                OrderStatus.PREPARING,
            );
        }, 10000);

        setTimeout(() => {
            this.updateStatus(
                orderId,
                OrderStatus.OUT_FOR_DELIVERY,
            );
        }, 20000);

        setTimeout(() => {
            this.updateStatus(
                orderId,
                OrderStatus.DELIVERED,
            );
        }, 30000);
    }

    async create(createOrderDto: CreateOrderDto) {
        const orderItems: OrderItem[] = [];
        let totalAmount = 0;

        for (const item of createOrderDto.items) {
            const menuItem = await this.menuRepository.findOne({
                where: {
                    id: item.menuItemId,
                },
            });

            if (!menuItem) {
                throw new NotFoundException(
                    `Menu Item ${item.menuItemId} not found`,
                );
            }

            const orderItem = new OrderItem();

            orderItem.menuItem = menuItem;
            orderItem.quantity = item.quantity;
            orderItem.price = Number(menuItem.price);

            totalAmount +=
                Number(menuItem.price) * item.quantity;

            orderItems.push(orderItem);
        }

        const order = this.orderRepository.create({
            customerName: createOrderDto.customerName,
            address: createOrderDto.address,
            phoneNumber: createOrderDto.phoneNumber,
            status: OrderStatus.ORDER_RECEIVED,
            totalAmount,
            items: orderItems,
        });

        const savedOrder =
            await this.orderRepository.save(order);

        this.simulateOrderProgress(
            savedOrder.id,
        );

        return savedOrder;
    }

    async findAll() {
        return this.orderRepository.find({
            order: {
                createdAt: 'DESC',
            },
        });
    }

    async findOne(id: number) {
        const order = await this.orderRepository.findOne({
            where: { id },
        });

        if (!order) {
            throw new NotFoundException(
                `Order ${id} not found`,
            );
        }

        return order;
    }

    async updateStatus(
        id: number,
        status: OrderStatus,
    ) {
        const order = await this.findOne(id);

        order.status = status;

        const updatedOrder =
            await this.orderRepository.save(order);

        this.orderGateway.emitStatusUpdate(
            id,
            status,
        );

        return updatedOrder;
    }
}