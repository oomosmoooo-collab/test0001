import { Body, Controller, Get, Param, ParseIntPipe, Post, Query } from '@nestjs/common';
import { OrdersService, REASONS, OUTCOMES, type CreateOrderInput } from './orders.service.js';

@Controller()
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Post('orders')
  create(@Body() body: CreateOrderInput) {
    return this.orders.create(body);
  }

  @Get('orders/:id')
  get(@Param('id', ParseIntPipe) id: number) {
    return this.orders.get(id);
  }

  @Get('followups')
  followups(@Query('storeId') storeId?: string) {
    return this.orders.followups({ storeId: storeId ? Number(storeId) : undefined });
  }

  @Get('meta')
  meta() {
    return { reasons: REASONS, outcomes: OUTCOMES };
  }
}
