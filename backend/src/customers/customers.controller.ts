import { Body, Controller, Delete, Get, Param, Patch, Post, Req, UseGuards } from "@nestjs/common";
import type { CustomerRequest } from "./auth.guard";
import { CustomerAuthGuard } from "./auth.guard";
import { SaveAddressDto } from "./auth.dto";
import { CustomersService } from "./customers.service";

@Controller("customers/me")
@UseGuards(CustomerAuthGuard)
export class CustomersController {
  constructor(private readonly customers: CustomersService) {}

  @Get()
  getProfile(@Req() request: CustomerRequest) {
    return this.customers.getProfile(request.customer!.id);
  }

  @Get("addresses")
  listAddresses(@Req() request: CustomerRequest) {
    return this.customers.listAddresses(request.customer!.id);
  }

  @Post("addresses")
  addAddress(@Req() request: CustomerRequest, @Body() input: SaveAddressDto) {
    return this.customers.addAddress(request.customer!.id, input);
  }

  @Delete("addresses/:id")
  deleteAddress(@Req() request: CustomerRequest, @Param("id") id: string) {
    return this.customers.deleteAddress(request.customer!.id, id);
  }

  @Patch("addresses/:id/default")
  setDefaultAddress(@Req() request: CustomerRequest, @Param("id") id: string) {
    return this.customers.setDefaultAddress(request.customer!.id, id);
  }

  @Get("wishlist")
  listWishlist(@Req() request: CustomerRequest) {
    return this.customers.listWishlist(request.customer!.id);
  }

  @Post("wishlist/:productId")
  addWishlistItem(@Req() request: CustomerRequest, @Param("productId") productId: string) {
    return this.customers.addWishlistItem(request.customer!.id, productId);
  }

  @Delete("wishlist/:productId")
  removeWishlistItem(@Req() request: CustomerRequest, @Param("productId") productId: string) {
    return this.customers.removeWishlistItem(request.customer!.id, productId);
  }
}
