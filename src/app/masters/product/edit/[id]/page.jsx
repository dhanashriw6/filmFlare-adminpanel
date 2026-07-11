"use client";
import { useState, useRef, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import DashboardLayout from "@/app/components/DashboardLayout";
import { getUploadUrl } from "@/api/documents";
import { getProduct, updateProduct } from "@/api/product";
import { getProductMaster } from "@/api/productMaster";

const PRODUCT_TYPES = ["physical", "digital", "service"];
const CURRENCIES = ["INR", "USD", "EUR", "GBP"];
const INPUT_TYPES = ["select", "radio", "checkbox", "text", "number"];
const SLUG_OPTIONS = [
  { label: "USB Drive", value: "usb-drive" },
  { label: "Hard Disk", value: "hard-disk" },
  { label: "Editing Package", value: "editing-package" },
  { label: "Reels", value: "reels" },
];

const slugify = (str) =>
    str
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)+/g, "");

const EditProduct = () => {
    const router = useRouter();
    const params = useParams();
    const productId = params?.id;
    const fileInputRef = useRef(null);

    const [loading, setLoading] = useState(false);
    const [fetching, setFetching] = useState(true);
    const [error, setError] = useState(null);
    const [success, setSuccess] = useState(false);
    const [slugTouched, setSlugTouched] = useState(true); // don't auto-slugify existing products

    const [form, setForm] = useState({
        name: "",
        slug: "",
        product_type: "physical",
        category_id: "",
        description: "",
        currency: "INR",
        tax_id: "",
        track_inventory: false,
        is_active: true,
        options: [],
    });

    const [categories, setCategories] = useState([]);
    const [categoriesLoading, setCategoriesLoading] = useState(true);

    // Images already saved on the product (loaded on fetch)
    const [existingImages, setExistingImages] = useState([]); // { id, key, document_type, url, removed }
    // New images picked in this session
    const [imageSlots, setImageSlots] = useState([]);

    useEffect(() => {
        getProductMaster()
            .then((res) => setCategories(res.data?.data || res.data || []))
            .catch(() => { })
            .finally(() => setCategoriesLoading(false));
    }, []);

    useEffect(() => {
        if (!productId) return;
        getProduct(productId)
            .then((res) => {
                const p = res.data?.data?.product || res.data?.data || res.data || {};
                setForm({
                    name: p.name || "",
                    slug: p.slug || "",
                    product_type: p.product_type || "physical",
                    category_id: p.category_id ? String(p.category_id) : "",
                    description: p.description || "",
                    currency: p.currency || "INR",
                    tax_id: p.tax_id ? String(p.tax_id) : "",
                    track_inventory: p.track_inventory ?? false,
                    is_active: p.is_active ?? true,
                    options: (p.options || []).map((o) => ({
                        key: o.key || "",
                        label: o.label || "",
                        input_type: o.input_type || "select",
                        is_required: o.is_required ?? false,
                        values: (o.values || []).map((v) => ({ value: v.value || "", label: v.label || "" })),
                    })),
                });
                setExistingImages(
                    (p.images || []).map((img) => ({
                        id: img.id,
                        document_type: img.document_type,
                        url: img.url || null,
                        removed: false,
                    }))
                );
            })
            .catch(() => setError("Failed to load product. Please try again."))
            .finally(() => setFetching(false));
    }, [productId]);

    const setField = (key, value) => {
        setForm((f) => ({ ...f, [key]: value }));
        if (error) setError(null);
    };

    const handleNameChange = (value) => {
        setForm((f) => ({
            ...f,
            name: value,
            slug: slugTouched ? f.slug : slugify(value),
        }));
        if (error) setError(null);
    };

    // ── Options ───────────────────────────────────────────────────
    const addOption = () =>
        setForm((f) => ({
            ...f,
            options: [
                ...f.options,
                { key: "", label: "", input_type: "select", is_required: false, values: [] },
            ],
        }));

    const removeOption = (i) =>
        setForm((f) => ({ ...f, options: f.options.filter((_, idx) => idx !== i) }));

    const updateOption = (i, key, value) =>
        setForm((f) => ({
            ...f,
            options: f.options.map((o, idx) => (idx === i ? { ...o, [key]: value } : o)),
        }));

    const addOptionValue = (optIdx) =>
        setForm((f) => ({
            ...f,
            options: f.options.map((o, idx) =>
                idx === optIdx ? { ...o, values: [...o.values, { value: "", label: "" }] } : o
            ),
        }));

    const removeOptionValue = (optIdx, valIdx) =>
        setForm((f) => ({
            ...f,
            options: f.options.map((o, idx) =>
                idx === optIdx ? { ...o, values: o.values.filter((_, vI) => vI !== valIdx) } : o
            ),
        }));

    const updateOptionValue = (optIdx, valIdx, key, value) =>
        setForm((f) => ({
            ...f,
            options: f.options.map((o, idx) =>
                idx === optIdx
                    ? {
                        ...o,
                        values: o.values.map((v, vI) => (vI === valIdx ? { ...v, [key]: value } : v)),
                    }
                    : o
            ),
        }));

    // ── Existing images ───────────────────────────────────────────
    const removeExistingImage = (imgId) => {
        setExistingImages((prev) => prev.map((img) => (img.id === imgId ? { ...img, removed: true } : img)));
    };

    const restoreExistingImage = (imgId) => {
        setExistingImages((prev) => prev.map((img) => (img.id === imgId ? { ...img, removed: false } : img)));
    };

    // ── New image upload ──────────────────────────────────────────
    const handleFilePick = (e) => {
        const files = Array.from(e.target.files || []);
        if (!files.length) return;
        const newSlots = files.map((file) => ({
            id: crypto.randomUUID(),
            file,
            preview: URL.createObjectURL(file),
            status: "idle",
            key: null,
        }));
        setImageSlots((prev) => [...prev, ...newSlots]);
        e.target.value = "";
        newSlots.forEach((slot) => uploadImage(slot));
    };

    const uploadImage = async (slot) => {
        setImageSlots((prev) => prev.map((s) => (s.id === slot.id ? { ...s, status: "uploading" } : s)));
        try {
            const res = await getUploadUrl({
                document_for: "product",
                document_type: "image",
                mimetype: slot.file.type || "image/jpeg",
                side: "front",
            });
            const { presignedUrl, key } = res.data.data;

            await fetch(presignedUrl, {
                method: "PUT",
                headers: { "Content-Type": slot.file.type || "image/jpeg" },
                body: slot.file,
            });

            setImageSlots((prev) => prev.map((s) => (s.id === slot.id ? { ...s, status: "done", key } : s)));
        } catch {
            setImageSlots((prev) => prev.map((s) => (s.id === slot.id ? { ...s, status: "error" } : s)));
        }
    };

    const retryUpload = (slot) => uploadImage(slot);

    const removeNewImage = (slot) => {
        URL.revokeObjectURL(slot.preview);
        setImageSlots((prev) => prev.filter((s) => s.id !== slot.id));
    };

    // ── Validation ────────────────────────────────────────────────
    const validate = () => {
        if (!form.name.trim()) return "Product name is required.";
        if (!form.slug.trim()) return "Slug is required.";
        if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(form.slug.trim())) return "Slug must be lowercase, alphanumeric, and hyphen-separated.";
        if (!form.category_id) return "Category is required.";
        if (!form.currency) return "Currency is required.";
        if (imageSlots.some((s) => s.status === "uploading")) return "Please wait for images to finish uploading.";
        if (imageSlots.some((s) => s.status === "error")) return "Some images failed to upload. Retry or remove them.";
        for (const opt of form.options) {
            if (!opt.key.trim()) return "Every option needs a key.";
            if (!opt.label.trim()) return "Every option needs a label.";
            if (opt.values.length === 0) return `Option "${opt.label || opt.key}" needs at least one value.`;
            for (const v of opt.values) {
                if (!v.value.trim() || !v.label.trim()) return `All values for "${opt.label || opt.key}" need a value and label.`;
            }
        }
        return null;
    };

    const handleSubmit = async () => {
        const err = validate();
        if (err) { setError(err); return; }
        try {
            setLoading(true);
            setError(null);

            // Removed existing images become "delete" entries; new uploads become "insert" entries.
            // Unremoved existing images are left out of the payload since they're unchanged on the product.
            const removedImages = existingImages
                .filter((img) => img.removed)
                .map((img) => ({ type: "delete", id: img.id }));
            const newImages = imageSlots
                .filter((s) => s.status === "done")
                .map((s) => ({ type: "insert", key: s.key, document_type: "image" }));

            const payload = {
                name: form.name.trim(),
                slug: form.slug.trim(),
                product_type: form.product_type,
                category_id: Number(form.category_id),
                description: form.description.trim() || undefined,
                currency: form.currency,
                tax_id: form.tax_id ? Number(form.tax_id) : undefined,
                track_inventory: form.track_inventory,
                is_active: form.is_active,
                options: form.options.map((o, oi) => ({
                    key: o.key.trim(),
                    label: o.label.trim(),
                    input_type: o.input_type,
                    is_required: o.is_required,
                    sort_order: oi,
                    values: o.values.map((v, vi) => ({
                        value: v.value.trim(),
                        label: v.label.trim(),
                        sort_order: vi,
                    })),
                })),
                images: [...removedImages, ...newImages],
            };

            await updateProduct(productId, payload);
            setSuccess(true);
            setTimeout(() => router.push("/masters/product"), 1200);
        } catch (err) {
            setError(err?.response?.data?.message || "Failed to update product. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <DashboardLayout>
            <div className="pr-page">
                <button className="pr-back" onClick={() => router.back()}>
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                        <path d="M10 3L5 8l5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    Back to Products
                </button>

                <div className="pr-card">
                    <div className="pr-card-accent" />
                    <div className="pr-card-body">

                        <div className="pr-card-header">
                            <div className="pr-icon-wrap">
                                <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
                                    <path d="M14 3.5l4.5 4.5-10 10L4 19l1-4.5 9-11z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
                                </svg>
                            </div>
                            <div>
                                <h2 className="pr-title">Edit Product</h2>
                                <p className="pr-subtitle">Update the details of this product</p>
                            </div>
                        </div>

                        {success && (
                            <div className="pr-alert pr-alert--success">
                                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                                    <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.5" />
                                    <path d="M5 8l2 2 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                                Product updated! Redirecting…
                            </div>
                        )}

                        {error && (
                            <div className="pr-alert pr-alert--error">
                                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                                    <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.5" />
                                    <path d="M8 5v3.5M8 11h.01" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                                </svg>
                                {error}
                            </div>
                        )}

                        {fetching ? (
                            <div className="pr-fetch-state">
                                <span className="pr-spinner" />
                                Loading product…
                            </div>
                        ) : (
                            <>
                                {/* ── Basic Info ── */}
                                <div className="pr-section-label">Basic info</div>

                                <div className="pr-field">
                                    <label className="pr-label" htmlFor="pr-name">
                                        Product name <span className="pr-required">*</span>
                                    </label>
                                    <input
                                        id="pr-name"
                                        className="pr-input"
                                        type="text"
                                        placeholder="e.g. USB Drive"
                                        value={form.name}
                                        onChange={(e) => handleNameChange(e.target.value)}
                                        disabled={loading || success}
                                        autoFocus
                                    />
                                </div>

                                <div className="pr-field">
                                    <label className="pr-label" htmlFor="pr-slug">
                                        Slug <span className="pr-required">*</span>
                                    </label>
                                  <select
    id="pr-slug"
    className="pr-input pr-select"
    value={form.slug}
    onChange={(e) => {
        setSlugTouched(true);
        setField("slug", e.target.value);
    }}
    disabled={loading || success}
>
    <option value="">Select slug...</option>
    {SLUG_OPTIONS.map((item) => (
        <option key={item.value} value={item.value}>
            {item.label}
        </option>
    ))}
</select>
                                </div>

                                <div className="pr-field">
                                    <label className="pr-label" htmlFor="pr-desc">Description</label>
                                    <textarea
                                        id="pr-desc"
                                        className="pr-input pr-textarea"
                                        placeholder="e.g. Fast USB 3.0 flash drive"
                                        value={form.description}
                                        onChange={(e) => setField("description", e.target.value)}
                                        disabled={loading || success}
                                        rows={3}
                                    />
                                </div>

                                <div className="pr-row">
                                    <div className="pr-field">
                                        <label className="pr-label" htmlFor="pr-cat">
                                            Category <span className="pr-required">*</span>
                                        </label>
                                        <select
                                            id="pr-cat"
                                            className="pr-input pr-select"
                                            value={form.category_id}
                                            onChange={(e) => setField("category_id", e.target.value)}
                                            disabled={loading || success || categoriesLoading}
                                        >
                                            <option value="">{categoriesLoading ? "Loading…" : "Select category…"}</option>
                                            {categories.map((cat) => (
                                                <option key={cat.id} value={cat.id}>{cat.name}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="pr-field">
                                        <label className="pr-label" htmlFor="pr-type">Product type</label>
                                        <select
                                            id="pr-type"
                                            className="pr-input pr-select"
                                            value={form.product_type}
                                            onChange={(e) => setField("product_type", e.target.value)}
                                            disabled={loading || success}
                                        >
                                            {PRODUCT_TYPES.map((t) => (
                                                <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>

                                {/* ── Pricing & inventory ── */}
                                <div className="pr-section-label">Pricing & inventory</div>

                                <div className="pr-row">
                                    <div className="pr-field">
                                        <label className="pr-label" htmlFor="pr-currency">
                                            Currency <span className="pr-required">*</span>
                                        </label>
                                        <select
                                            id="pr-currency"
                                            className="pr-input pr-select"
                                            value={form.currency}
                                            onChange={(e) => setField("currency", e.target.value)}
                                            disabled={loading || success}
                                        >
                                            {CURRENCIES.map((c) => (
                                                <option key={c} value={c}>{c}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="pr-field">
                                        <label className="pr-label" htmlFor="pr-tax">Tax ID</label>
                                        <input
                                            id="pr-tax"
                                            className="pr-input"
                                            type="number"
                                            min="1"
                                            placeholder="Optional"
                                            value={form.tax_id}
                                            onChange={(e) => setField("tax_id", e.target.value)}
                                            disabled={loading || success}
                                        />
                                    </div>
                                </div>

                                <div className="pr-row">
                                    <div className="pr-field">
                                        <label className="pr-label">Track inventory</label>
                                        <button
                                            type="button"
                                            className={`pr-toggle ${form.track_inventory ? "pr-toggle--on" : "pr-toggle--off"}`}
                                            onClick={() => setField("track_inventory", !form.track_inventory)}
                                            disabled={loading || success}
                                        >
                                            <span className="pr-toggle-thumb" />
                                            <span>{form.track_inventory ? "Tracked" : "Not tracked"}</span>
                                        </button>
                                    </div>
                                    <div className="pr-field">
                                        <label className="pr-label">Status</label>
                                        <button
                                            type="button"
                                            className={`pr-toggle ${form.is_active ? "pr-toggle--on" : "pr-toggle--off"}`}
                                            onClick={() => setField("is_active", !form.is_active)}
                                            disabled={loading || success}
                                        >
                                            <span className="pr-toggle-thumb" />
                                            <span>{form.is_active ? "Active" : "Inactive"}</span>
                                        </button>
                                    </div>
                                </div>

                                {/* ── Options ── */}
                                <div className="pr-section-row">
                                    <div className="pr-section-label">Options</div>
                                    <button type="button" className="pr-add-btn" onClick={addOption} disabled={loading || success}>
                                        <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
                                            <path d="M6.5 1v11M1 6.5h11" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                                        </svg>
                                        Add option
                                    </button>
                                </div>

                                {form.options.length === 0 && (
                                    <p className="pr-empty-hint">No options yet — add one if this product has variants like size or capacity.</p>
                                )}

                                <div className="pr-options">
                                    {form.options.map((opt, oi) => (
                                        <div key={oi} className="pr-option-card">
                                            <div className="pr-option-header">
                                                <div className="pr-option-fields">
                                                    <input
                                                        className="pr-input pr-input--sm"
                                                        type="text"
                                                        placeholder="Key (e.g. capacity)"
                                                        value={opt.key}
                                                        onChange={(e) => updateOption(oi, "key", e.target.value)}
                                                        disabled={loading || success}
                                                    />
                                                    <input
                                                        className="pr-input pr-input--sm"
                                                        type="text"
                                                        placeholder="Label (e.g. Capacity)"
                                                        value={opt.label}
                                                        onChange={(e) => updateOption(oi, "label", e.target.value)}
                                                        disabled={loading || success}
                                                    />
                                                    <select
                                                        className="pr-input pr-select pr-input--sm"
                                                        value={opt.input_type}
                                                        onChange={(e) => updateOption(oi, "input_type", e.target.value)}
                                                        disabled={loading || success}
                                                    >
                                                        {INPUT_TYPES.map((t) => (
                                                            <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>
                                                        ))}
                                                    </select>
                                                </div>
                                                <button type="button" className="pr-remove-btn" onClick={() => removeOption(oi)} disabled={loading || success} aria-label="Remove option">
                                                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                                                        <path d="M2 7h10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                                                    </svg>
                                                </button>
                                            </div>

                                            <label className="pr-checkbox">
                                                <input
                                                    type="checkbox"
                                                    checked={opt.is_required}
                                                    onChange={(e) => updateOption(oi, "is_required", e.target.checked)}
                                                    disabled={loading || success}
                                                />
                                                Required
                                            </label>

                                            <div className="pr-values">
                                                {opt.values.map((val, vi) => (
                                                    <div key={vi} className="pr-value-row">
                                                        <input
                                                            className="pr-input pr-input--sm"
                                                            type="text"
                                                            placeholder="Value (e.g. 32gb)"
                                                            value={val.value}
                                                            onChange={(e) => updateOptionValue(oi, vi, "value", e.target.value)}
                                                            disabled={loading || success}
                                                        />
                                                        <input
                                                            className="pr-input pr-input--sm"
                                                            type="text"
                                                            placeholder="Label (e.g. 32 GB)"
                                                            value={val.label}
                                                            onChange={(e) => updateOptionValue(oi, vi, "label", e.target.value)}
                                                            disabled={loading || success}
                                                        />
                                                        <button type="button" className="pr-remove-btn pr-remove-btn--sm" onClick={() => removeOptionValue(oi, vi)} disabled={loading || success} aria-label="Remove value">
                                                            <svg width="12" height="12" viewBox="0 0 14 14" fill="none">
                                                                <path d="M2 7h10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                                                            </svg>
                                                        </button>
                                                    </div>
                                                ))}
                                                <button type="button" className="pr-add-value-btn" onClick={() => addOptionValue(oi)} disabled={loading || success}>
                                                    + Add value
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                {/* ── Images ── */}
                                <div className="pr-section-label">Product images</div>

                                {existingImages.length > 0 && (
                                    <div className="pr-img-grid">
                                        {existingImages.map((img) => (
                                            <div key={img.id} className={`pr-img-tile ${img.removed ? "pr-img-tile--removed" : ""}`}>
                                                {img.url ? (
                                                    <img src={img.url} alt="" className="pr-img-thumb" />
                                                ) : (
                                                    <div className="pr-img-placeholder">
                                                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                                                            <rect x="3" y="5" width="18" height="14" rx="2.5" stroke="currentColor" strokeWidth="1.5" />
                                                            <circle cx="8.5" cy="10.5" r="1.5" stroke="currentColor" strokeWidth="1.5" />
                                                        </svg>
                                                    </div>
                                                )}
                                                {img.removed && (
                                                    <div className="pr-img-overlay pr-img-overlay--removed">Removed</div>
                                                )}
                                                <div className="pr-img-actions">
                                                    {img.removed ? (
                                                        <button type="button" className="pr-img-btn pr-img-btn--retry" onClick={() => restoreExistingImage(img.id)} title="Undo remove">
                                                            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                                                                <path d="M10 6A4 4 0 112 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                                                                <path d="M10 3v3h-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                                                            </svg>
                                                        </button>
                                                    ) : (
                                                        <button type="button" className="pr-img-btn pr-img-btn--remove" onClick={() => removeExistingImage(img.id)} title="Remove" disabled={loading || success}>
                                                            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                                                                <path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                                                            </svg>
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                <div
                                    className="pr-dropzone"
                                    onClick={() => !loading && !success && fileInputRef.current?.click()}
                                    onDragOver={(e) => e.preventDefault()}
                                    onDrop={(e) => {
                                        e.preventDefault();
                                        const dt = e.dataTransfer;
                                        if (dt.files.length) handleFilePick({ target: { files: dt.files, value: "" } });
                                    }}
                                >
                                    <input
                                        ref={fileInputRef}
                                        type="file"
                                        accept="image/jpeg,image/png,image/webp"
                                        multiple
                                        style={{ display: "none" }}
                                        onChange={handleFilePick}
                                        disabled={loading || success}
                                    />
                                    <div className="pr-dropzone-icon">
                                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                                            <rect x="3" y="5" width="18" height="14" rx="2.5" stroke="currentColor" strokeWidth="1.5" />
                                            <circle cx="8.5" cy="10.5" r="1.5" stroke="currentColor" strokeWidth="1.5" />
                                            <path d="M3 16l4.5-4.5 3 3 3-3 4.5 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                                        </svg>
                                    </div>
                                    <p className="pr-dropzone-title">Click or drag to add more images</p>
                                    <p className="pr-dropzone-hint">JPEG, PNG, WEBP — multiple allowed</p>
                                </div>

                                {imageSlots.length > 0 && (
                                    <div className="pr-img-grid">
                                        {imageSlots.map((slot) => (
                                            <div key={slot.id} className={`pr-img-tile pr-img-tile--${slot.status}`}>
                                                <img src={slot.preview} alt="" className="pr-img-thumb" />

                                                {slot.status === "uploading" && (
                                                    <div className="pr-img-overlay">
                                                        <span className="pr-spinner pr-spinner--white" />
                                                    </div>
                                                )}

                                                {slot.status === "error" && (
                                                    <div className="pr-img-overlay pr-img-overlay--error">
                                                        <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                                                            <circle cx="9" cy="9" r="8" stroke="#fff" strokeWidth="1.5" />
                                                            <path d="M9 5v4M9 12h.01" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" />
                                                        </svg>
                                                    </div>
                                                )}

                                                {slot.status === "done" && (
                                                    <div className="pr-img-badge">
                                                        <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                                                            <path d="M2 5l2 2 4-4" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                                                        </svg>
                                                    </div>
                                                )}

                                                <div className="pr-img-actions">
                                                    {slot.status === "error" && (
                                                        <button type="button" className="pr-img-btn pr-img-btn--retry" onClick={() => retryUpload(slot)} title="Retry">
                                                            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                                                                <path d="M10 6A4 4 0 112 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                                                                <path d="M10 3v3h-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                                                            </svg>
                                                        </button>
                                                    )}
                                                    <button type="button" className="pr-img-btn pr-img-btn--remove" onClick={() => removeNewImage(slot)} title="Remove">
                                                        <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                                                            <path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                                                        </svg>
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                <div className="pr-actions">
                                    <button className="pr-btn pr-btn--ghost" onClick={() => router.back()} disabled={loading || success}>
                                        Cancel
                                    </button>
                                    <button
                                        className="pr-btn pr-btn--primary"
                                        onClick={handleSubmit}
                                        disabled={loading || success || !form.name.trim()}
                                    >
                                        {loading ? (
                                            <><span className="pr-spinner" />Saving…</>
                                        ) : (
                                            <>
                                                <svg width="15" height="15" viewBox="0 0 15 15" fill="none">
                                                    <path d="M2 7.5l3.5 3.5L13 3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                                </svg>
                                                Save Changes
                                            </>
                                        )}
                                    </button>
                                </div>
                            </>
                        )}

                    </div>
                </div>

                <style>{`
          .pr-page { display: flex; flex-direction: column; gap: 1.25rem;}

          .pr-back { display: inline-flex; align-items: center; gap: 0.4rem; background: none; border: none; cursor: pointer; font-size: 0.8125rem; font-weight: 600; color: var(--color-gray); padding: 0; transition: color 0.15s; }
          .pr-back:hover { color: var(--color-midnight-blue); }

          .pr-card { background: var(--color-white, #fffefa); border-radius: 16px; border: 1px solid rgba(17,18,18,0.07); box-shadow: 0 4px 20px rgba(0,0,0,0.06); position: relative; overflow: hidden; }
          .pr-card-accent { position: absolute; top: 0; left: 0; right: 0; height: 4px; background: linear-gradient(90deg, var(--color-orange), var(--color-khaki, #ffe24f)); border-radius: 16px 16px 0 0; }
          .pr-card-body { padding: 1.75rem; display: flex; flex-direction: column; gap: 1.1rem; }

          .pr-card-header { display: flex; align-items: center; gap: 0.9rem; }
          .pr-icon-wrap { width: 46px; height: 46px; border-radius: 12px; background: var(--color-cornsilk, #fff8e0); border: 1.5px solid rgba(255,174,0,0.25); display: flex; align-items: center; justify-content: center; color: var(--color-orange); flex-shrink: 0; }
          .pr-title { font-size: 1.15rem; font-weight: 800; color: var(--color-midnight-blue); margin: 0 0 2px; letter-spacing: -0.01em; }
          .pr-subtitle { font-size: 0.8rem; color: var(--color-gray); margin: 0; }

          .pr-alert { display: flex; align-items: center; gap: 0.5rem; padding: 0.65rem 0.9rem; border-radius: 10px; font-size: 0.8125rem; font-weight: 500; line-height: 1.4; }
          .pr-alert--success { background: #f0fdf4; border: 1px solid #bbf7d0; color: #15803d; }
          .pr-alert--error { background: #fef2f2; border: 1px solid #fecaca; color: #dc2626; }

          .pr-fetch-state { display: flex; align-items: center; gap: 0.6rem; padding: 2rem 0; justify-content: center; color: var(--color-gray); font-size: 0.875rem; }

          .pr-section-label { font-size: 0.72rem; font-weight: 700; letter-spacing: 0.07em; text-transform: uppercase; color: var(--color-gray); }
          .pr-section-row { display: flex; align-items: center; justify-content: space-between; }
          .pr-row { display: grid; grid-template-columns: 1fr 1fr; gap: 0.85rem; }
          .pr-field { display: flex; flex-direction: column; gap: 0.35rem; }
          .pr-label { font-size: 0.8125rem; font-weight: 600; color: var(--color-dark-slate-gray); }
          .pr-required { color: #ef4444; }
          .pr-empty-hint { font-size: 0.8125rem; color: var(--color-gray); margin: 0; }

          .pr-input { width: 100%; padding: 0 0.9rem; border: 1.5px solid #e5e7eb; border-radius: 10px; font-size: 0.9375rem; color: var(--color-midnight-blue); background: var(--color-ivory, #fffef5); outline: none; transition: border-color 0.18s, box-shadow 0.18s; box-sizing: border-box; font-family: inherit; }
          .pr-input:not(.pr-textarea) { height: 46px; }
          .pr-input--sm { height: 40px; font-size: 0.875rem; }
          .pr-textarea { padding: 0.7rem 0.9rem; resize: vertical; min-height: 46px; line-height: 1.4; }
          .pr-input::placeholder { color: var(--color-silver); }
          .pr-input:hover { border-color: #d1d5db; }
          .pr-input:focus { border-color: var(--color-orange); box-shadow: 0 0 0 3px rgba(255,174,0,0.15); background: #ffffff; }
          .pr-input:disabled { opacity: 0.6; cursor: not-allowed; }
          .pr-select { cursor: pointer; padding-right: 2rem; appearance: none; background-image: url("data:image/svg+xml,%3Csvg width='10' height='6' viewBox='0 0 10 6' fill='none' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M1 1l4 4 4-4' stroke='%23888' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E"); background-repeat: no-repeat; background-position: right 0.75rem center; }

          .pr-toggle { display: inline-flex; align-items: center; gap: 0.5rem; height: 46px; padding: 0 1rem; border-radius: 10px; border: 1.5px solid #e5e7eb; background: var(--color-ivory, #fffef5); cursor: pointer; font-size: 0.875rem; font-weight: 600; transition: border-color 0.18s, background 0.18s; width: 100%; }
          .pr-toggle:disabled { opacity: 0.6; cursor: not-allowed; }
          .pr-toggle--on { border-color: rgba(255,174,0,0.5); background: var(--color-cornsilk, #fff8e0); color: var(--color-orange); }
          .pr-toggle--off { color: var(--color-gray); }
          .pr-toggle-thumb { width: 32px; height: 18px; border-radius: 9px; background: #e5e7eb; position: relative; transition: background 0.2s; flex-shrink: 0; }
          .pr-toggle--on .pr-toggle-thumb { background: var(--color-orange); }
          .pr-toggle-thumb::after { content: ''; position: absolute; top: 2px; left: 2px; width: 14px; height: 14px; border-radius: 50%; background: #fff; transition: transform 0.2s; }
          .pr-toggle--on .pr-toggle-thumb::after { transform: translateX(14px); }

          .pr-add-btn { display: inline-flex; align-items: center; gap: 0.35rem; background: none; border: none; cursor: pointer; font-size: 0.8rem; font-weight: 700; color: var(--color-orange); padding: 0; transition: opacity 0.15s; }
          .pr-add-btn:hover:not(:disabled) { opacity: 0.75; }
          .pr-add-btn:disabled { opacity: 0.4; cursor: not-allowed; }

          .pr-options { display: flex; flex-direction: column; gap: 0.75rem; }
          .pr-option-card { border: 1.5px solid #e5e7eb; border-radius: 12px; padding: 0.9rem; background: var(--color-ivory, #fffef5); display: flex; flex-direction: column; gap: 0.6rem; }
          .pr-option-header { display: flex; align-items: flex-start; gap: 0.6rem; }
          .pr-option-fields { flex: 1; display: grid; grid-template-columns: 1fr 1fr 0.8fr; gap: 0.5rem; }
          .pr-checkbox { display: inline-flex; align-items: center; gap: 0.4rem; font-size: 0.8125rem; font-weight: 600; color: var(--color-dark-slate-gray); cursor: pointer; width: fit-content; }
          .pr-checkbox input { width: 15px; height: 15px; accent-color: var(--color-orange); cursor: pointer; }

          .pr-values { display: flex; flex-direction: column; gap: 0.4rem; padding-top: 0.3rem; border-top: 1px dashed #e5e7eb; }
          .pr-value-row { display: flex; align-items: center; gap: 0.5rem; }
          .pr-add-value-btn { align-self: flex-start; background: none; border: none; cursor: pointer; font-size: 0.75rem; font-weight: 700; color: var(--color-orange); padding: 0.2rem 0; }
          .pr-add-value-btn:hover:not(:disabled) { opacity: 0.75; }

          .pr-remove-btn { width: 34px; height: 34px; border-radius: 8px; border: 1.5px solid #fecaca; background: #fef2f2; color: #dc2626; display: flex; align-items: center; justify-content: center; cursor: pointer; flex-shrink: 0; transition: background 0.15s; }
          .pr-remove-btn:hover:not(:disabled) { background: #fee2e2; }
          .pr-remove-btn:disabled { opacity: 0.4; cursor: not-allowed; }
          .pr-remove-btn--sm { width: 30px; height: 30px; flex-shrink: 0; }

          .pr-dropzone { border: 1.5px dashed #d1d5db; border-radius: 12px; background: var(--color-ivory, #fffef5); padding: 1.5rem 1rem; display: flex; flex-direction: column; align-items: center; gap: 0.35rem; cursor: pointer; transition: border-color 0.18s, background 0.18s; }
          .pr-dropzone:hover { border-color: var(--color-orange); background: var(--color-cornsilk, #fff8e0); }
          .pr-dropzone-icon { color: var(--color-gray); opacity: 0.7; }
          .pr-dropzone-title { font-size: 0.875rem; font-weight: 600; color: var(--color-dark-slate-gray); margin: 0; }
          .pr-dropzone-hint { font-size: 0.75rem; color: var(--color-silver); margin: 0; }

          .pr-img-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(90px, 1fr)); gap: 0.6rem; }
          .pr-img-tile { position: relative; border-radius: 10px; overflow: hidden; aspect-ratio: 1; border: 1.5px solid #e5e7eb; }
          .pr-img-tile--uploading { opacity: 0.8; }
          .pr-img-tile--error { border-color: #fecaca; }
          .pr-img-tile--done { border-color: rgba(255,174,0,0.4); }
          .pr-img-tile--removed { opacity: 0.5; border-color: #fecaca; }
          .pr-img-thumb { width: 100%; height: 100%; object-fit: cover; display: block; }
          .pr-img-placeholder { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; background: var(--color-linen, #f7f4e9); color: var(--color-silver); }
          .pr-img-overlay { position: absolute; inset: 0; background: rgba(0,0,0,0.45); display: flex; align-items: center; justify-content: center; }
          .pr-img-overlay--error { background: rgba(220,38,38,0.6); }
          .pr-img-overlay--removed { background: rgba(220,38,38,0.55); color: #fff; font-size: 0.7rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; }
          .pr-img-badge { position: absolute; top: 5px; left: 5px; width: 18px; height: 18px; border-radius: 50%; background: var(--color-orange); display: flex; align-items: center; justify-content: center; }
          .pr-img-actions { position: absolute; top: 4px; right: 4px; display: flex; gap: 3px; opacity: 0; transition: opacity 0.15s; }
          .pr-img-tile:hover .pr-img-actions { opacity: 1; }
          .pr-img-btn { width: 22px; height: 22px; border-radius: 6px; border: none; display: flex; align-items: center; justify-content: center; cursor: pointer; }
          .pr-img-btn--remove { background: rgba(220,38,38,0.85); color: #fff; }
          .pr-img-btn--retry { background: rgba(255,174,0,0.9); color: #111; }

          .pr-actions { display: flex; gap: 0.75rem; justify-content: flex-end; padding-top: 0.4rem; }
          .pr-btn { display: inline-flex; align-items: center; gap: 0.45rem; height: 44px; padding: 0 1.25rem; border-radius: 10px; font-size: 0.875rem; font-weight: 700; cursor: pointer; transition: background 0.18s, transform 0.12s, opacity 0.15s; border: none; }
          .pr-btn:disabled { opacity: 0.55; cursor: not-allowed; }
          .pr-btn:active:not(:disabled) { transform: scale(0.97); }
          .pr-btn--primary { background: var(--color-orange); color: var(--color-midnight-blue); }
          .pr-btn--primary:hover:not(:disabled) { background: #e09a00; }
          .pr-btn--ghost { background: transparent; color: var(--color-dark-slate-gray); border: 1.5px solid #e5e7eb; }
          .pr-btn--ghost:hover:not(:disabled) { background: var(--color-linen); border-color: #d1d5db; }

          .pr-spinner { width: 16px; height: 16px; border: 2.5px solid rgba(17,18,18,0.2); border-top-color: var(--color-midnight-blue); border-radius: 50%; animation: pr-spin 0.7s linear infinite; flex-shrink: 0; }
          .pr-spinner--white { border-color: rgba(255,255,255,0.3); border-top-color: #fff; }
          @keyframes pr-spin { to { transform: rotate(360deg); } }

          @media (max-width: 640px) {
            .pr-row { grid-template-columns: 1fr; }
            .pr-option-fields { grid-template-columns: 1fr; }
          }
        `}</style>
            </div>
        </DashboardLayout>
    );
};

export default EditProduct;