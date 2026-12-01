import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from "@nestjs/common";
import type { CustomerRequest } from "../customers/auth.guard";
import { CustomerAuthGuard, OptionalCustomerAuthGuard } from "../customers/auth.guard";
import { AdminTokenGuard } from "../products/admin-token.guard";
import {
  CreateOrderDto,
  GuestOrderLookupDto,
  UpdateOrderDto,
} from "./orders.dto";
import { OrdersService } from "./orders.service";

@Controller("orders")
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Post()
  @UseGuards(OptionalCustomerAuthGuard)
  createOrder(@Body() input: CreateOrderDto, @Req() request: CustomerRequest) {
    return this.orders.createOrder(input, request.customer?.id);
  }

  @Get("lookup")
  lookupGuestOrder(@Query() input: GuestOrderLookupDto) {
    return this.orders.lookupGuestOrder(input);
  }

  @Get("mine")
  @UseGuards(CustomerAuthGuard)
  listCustomerOrders(@Req() request: CustomerRequest) {
    return this.orders.listCustomerOrders(request.customer!.id);
  }

  @Get("admin")
  @UseGuards(AdminTokenGuard)
  listAdminOrders() {
    return this.orders.listAdminOrders();
  }

  @Patch("admin/:id")
  @UseGuards(AdminTokenGuard)
  updateOrder(@Param("id") id: string, @Body() input: UpdateOrderDto) {
    return this.orders.updateOrder(id, input);
  }
}
