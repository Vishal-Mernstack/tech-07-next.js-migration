import Link from "next/link";
import { notFound } from "next/navigation";
import { ObjectId } from "mongodb";
import { catalogue, type Query } from "@/lib/catalogue";
import { collection, taxonomies } from "@/lib/db";
import { availability, conditions } from "@/lib/content";
import { priceLabel } from "@/lib/links";
import { ActionForm } from "@/lib/form-ui";
import { CatalogueFilters, Pagination } from "@/lib/filters";
import { archiveProduct, importProducts, saveProduct } from "../actions";
import { ProductImages, ProductRows } from "./product-fields";

export async function Products({ query }: { query: Query }) {
  const [result, terms] = await Promise.all([catalogue(query, true), taxonomies()]);
  return (
    <>
      <div className="admin-heading">
        <h1>Products</h1>
        <div className="button-row">
          <Link
            className="button outline small"
            href="/admin/products/export"
            prefetch={false}
            download
          >
            Export CSV
          </Link>
          <Link className="button small" href="/admin/products/new">
            New product
          </Link>
        </div>
      </div>
      <details className="admin-panel">
        <summary>Import products from CSV</summary>
        <p>
          Use the exported header and add new, unique SKUs and slugs. Import up to 200 rows per
          file.
        </p>
        <ActionForm action={importProducts} label="Import CSV" className="stack">
          <label>
            CSV file
            <input name="csv" type="file" accept=".csv,text/csv" required />
          </label>
        </ActionForm>
      </details>
      <CatalogueFilters query={query} terms={terms} admin />
      <div className="table-wrap">
        <table>
          <caption>{result.total} products</caption>
          <thead>
            <tr>
              <th>Name</th>
              <th>SKU</th>
              <th>Brand</th>
              <th>Price</th>
              <th>Stock</th>
              <th>Publication</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {result.products.map((product) => {
              const row = product as typeof product & { _id: ObjectId };
              return (
                <tr key={row.sku}>
                  <th scope="row">
                    {row.name}
                    {row.sample && <small>Demo listing</small>}
                  </th>
                  <td>{row.sku}</td>
                  <td>{row.brand}</td>
                  <td>{priceLabel(row.price)}</td>
                  <td>
                    {row.stock ?? "Unconfirmed"}
                    <small>{row.availability}</small>
                  </td>
                  <td>{row.archived ? "Archived" : row.published ? "Published" : "Draft"}</td>
                  <td>
                    <Link className="text-link" href={"/admin/products/" + row._id + "/edit"}>
                      Edit<span className="sr-only"> {row.name}</span>
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <Pagination path="/admin/products" query={query} page={result.page} pages={result.pages} />
    </>
  );
}
export async function ProductEditor({
  productId = "",
  created = false,
}: {
  productId?: string;
  created?: boolean;
}) {
  if (productId && !ObjectId.isValid(productId)) notFound();
  const [product, terms, media] = await Promise.all([
    productId
      ? collection("products").then((rows) => rows.findOne({ _id: new ObjectId(productId) }))
      : null,
    taxonomies(),
    collection("media").then((rows) => rows.find().sort({ createdAt: -1 }).limit(200).toArray()),
  ]);
  if (productId && !product) notFound();
  return (
    <>
      <div className="admin-heading">
        <h1>{product ? "Edit product" : "New product"}</h1>
        <Link className="text-link" href="/admin/products">
          Back to products
        </Link>
      </div>
      {created && (
        <p className="toast" role="status">
          Product created.
        </p>
      )}
      <section className="admin-panel">
        <ActionForm action={saveProduct.bind(null, productId)} label="Save product">
          <input type="hidden" name="revision" value={product?.updatedAt.toISOString() || ""} />
          <label>
            Name
            <input name="name" defaultValue={product?.name} required maxLength={150} />
          </label>
          <label>
            SKU
            <input name="sku" defaultValue={product?.sku} required maxLength={70} />
          </label>
          <label>
            Slug
            <input
              name="slug"
              defaultValue={product?.slug}
              maxLength={100}
              placeholder="Generated from the name if blank"
            />
          </label>
          <label>
            Brand
            <select name="brand" defaultValue={product?.brand || ""} required>
              <option value="">Choose a brand</option>
              {terms.brands.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </label>
          <label>
            Category
            <select name="category" defaultValue={product?.category || ""} required>
              <option value="">Choose a category</option>
              {terms.categories.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </label>
          <label>
            Condition
            <select name="condition" defaultValue={product?.condition || ""}>
              <option value="">Unconfirmed</option>
              {conditions.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </label>
          <label className="full">
            Description
            <textarea
              name="description"
              defaultValue={product?.description}
              required
              maxLength={5000}
              rows={5}
            />
          </label>
          <ProductImages
            key={product?.updatedAt.toISOString()}
            old={product?.images ?? []}
            choices={media.map(({ url, name }) => ({ url, name }))}
          />
          <ProductRows
            initialSpecs={product?.specifications ?? []}
            initialVariants={product?.variants ?? []}
          />
          <label>
            Original price (₹)
            <input
              type="number"
              name="originalPrice"
              min="0"
              step=".01"
              defaultValue={product?.originalPrice ?? ""}
            />
          </label>
          <label>
            Selling price (₹)
            <input
              type="number"
              name="price"
              min="0"
              step=".01"
              defaultValue={product?.price ?? ""}
            />
          </label>
          <label>
            Stock quantity
            <input
              type="number"
              name="stock"
              min="0"
              step="1"
              defaultValue={product?.stock ?? ""}
            />
          </label>
          <label>
            Availability
            <select name="availability" defaultValue={product?.availability}>
              {availability.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </label>
          <label className="check">
            <input name="sample" type="checkbox" defaultChecked={product?.sample} /> Demo listing
          </label>
          <label className="check">
            <input name="featured" type="checkbox" defaultChecked={product?.featured} /> Featured
          </label>
          <label className="check">
            <input
              name="published"
              type="checkbox"
              defaultChecked={product?.published}
              disabled={product?.archived}
            />{" "}
            Published
          </label>
        </ActionForm>
      </section>
      {product && (
        <section className="admin-panel">
          <h2>{product.archived ? "Restore this product" : "Archive this product"}</h2>
          <ActionForm
            action={archiveProduct.bind(null, productId, !product.archived)}
            label={product.archived ? "Restore as draft" : "Archive product"}
            confirm={
              product.archived
                ? "Restore this product as a draft?"
                : "Archive this product and remove it from the public catalogue?"
            }
          />
        </section>
      )}
    </>
  );
}
