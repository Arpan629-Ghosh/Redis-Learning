import { pool } from "../db/pool";
import { redisClient } from "../redis/client";
import {
  Product,
  ProductRow,
  CreateProductInput,
  UpdateProductInput,
} from "../types/product";

function mapProductRow(row: ProductRow): Product {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    price: Number(row.price),
    category: row.category,
    stock: row.stock,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  };
}

const PRODUCTS_ALL_CACHE_KEY = "products:all";
const PRODUCTS_CACHE_TTL_SECONDS = 60; // Cache will expire after 60 seconds
const PRODUCT_DETAILS_CACHE_KEY = "product:details";
const PRODUCTS_DETAILS_TTL_SECONDS = 60; // Cache will expire after 60 seconds

export async function fetchAllProductsFromDatabase(filters: {
  category?: string;
  search?: string;
}): Promise<Product[]> {
  let query = "SELECT * FROM products WHERE 1=1";
  const values: string[] = [];

  if (filters.category) {
    values.push(filters.category);
    query += ` AND LOWER(category) = LOWER($${values.length})`;
  }

  if (filters.search) {
    values.push(`%${filters.search}%`);
    query += ` AND (LOWER(name) LIKE LOWER($${values.length}) OR LOWER(description) LIKE LOWER($${values.length}))`;
  }

  query += " ORDER BY id ASC";

  const result = await pool.query<ProductRow>(query, values);
  return result.rows.map(mapProductRow);
}

export async function getAllProducts(filters: {
  category?: string;
  search?: string;
}): Promise<Product[]> {
  const hasFilters = Boolean(filters?.category || filters?.search);

  // every filter combination need a separate cache key
  if (hasFilters) {
    console.log("Cache bypass: filtered product list");
    return fetchAllProductsFromDatabase(filters);
  }

  // redis is not the source of truth
  const cachedProducts = await redisClient.get(PRODUCTS_ALL_CACHE_KEY);

  if (cachedProducts) {
    console.log("cache hit: products:all");
    return JSON.parse(cachedProducts) as Product[];
  }

  console.log("cache miss: products:all");
  const products = await fetchAllProductsFromDatabase(filters);

  // set actual products in redis cache
  await redisClient.setEx(
    PRODUCTS_ALL_CACHE_KEY,
    PRODUCTS_CACHE_TTL_SECONDS,
    JSON.stringify(products),
  );

  console.log("cache set: product:all");

  return products;
}

export async function getProductByIdFromDatabase(
  id: number,
): Promise<Product | null> {
  const result = await pool.query<ProductRow>(
    "SELECT * FROM products WHERE id = $1",
    [id],
  );

  if (result.rows.length === 0) {
    return null;
  }

  return mapProductRow(result.rows[0]);
}

export async function getProductById(id: number): Promise<Product | null> {
  const cachedProductDetalis = await redisClient.get(
    `${PRODUCT_DETAILS_CACHE_KEY}/${id}`,
  );

  if (cachedProductDetalis) {
    console.log("cache hit: product:details:", id);
    return JSON.parse(cachedProductDetalis) as Product;
  }

  console.log("cache:miss:", id);
  const productDetails = await getProductByIdFromDatabase(id);
  if (productDetails) {
    await redisClient.setEx(
      `${PRODUCT_DETAILS_CACHE_KEY}/${id}`,
      PRODUCTS_DETAILS_TTL_SECONDS,
      JSON.stringify(productDetails),
    );
  }
  console.log('cache set: product:details:', id);

  return productDetails;
}

async function deleteAllProductCache(): Promise<void> {
  await redisClient.del(PRODUCTS_ALL_CACHE_KEY);
  console.log('cache:delete products:all')
}

async function deleteProductDetailsCache(id: number): Promise<void> {
  await redisClient.del(`${PRODUCT_DETAILS_CACHE_KEY}/${id}`);
  console.log('cache:delete product:details:', id)
}

export async function createProduct(
  input: CreateProductInput,
): Promise<Product> {
  const result = await pool.query<ProductRow>(
    `INSERT INTO products (name, description, price, category, stock)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [input.name, input.description, input.price, input.category, input.stock],
  );

  const newlyCreatedProduct = mapProductRow(result.rows[0]);
  await deleteAllProductCache();

  return newlyCreatedProduct;
}

export async function updateProduct(
  id: number,
  input: UpdateProductInput,
): Promise<Product | null> {
  const existing = await getProductById(id);
  if (!existing) {
    return null;
  }

  const name = input.name ?? existing.name;
  const description = input.description ?? existing.description;
  const price = input.price ?? existing.price;
  const category = input.category ?? existing.category;
  const stock = input.stock ?? existing.stock;

  const result = await pool.query<ProductRow>(
    `UPDATE products
     SET name = $1,
         description = $2,
         price = $3,
         category = $4,
         stock = $5,
         updated_at = CURRENT_TIMESTAMP
     WHERE id = $6
     RETURNING *`,
    [name, description, price, category, stock, id],
  );

  const product = mapProductRow(result.rows[0]);
  await deleteAllProductCache();
  await deleteProductDetailsCache(id);
  return product;
}
