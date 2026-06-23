import { Module } from '@nestjs/common';
import { OrderGateway } from './order/order.gateway';

@Module({
  providers: [OrderGateway],
  exports: [OrderGateway],
})
export class GatewayModule { }