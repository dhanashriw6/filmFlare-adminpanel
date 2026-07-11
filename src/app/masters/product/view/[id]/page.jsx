"use client";
import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import DashboardLayout from "@/app/components/DashboardLayout";
import { getProduct, archiveProduct } from "@/api/product";
import { getProductMaster } from "@/api/productMaster";

const ProductView = () => {
    const router = useRouter();
    const params = useParams();
    const productId = params?.id;

    const [product, setProduct] = useState(null);
    const [categoryName, setCategoryName] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [archiving, setArchiving] = useState(false);

    useEffect(() => {
        if (!productId) return;
        fetchProduct();
    }, [productId]);

    const fetchProduct = async () => {
        try {
            setLoading(true);
            setError(null);
            const [productRes, categoriesRes] = await Promise.all([
                getProduct(productId),
                getProductMaster().catch(() => ({ data: [] })),
            ]);
            const p = productRes.data?.data?.product || productRes.data?.data || productRes.data || {};
            setProduct(p);
            const categories = categoriesRes.data?.data || categoriesRes.data || [];
            setCategoryName(categories.find((c) => c.id === p.category_id)?.name || null);
        } catch (err) {
            setError("Failed to load product. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    const handleArchive = async () => {
        if (!product) return;
        if (!window.confirm(`Archive "${product.name}"? It will no longer be available for use.`)) return;
        try {
            setArchiving(true);
            await archiveProduct(product.id);
            router.push("/masters/product");
        } catch {
            setError("Failed to archive product. Please try again.");
        } finally {
            setArchiving(false);
        }
    };

    return (
        <DashboardLayout>
            <div className="pv-page">
                <button className="pv-back" onClick={() => router.back()}>
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                        <path d="M10 3L5 8l5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    Back to Products
                </button>

                {loading ? (
                    <div className="pv-card">
                        <div className="pv-fetch-state">
                            <span className="pv-spinner" />
                            Loading product…
                        </div>
                    </div>
                ) : error ? (
                    <div className="pv-card">
                        <div className="pv-fetch-state pv-fetch-state--error">
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.5" />
                                <path d="M12 8v4M12 16h.01" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                            </svg>
                            <span>{error}</span>
                            <button className="pv-retry-btn" onClick={fetchProduct}>Retry</button>
                        </div>
                    </div>
                ) : (
                    <>
                        <div className="pv-card">
                            <div className="pv-card-accent" />
                            <div className="pv-card-body">

                                {/* Header */}
                                <div className="pv-header">
                                    <div className="pv-header-left">
                                        <div className="pv-title-row">
                                            <h2 className="pv-title">{product.name}</h2>
                                            <span className={`pv-status-badge ${product.is_active ? "pv-status-badge--active" : "pv-status-badge--inactive"}`}>
                                                {product.is_active ? "Active" : "Inactive"}
                                            </span>
                                        </div>
                                        <p className="pv-slug">/{product.slug}</p>
                                    </div>
                                    <div className="pv-header-actions">
                                        <button
                                            className="pv-btn pv-btn--ghost"
                                            onClick={() => router.push(`/masters/product/edit/${product.id}`)}
                                        >
                                            <svg width="14" height="14" viewBox="0 0 22 22" fill="none">
                                                <path d="M14 3.5l4.5 4.5-10 10L4 19l1-4.5 9-11z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
                                            </svg>
                                            Edit
                                        </button>
                                        <button
                                            className="pv-btn pv-btn--danger"
                                            onClick={handleArchive}
                                            disabled={archiving}
                                        >
                                            {archiving ? "Archiving…" : "Archive"}
                                        </button>
                                    </div>
                                </div>

                                {product.description && (
                                    <p className="pv-description">{product.description}</p>
                                )}

                                {/* ── Info grid ── */}
                                <div className="pv-info-grid">
                                    <div className="pv-info-item">
                                        <span className="pv-info-label">Category</span>
                                        <span className="pv-info-value">{categoryName || "—"}</span>
                                    </div>
                                    <div className="pv-info-item">
                                        <span className="pv-info-label">Product type</span>
                                        <span className="pv-info-value pv-capitalize">{product.product_type || "—"}</span>
                                    </div>
                                    <div className="pv-info-item">
                                        <span className="pv-info-label">Currency</span>
                                        <span className="pv-info-value">{product.currency || "—"}</span>
                                    </div>
                                    <div className="pv-info-item">
                                        <span className="pv-info-label">Tax ID</span>
                                        <span className="pv-info-value">{product.tax_id ?? "—"}</span>
                                    </div>
                                    <div className="pv-info-item">
                                        <span className="pv-info-label">Track inventory</span>
                                        <span className="pv-info-value">{product.track_inventory ? "Yes" : "No"}</span>
                                    </div>
                                    {product.created_at && (
                                        <div className="pv-info-item">
                                            <span className="pv-info-label">Created</span>
                                            <span className="pv-info-value">{new Date(product.created_at).toLocaleDateString()}</span>
                                        </div>
                                    )}
                                    {product.updated_at && (
                                        <div className="pv-info-item">
                                            <span className="pv-info-label">Last updated</span>
                                            <span className="pv-info-value">{new Date(product.updated_at).toLocaleDateString()}</span>
                                        </div>
                                    )}
                                </div>

                                {/* ── Options ── */}
                                {product.options?.length > 0 && (
                                    <>
                                        <div className="pv-section-label">Options</div>

                                        <div className="pv-options">
                                            {product.options.map((opt) => (
                                                <div key={opt.id} className="pv-option-card">
                                                    <div className="pv-option-header">
                                                        <span className="pv-option-label">
                                                            {opt.label}
                                                        </span>

                                                        <span className="pv-option-meta">
                                                            {opt.input_type}
                                                            {opt.is_required && " • Required"}
                                                        </span>
                                                    </div>

                                                    <div className="pv-option-values">
                                                        {opt.values?.map((value) => (
                                                            <div
                                                                key={value.id}
                                                                className="pv-value-chip"
                                                                style={{
                                                                    display: "flex",
                                                                    alignItems: "center",
                                                                    gap: "8px",
                                                                }}
                                                            >
                                                                {opt.input_type === "color" &&
                                                                    value.meta?.hex && (
                                                                        <span
                                                                            style={{
                                                                                width: 14,
                                                                                height: 14,
                                                                                borderRadius: "50%",
                                                                                background: value.meta.hex,
                                                                                border: "1px solid #ddd",
                                                                            }}
                                                                        />
                                                                    )}

                                                                <span>{value.label}</span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </>
                                )}
                                {product.variants?.length > 0 && (
                                    <>
                                        <div className="pv-section-label">Variants</div>

                                        <div className="pv-options">
                                            {product.variants.map((variant) => (
                                                <div key={variant.id} className="pv-option-card">
                                                    <div className="pv-info-grid">

                                                        <div className="pv-info-item">
                                                            <span className="pv-info-label">Name</span>
                                                            <span className="pv-info-value">{variant.name}</span>
                                                        </div>

                                                        <div className="pv-info-item">
                                                            <span className="pv-info-label">SKU</span>
                                                            <span className="pv-info-value">{variant.sku}</span>
                                                        </div>

                                                        <div className="pv-info-item">
                                                            <span className="pv-info-label">Price</span>
                                                            <span className="pv-info-value">
                                                                {product.currency} {variant.price}
                                                            </span>
                                                        </div>

                                                        <div className="pv-info-item">
                                                            <span className="pv-info-label">Stock</span>
                                                            <span className="pv-info-value">
                                                                {variant.stock_quantity}
                                                            </span>
                                                        </div>

                                                        <div className="pv-info-item">
                                                            <span className="pv-info-label">Status</span>
                                                            <span className="pv-info-value">
                                                                {variant.is_active ? "Active" : "Inactive"}
                                                            </span>
                                                        </div>

                                                        <div className="pv-info-item">
                                                            <span className="pv-info-label">Sort Order</span>
                                                            <span className="pv-info-value">
                                                                {variant.sort_order}
                                                            </span>
                                                        </div>

                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </>
                                )}
                                {product.specifications && (
                                    <>
                                        <div className="pv-section-label">Specifications</div>
                                        <div className="pv-description">
                                            {product.specifications}
                                        </div>
                                    </>
                                )}

                                {/* ── Images ── */}
                                {product.images?.length > 0 && (
                                    <>
                                        <div className="pv-section-label">Images</div>
                                        <div className="pv-img-grid">
                                            {product.images.map((img, i) => (
                                                <div key={img.id ?? i} className="pv-img-tile">
                                                    {img.url ? (
                                                        <img src={img.url} alt="" className="pv-img-thumb" />
                                                    ) : (
                                                        <div className="pv-img-placeholder">
                                                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                                                                <rect x="3" y="5" width="18" height="14" rx="2.5" stroke="currentColor" strokeWidth="1.5" />
                                                                <circle cx="8.5" cy="10.5" r="1.5" stroke="currentColor" strokeWidth="1.5" />
                                                            </svg>
                                                        </div>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    </>
                                )}

                            </div>
                        </div>
                    </>
                )}

                <style>{`
          .pv-page { display: flex; flex-direction: column; gap: 1.25rem; }

          .pv-back { display: inline-flex; align-items: center; gap: 0.4rem; background: none; border: none; cursor: pointer; font-size: 0.8125rem; font-weight: 600; color: var(--color-gray); padding: 0; transition: color 0.15s; }
          .pv-back:hover { color: var(--color-midnight-blue); }

          .pv-card { background: var(--color-white, #fffefa); border-radius: 16px; border: 1px solid rgba(17,18,18,0.07); box-shadow: 0 4px 20px rgba(0,0,0,0.06); position: relative; overflow: hidden; }
          .pv-card-accent { position: absolute; top: 0; left: 0; right: 0; height: 4px; background: linear-gradient(90deg, var(--color-orange), var(--color-khaki, #ffe24f)); border-radius: 16px 16px 0 0; }
          .pv-card-body { padding: 1.75rem; display: flex; flex-direction: column; gap: 1.25rem; }

          .pv-fetch-state { display: flex; align-items: center; gap: 0.6rem; padding: 3rem 1rem; justify-content: center; color: var(--color-gray); font-size: 0.875rem; }
          .pv-fetch-state--error { color: #dc2626; flex-direction: column; }
          .pv-retry-btn { padding: 0.4rem 1rem; border: 1.5px solid #dc2626; border-radius: 8px; background: none; color: #dc2626; font-size: 0.8125rem; font-weight: 600; cursor: pointer; }
          .pv-retry-btn:hover { background: #fef2f2; }

          .pv-header { display: flex; align-items: flex-start; justify-content: space-between; gap: 1rem; flex-wrap: wrap; }
          .pv-header-left { display: flex; flex-direction: column; gap: 4px; }
          .pv-title-row { display: flex; align-items: center; gap: 0.6rem; flex-wrap: wrap; }
          .pv-title { font-size: 1.3rem; font-weight: 800; color: var(--color-midnight-blue); margin: 0; letter-spacing: -0.01em; }
          .pv-slug { font-size: 0.8125rem; color: var(--color-gray); margin: 0; font-family: ui-monospace, monospace; }
          .pv-header-actions { display: flex; gap: 0.6rem; }

          .pv-status-badge { display: inline-flex; align-items: center; gap: 0.35rem; padding: 0.2rem 0.65rem; border-radius: 999px; font-size: 0.75rem; font-weight: 700; }
          .pv-status-badge::before { content: ''; width: 6px; height: 6px; border-radius: 50%; }
          .pv-status-badge--active { background: #f0fdf4; color: #15803d; }
          .pv-status-badge--active::before { background: #22c55e; }
          .pv-status-badge--inactive { background: #f4f4f5; color: #71717a; }
          .pv-status-badge--inactive::before { background: #a1a1aa; }

          .pv-description { font-size: 0.9rem; color: var(--color-dark-slate-gray); line-height: 1.5; margin: 0; }

          .pv-info-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 1rem; padding: 1rem; background: var(--color-ivory, #fffef5); border: 1px solid #e5e7eb; border-radius: 12px; }
          .pv-info-item { display: flex; flex-direction: column; gap: 3px; }
          .pv-info-label { font-size: 0.7rem; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; color: var(--color-gray); }
          .pv-info-value { font-size: 0.9rem; font-weight: 600; color: var(--color-midnight-blue); }
          .pv-capitalize { text-transform: capitalize; }

          .pv-section-label { font-size: 0.72rem; font-weight: 700; letter-spacing: 0.07em; text-transform: uppercase; color: var(--color-gray); }

          .pv-options { display: flex; flex-direction: column; gap: 0.6rem; }
          .pv-option-card { border: 1.5px solid #e5e7eb; border-radius: 12px; padding: 0.85rem 0.9rem; background: var(--color-ivory, #fffef5); display: flex; flex-direction: column; gap: 0.5rem; }
          .pv-option-header { display: flex; align-items: center; justify-content: space-between; gap: 0.6rem; }
          .pv-option-label { font-size: 0.875rem; font-weight: 700; color: var(--color-midnight-blue); }
          .pv-option-meta { font-size: 0.75rem; color: var(--color-gray); text-transform: capitalize; }
          .pv-option-values { display: flex; flex-wrap: wrap; gap: 0.4rem; }
          .pv-value-chip { padding: 0.25rem 0.7rem; border-radius: 999px; background: var(--color-cornsilk, #fff8e0); border: 1px solid rgba(255,174,0,0.25); color: var(--color-dark-slate-gray); font-size: 0.78rem; font-weight: 600; }

          .pv-img-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(90px, 1fr)); gap: 0.6rem; }
          .pv-img-tile { position: relative; border-radius: 10px; overflow: hidden; aspect-ratio: 1; border: 1.5px solid #e5e7eb; }
          .pv-img-thumb { width: 100%; height: 100%; object-fit: cover; display: block; }
          .pv-img-placeholder { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; background: var(--color-linen, #f7f4e9); color: var(--color-silver); }

          .pv-btn { display: inline-flex; align-items: center; gap: 0.4rem; height: 38px; padding: 0 1rem; border-radius: 9px; font-size: 0.8125rem; font-weight: 700; cursor: pointer; transition: background 0.18s, transform 0.12s, opacity 0.15s; border: none; }
          .pv-btn:disabled { opacity: 0.55; cursor: not-allowed; }
          .pv-btn:active:not(:disabled) { transform: scale(0.97); }
          .pv-btn--ghost { background: transparent; color: var(--color-dark-slate-gray); border: 1.5px solid #e5e7eb; }
          .pv-btn--ghost:hover:not(:disabled) { background: var(--color-linen); border-color: #d1d5db; }
          .pv-btn--danger { background: #fef2f2; color: #dc2626; border: 1.5px solid #fecaca; }
          .pv-btn--danger:hover:not(:disabled) { background: #fee2e2; }

          .pv-spinner { width: 20px; height: 20px; border: 2.5px solid rgba(255,174,0,0.2); border-top-color: var(--color-orange); border-radius: 50%; animation: pv-spin 0.7s linear infinite; }
          @keyframes pv-spin { to { transform: rotate(360deg); } }
        `}</style>
            </div>
        </DashboardLayout>
    );
};

export default ProductView;