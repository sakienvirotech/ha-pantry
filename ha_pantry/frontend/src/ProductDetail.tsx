import { Fragment } from "preact";
import { useState } from "preact/hooks";
import type { Named, Product } from "./api";
import { isSavedOpenFoodFactsPicture, PictureCredit } from "./credits";

interface Props {
  product: Product;
  /** Grocy's locations, empty until they've loaded. */
  locations: Named[];
  onAddStock: (bestBeforeDate: string | null, locationId: number | null) => Promise<boolean>;
  onRemoveStock: () => Promise<boolean>;
  onUnlinkBarcode: (barcodeId: number) => void;
  onBack: () => void;
}

export function ProductDetail({
  product,
  locations,
  onAddStock,
  onRemoveStock,
  onUnlinkBarcode,
  onBack,
}: Props) {
  const [busy, setBusy] = useState(false);
  const [dueDate, setDueDate] = useState("");
  // Starts at the product's own location, and stays as picked for each + on this screen.
  const [locationId, setLocationId] = useState<number | null>(product.location_id ?? null);
  // Without the list, or with a location it doesn't have, Grocy picks the product's own.
  const chosenLocation = locations.some((l) => l.id === locationId) ? locationId : null;

  async function changeStock(change: () => Promise<boolean>) {
    setBusy(true);
    await change();
    setBusy(false);
  }

  return (
    <article>
      <h2>{product.name}</h2>
      {product.picture && (
        <figure class="product-image">
          <img
            class="grocy-picture"
            // The file name changes with the picture, so a new one is never cached as the old.
            src={`api/products/${product.id}/picture?v=${encodeURIComponent(product.picture)}`}
            alt=""
          />
          {isSavedOpenFoodFactsPicture(product.picture) && (
            <figcaption>
              <PictureCredit />
            </figcaption>
          )}
        </figure>
      )}
      <dl class="facts">
        <dt>Unit</dt>
        <dd>{product.unit}</dd>
        <dt>Default location</dt>
        <dd>{product.location ?? "Not set"}</dd>
        <dt>Group</dt>
        <dd>{product.group ?? "None"}</dd>
        {product.userfields?.map((field) => (
          <Fragment key={field.caption}>
            <dt>{field.caption}</dt>
            <dd>{field.value}</dd>
          </Fragment>
        ))}
      </dl>

      {/* Before the buttons, as the date applies to stock added after it's picked. */}
      <label class="stock-field">
        Due date for added stock
        <input
          type="date"
          value={dueDate}
          onInput={(event) => setDueDate(event.currentTarget.value)}
        />
        <small>Leave blank for never overdue.</small>
      </label>
      {locations.length > 0 && (
        <label class="stock-field">
          Location for added stock
          <select
            value={chosenLocation ?? ""}
            onChange={(event) => setLocationId(Number(event.currentTarget.value) || null)}
          >
            {chosenLocation === null && <option value="">Product's default</option>}
            {locations.map((location) => (
              <option key={location.id} value={location.id}>
                {location.name}
              </option>
            ))}
          </select>
        </label>
      )}
      <div class="stock">
        <button
          type="button"
          aria-label="Remove 1"
          disabled={busy || product.stock_amount < 1}
          onClick={() => changeStock(onRemoveStock)}
        >
          −
        </button>
        <output aria-label="In stock">{product.stock_amount}</output>
        <button
          type="button"
          aria-label="Add 1"
          disabled={busy}
          onClick={() => changeStock(() => onAddStock(dueDate || null, chosenLocation))}
        >
          +
        </button>
      </div>

      <h3>Barcodes</h3>
      {product.barcodes.length === 0 && <p>None yet.</p>}
      <ul class="plain">
        {product.barcodes.map((barcode) => (
          <li key={barcode.id}>
            <span>{barcode.code}</span>
            <button type="button" onClick={() => onUnlinkBarcode(barcode.id)}>
              Remove
            </button>
          </li>
        ))}
      </ul>

      {product.edit_url ? (
        <p>
          <GrocyLink url={product.edit_url} />
        </p>
      ) : (
        <p>Edit other details, or delete the product, in Grocy.</p>
      )}
      <div class="actions">
        <button type="button" onClick={onBack}>
          Back
        </button>
      </div>
    </article>
  );
}

/**
 * A Home Assistant route such as /app/a0d7b954_grocy is absolute on purpose:
 * it's a page of Home Assistant's own UI, not a call to this app's API
 * through Ingress. It opens in the whole Home Assistant window rather than
 * inside this app's frame, at Grocy's front page, as Home Assistant can't
 * open an App at a page of its own. A Grocy outside Home Assistant opens at
 * the product, in a new tab.
 */
function GrocyLink({ url }: { url: string }) {
  return url.startsWith("/") ? (
    <>
      <a href={url} target="_top">
        Open Grocy
      </a>{" "}
      to edit or delete this product.
    </>
  ) : (
    <a href={url} target="_blank" rel="noopener noreferrer">
      Edit or delete this product in Grocy
    </a>
  );
}
