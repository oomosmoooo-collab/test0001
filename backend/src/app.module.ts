import { Module } from '@nestjs/common';
import { DatabaseService } from './db/database.service.js';
import { StoresController } from './stores/stores.controller.js';
import { StoresService } from './stores/stores.service.js';
import { CatalogController } from './catalog/catalog.controller.js';
import { OrdersController } from './orders/orders.controller.js';
import { OrdersService } from './orders/orders.service.js';

@Module({
  controllers: [StoresController, CatalogController, OrdersController],
  providers: [DatabaseService, StoresService, OrdersService],
})
export class AppModule {}
