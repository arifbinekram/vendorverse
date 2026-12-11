// আগে frontend/src/data/categories.ts-এ ছিল; এখন seed এগুলো database-এর Category table-এ ঢোকায়

// seed-এর জন্য একটা category-র আকার
export type SeedCategory = {
  slug: string; // URL-এর নাম
  name: string; // দেখানোর নাম
  icon: string; // ছোট ছবির path
  description?: string; // category page-এর উপরের এক লাইন
  parent?: string; // ছোট category হলে তার বড় category-র slug
};

// বাম পাশের category menu (Daraz-এর মতো ১২টা বড় বিভাগ)
export const sidebarCategories: SeedCategory[] = [
  { slug: "womens-girls-fashion", name: "Women's & Girls' Fashion", icon: "/images/mock/dress.svg", description: "Sarees, dresses, sandals and everyday wear." },
  { slug: "mens-boys-fashion", name: "Men's & Boys' Fashion", icon: "/images/mock/t-shirt.svg", description: "Shirts, jeans, shoes and sneakers for men and boys." },
  { slug: "health-beauty", name: "Health & Beauty", icon: "/images/mock/lipstick.svg", description: "Skin care, makeup and personal care." },
  { slug: "watches-bags-jewellery", name: "Watches, Bags & Jewellery", icon: "/images/mock/watch.svg", description: "Smart watches, handbags, backpacks and jewellery." },
  { slug: "electronic-devices", name: "Electronic Devices", icon: "/images/mock/mobile-phone.svg", description: "Smartphones, laptops, monitors, cameras and printers." },
  { slug: "electronic-accessories", name: "Electronic Accessories", icon: "/images/mock/headphone.svg", description: "Earbuds, gaming gear, power banks and computer accessories." },
  { slug: "tv-home-appliances", name: "TV & Home Appliances", icon: "/images/mock/television.svg", description: "Smart TVs, radios and appliances for your home." },
  { slug: "mother-baby", name: "Mother & Baby", icon: "/images/mock/baby-bottle.svg", description: "Feeding, toys and essentials for little ones." },
  { slug: "groceries", name: "Groceries & Pets", icon: "/images/mock/sheaf-of-rice.svg", description: "Rice, honey, fresh fruit and daily groceries." },
  { slug: "home-lifestyle", name: "Home & Lifestyle", icon: "/images/mock/couch-and-lamp.svg", description: "Kitchen, furniture, bedding and home decor." },
  { slug: "sports-outdoors", name: "Sports & Outdoors", icon: "/images/mock/soccer-ball.svg", description: "Cricket, football, cycling, hiking and music gear." },
  { slug: "automotive-motorbike", name: "Automotive & Motorbike", icon: "/images/mock/motorcycle.svg", description: "Bike accessories, scooters and car care." },
];

// "Categories" অংশের ১৬টা ছোট tile — প্রতিটা একটা বড় category-র ভেতরের ছোট category (parent)
export const categoryTiles: SeedCategory[] = [
  { slug: "smartphones", name: "Smartphones", icon: "/images/mock/mobile-phone.svg", parent: "electronic-devices" },
  { slug: "earbuds", name: "Earbuds", icon: "/images/mock/headphone.svg", parent: "electronic-accessories" },
  { slug: "smart-watches", name: "Smart Watches", icon: "/images/mock/watch.svg", parent: "watches-bags-jewellery" },
  { slug: "laptops", name: "Laptops", icon: "/images/mock/laptop.svg", parent: "electronic-devices" },
  { slug: "sarees", name: "Sarees", icon: "/images/mock/sari.svg", parent: "womens-girls-fashion" },
  { slug: "sneakers", name: "Sneakers", icon: "/images/mock/running-shoe.svg", parent: "mens-boys-fashion" },
  { slug: "skin-care", name: "Skin Care", icon: "/images/mock/lotion-bottle.svg", parent: "health-beauty" },
  { slug: "handbags", name: "Handbags", icon: "/images/mock/handbag.svg", parent: "watches-bags-jewellery" },
  { slug: "kitchen", name: "Kitchen", icon: "/images/mock/cooking.svg", parent: "home-lifestyle" },
  { slug: "rice-grocery", name: "Rice & Grocery", icon: "/images/mock/sheaf-of-rice.svg", parent: "groceries" },
  { slug: "toys", name: "Toys", icon: "/images/mock/teddy-bear.svg", parent: "mother-baby" },
  { slug: "smart-tv", name: "Smart TV", icon: "/images/mock/television.svg", parent: "tv-home-appliances" },
  { slug: "gaming", name: "Gaming", icon: "/images/mock/video-game.svg", parent: "electronic-accessories" },
  { slug: "power-banks", name: "Power Banks", icon: "/images/mock/battery.svg", parent: "electronic-accessories" },
  { slug: "home-decor", name: "Home Decor", icon: "/images/mock/potted-plant.svg", parent: "home-lifestyle" },
  { slug: "cricket", name: "Cricket", icon: "/images/mock/cricket-game.svg", parent: "sports-outdoors" },
];
