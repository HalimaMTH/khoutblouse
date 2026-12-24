import { getStore } from "@netlify/blobs";
import { createShop } from "../../server/shop.mjs";

export default async (request, context) => {
  const store = getStore({ name: "khoutblouse-commerce-v1", consistency: "strong" });
  return createShop({ store })(request, context);
};
