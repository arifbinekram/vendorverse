// Checkout-এর হিসাব (quote) চাইতে কী পাঠাতে হবে
import { Transform, Type } from "class-transformer";
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from "class-validator";

// cart-এর একটা লাইন: কোন product, কয়টা
export class QuoteItemDto {
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  productId!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(20) // Orders-এর মতোই: এক product সর্বোচ্চ ২০টা
  quantity!: number;
}

export class QuoteDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => QuoteItemDto)
  items!: QuoteItemDto[];

  @IsOptional()
  @Transform(({ value }: { value: unknown }) => (typeof value === "string" ? value.trim().toUpperCase() : value)) // "save150" → "SAVE150"
  @IsString()
  @Length(3, 20)
  voucherCode?: string; // customer যে voucher দিতে চায় (না দিলে ছাড় নেই)

  @IsOptional()
  @IsString()
  @Length(8, 100)
  visitorId?: string; // কোন browser — voucher-টা এই visitor collect করেছে কিনা দেখতে
}
