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
import { DeliveryTrackingService } from "./delivery-tracking.service";
import {
  CreateOrderDto,
  CreateRiderLinkDto,
  GuestOrderLookupDto,
  RiderLocationDto,
  UpdateOrderDto,
} from "./orders.dto";
import { OrdersService } from "./orders.service";

@Controller("orders")
export class OrdersController {
  constructor(
    private readonly orders: OrdersService,
    private readonly tracking: DeliveryTrackingService,
  ) {}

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

  // ---- Live GPS tracking ----

  @Get("lookup/location")
  guestLocation(@Query() input: GuestOrderLookupDto) {
    return this.tracking.locationForGuest(input);
  }

  @Get("mine/:orderNumber/location")
  @UseGuards(CustomerAuthGuard)
  customerLocation(@Param("orderNumber") orderNumber: string, @Req() request: CustomerRequest) {
    return this.tracking.locationForCustomer(request.customer!.id, orderNumber);
  }

  @Get("admin/:id/location")
  @UseGuards(AdminTokenGuard)
  adminLocation(@Param("id") id: string) {
    return this.tracking.locationForAdmin(id);
  }

  @Post("admin/:id/rider-link")
  @UseGuards(AdminTokenGuard)
  createRiderLink(@Param("id") id: string, @Body() input: CreateRiderLinkDto) {
    return this.tracking.createRiderLink(id, input);
  }

  @Get("rider/session")
  riderSession(@Headers("x-rider-token") token?: string) {
    return this.tracking.riderSession(token);
  }

  @Post("rider/location")
  riderLocation(@Headers("x-rider-token") token: string | undefined, @Body() input: RiderLocationDto) {
    return this.tracking.recordLocation(token, input);
  }
}
