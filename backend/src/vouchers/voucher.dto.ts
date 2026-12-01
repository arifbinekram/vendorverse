// Voucher API-তে কী পাঠাতে হবে আর কেমন হতে হবে
import { VoucherType } from "@prisma/client";
import { Transform, Type } from "class-transformer";
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from "class-validator";

// "save150 " → "SAVE150" (code সবসময় বড় হাতের অক্ষরে রাখা হয়)
const toCode = ({ value }: { value: unknown }) => (typeof value === "string" ? value.trim().toUpperCase() : value);

// Admin: নতুন voucher বা পুরো voucher update (PUT)
export class VoucherDto {
  @Transform(toCode)
  @IsString()
  @Matches(/^[A-Z0-9]{3,20}$/, { message: "code must be 3-20 letters or numbers, without spaces." })
  code!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(40)
  title!: string; // যেমন "৳150 OFF"

  @IsEnum(VoucherType)
  type!: VoucherType;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100000)
  value!: number; // টাকা বা %

  @Type(() => Number)
  @IsInt()
  @Min(0)
  minSpend!: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  maxDiscount?: number | null;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  totalQuantity!: number;

  @IsDateString()
  startsAt!: string;

  @IsDateString()
  endsAt!: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsBoolean()
  showOnHome?: boolean;

  @IsOptional()
  @IsString()
  campaignId?: string | null; // কোন campaign-এর (খালি = সব জায়গায়)
}

// Checkout-এ voucher যাচাই: code + cart-এর মোট দাম (Orders module এটা পাঠাবে)
export class ValidateVoucherDto {
  @Transform(toCode)
  @IsString()
  @Length(3, 20)
  code!: string;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  subtotal!: number;

  @IsOptional()
  @IsString()
  @Length(8, 100)
  visitorId?: string;
}

// Order place হলে voucher "used" করা
export class RedeemVoucherDto {
  @Transform(toCode)
  @IsString()
  @Length(3, 20)
  code!: string;

  @IsOptional()
  @IsString()
  @Length(8, 100)
  visitorId?: string;
}
