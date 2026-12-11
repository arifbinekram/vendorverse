// Search / category / New Arrivals page-এর filter — URL-এর ?q=...&sort=... থেকে আসে
import { Type } from "class-transformer";
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from "class-validator";

// কোন ক্রমে সাজাবে
export const BROWSE_SORTS = ["best-match", "price-asc", "price-desc", "newest", "top-rated", "best-selling"] as const;
export type BrowseSort = (typeof BROWSE_SORTS)[number];

export class BrowseQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  q?: string; // search-এর লেখা, যেমন "smart watch"

  @IsOptional()
  @IsString()
  @MaxLength(100)
  category?: string; // category-র slug (বড় category দিলে তার ভেতরের ছোটগুলোর product-ও আসে)

  @IsOptional()
  @IsIn(BROWSE_SORTS)
  sort?: BrowseSort;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(10_000_000)
  minPrice?: number; // সর্বনিম্ন দাম (৳)

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(10_000_000)
  maxPrice?: number; // সর্বোচ্চ দাম (৳)

  @IsOptional()
  @IsIn(["1"])
  mall?: "1"; // শুধু VV Mall-এর product

  @IsOptional()
  @IsIn(["1"])
  freeDelivery?: "1"; // শুধু free delivery

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number; // কয়টা দেখাবে (default 60)
}
