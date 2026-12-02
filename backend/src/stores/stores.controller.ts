import { Controller, Get, Param, ParseIntPipe, Query } from '@nestjs/common';
import { StoresService } from './stores.service.js';

@Controller('stores')
export class StoresController {
  constructor(private readonly stores: StoresService) {}

  @Get()
  list(@Query('q') q?: string, @Query('province') province?: string) {
    return this.stores.list(q, province);
  }

  @Get('provinces')
  provinces() {
    return this.stores.provinces();
  }

  @Get(':id')
  get(@Param('id', ParseIntPipe) id: number) {
    return this.stores.get(id);
  }

  @Get(':id/orders')
  orders(@Param('id', ParseIntPipe) id: number) {
    return this.stores.orders(id);
  }

  @Get(':id/analysis')
  analysis(@Param('id', ParseIntPipe) id: number) {
    return this.stores.analysis(id);
  }
}
