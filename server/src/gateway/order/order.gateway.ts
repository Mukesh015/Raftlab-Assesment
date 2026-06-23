import {
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';

import { Server } from 'socket.io';

@WebSocketGateway({
  cors: {
    origin: '*',
  },
})
export class OrderGateway {
  @WebSocketServer()
  server!: Server;

  emitStatusUpdate(
    orderId: number,
    status: string,
  ) {
    this.server.emit(`order-${orderId}`, {
      orderId,
      status,
    });
  }
}