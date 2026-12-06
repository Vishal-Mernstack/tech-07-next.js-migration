"use client";
import { useState } from "react";
import Link from "next/link";

export function ProductRows({
  initialSpecs,
  initialVariants,
}: {
  initialSpecs: { label: string; value: string }[];
  initialVariants: { ram: string; storage: string; colour: string }[];
}) {
  const [specs, setSpecs] = useState(initialSpecs);
  const [variants, setVariants] = useState(initialVariants);
  return (
    <>
      <fieldset className="full editor-rows">
        <legend>Specifications</legend>
        <input type="hidden" name="specifications" value={JSON.stringify(specs)} />
        {specs.map((row, index) => (
          <div className="editor-row" key={index}>
            <label>
              Name
              <input
                value={row.label}
                required
                maxLength={100}
                onChange={(event) =>
                  setSpecs(
                    specs.map((item, i) =>
                      i === index ? { ...item, label: event.target.value } : item,
                    ),
                  )
                }
              />
            </label>
            <label>
              Value
              <input
                value={row.value}
                required
                maxLength={240}
                onChange={(event) =>
                  setSpecs(
                    specs.map((item, i) =>
                      i === index ? { ...item, value: event.target.value } : item,
                    ),
                  )
                }
              />
            </label>
            <button
              className="button outline small"
              type="button"
              onClick={() => setSpecs(specs.filter((_, i) => i !== index))}
            >
              Remove
            </button>
          </div>
        ))}
        <button
          className="button outline small"
          type="button"
          disabled={specs.length >= 50}
          onClick={() => setSpecs([...specs, { label: "", value: "" }])}
        >
          Add specification
        </button>
      </fieldset>
      <fieldset className="full editor-rows">
        <legend>Variants</legend>
        <input type="hidden" name="variants" value={JSON.stringify(variants)} />
        {variants.map((row, index) => (
          <div className="editor-row" key={index}>
            {(["ram", "storage", "colour"] as const).map((key, i) => (
              <label key={key}>
                {["RAM", "Storage", "Colour"][i]}
                <input
                  value={row[key]}
                  maxLength={key === "colour" ? 60 : 40}
                  onChange={(event) =>
                    setVariants(
                      variants.map((item, j) =>
                        j === index ? { ...item, [key]: event.target.value } : item,
                      ),
                    )
                  }
                />
              </label>
            ))}
            <button
              className="button outline small"
              type="button"
              onClick={() => setVariants(variants.filter((_, i) => i !== index))}
            >
              Remove
            </button>
          </div>
        ))}
        <button
          className="button outline small"
          type="button"
          disabled={variants.length >= 50}
          onClick={() => setVariants([...variants, { ram: "", storage: "", colour: "" }])}
        >
          Add variant
        </button>
      </fieldset>
    </>
  );
}
export function ProductImages({
  old,
  choices,
}: {
  old: string[];
  choices: { url: string; name: string }[];
}) {
  const [selected, setSelected] = useState(old);
  const [choice, setChoice] = useState("");
  return (
    <fieldset className="full editor-rows">
      <legend>Product images</legend>
      <input type="hidden" name="images" value={selected.join("\n")} />
      {selected.length > 0 && (
        <ol>
          {selected.map((url, index) => (
            <li key={url + index}>
              <a href={url}>
                {choices.find((image) => image.url === url)?.name || "Image " + (index + 1)}
              </a>{" "}
              <button
                type="button"
                className="button outline small"
                onClick={() => setSelected(selected.filter((_, i) => i !== index))}
              >
                Remove
              </button>
            </li>
          ))}
        </ol>
      )}
      <div className="editor-row">
        <label>
          Choose from the media library
          <select value={choice} onChange={(event) => setChoice(event.target.value)}>
            <option value="">Select an image</option>
            {choices
              .filter((image) => !selected.includes(image.url))
              .map((image) => (
                <option key={image.url} value={image.url}>
                  {image.name}
                </option>
              ))}
          </select>
        </label>
        <button
          className="button outline small"
          type="button"
          disabled={!choice || selected.length >= 12}
          onClick={() => {
            setSelected([...selected, choice]);
            setChoice("");
          }}
        >
          Add image
        </button>
      </div>
      <p>
        <Link href="/admin/media">Open the media library</Link> to upload additional photos in
        separate batches.
      </p>
      <label>
        Upload images
        <input name="uploads" type="file" multiple accept="image/jpeg,image/png,image/webp" />
        <small>JPEG, PNG or WebP. Keep each form submission under 3.5 MB total.</small>
      </label>
    </fieldset>
  );
}
