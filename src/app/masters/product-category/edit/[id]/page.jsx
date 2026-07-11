"use client";
import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import DashboardLayout from "@/app/components/DashboardLayout";
import { getProductMaster, updateProductMaster } from "@/api/productMaster";

const EditCategory = () => {
    const router = useRouter();
    const params = useParams();
    const categoryId = params?.id;

    const [loading, setLoading] = useState(false);
    const [fetching, setFetching] = useState(true);
    const [error, setError] = useState(null);
    const [success, setSuccess] = useState(false);

    const [form, setForm] = useState({
        name: "",
        description: "",
        is_active: true,
        parent_id: "",
    });

    const [parentCategories, setParentCategories] = useState([]);
    const [parentsLoading, setParentsLoading] = useState(true);

    useEffect(() => {
        if (!categoryId) return;

        getProductMaster()
            .then((res) => {
                const list = res.data?.data || res.data || [];
                setParentCategories(list);

                const current = list.find((c) => String(c.id) === String(categoryId));
                if (!current) {
                    setError("Category not found.");
                    return;
                }
                setForm({
                    name: current.name || "",
                    description: current.description || "",
                    is_active: current.is_active ?? true,
                    parent_id: current.parent_id ? String(current.parent_id) : "",
                });
            })
            .catch(() => setError("Failed to load category. Please try again."))
            .finally(() => {
                setFetching(false);
                setParentsLoading(false);
            });
    }, [categoryId]);

    const setField = (key, value) => {
        setForm((f) => ({ ...f, [key]: value }));
        if (error) setError(null);
    };

    // ── Validation ────────────────────────────────────────────────
    const validate = () => {
        if (!form.name.trim()) return "Category name is required.";
        if (form.name.trim().length > 100) return "Category name must be 100 characters or fewer.";
        if (form.description && form.description.length > 255) return "Description must be 255 characters or fewer.";
        if (form.parent_id && String(form.parent_id) === String(categoryId)) return "A category cannot be its own parent.";
        return null;
    };

    const handleSubmit = async () => {
        const err = validate();
        if (err) { setError(err); return; }
        try {
            setLoading(true);
            setError(null);
            const payload = {
                name: form.name.trim(),
                description: form.description.trim() || null,
                is_active: form.is_active,
                parent_id: form.parent_id ? Number(form.parent_id) : null,
            };

            await updateProductMaster(categoryId, payload);
            setSuccess(true);
            setTimeout(() => router.push("/masters/product-category"), 1200);
        } catch (err) {
            setError(err?.response?.data?.message || "Failed to update category. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <DashboardLayout>
            <div className="cc-page">
                {/* Back */}
                <button className="cc-back" onClick={() => router.back()}>
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                        <path d="M10 3L5 8l5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    Back to Categories
                </button>

                <div className="cc-card">
                    <div className="cc-card-accent" />
                    <div className="cc-card-body">

                        {/* Header */}
                        <div className="cc-card-header">
                            <div className="cc-icon-wrap">
                                <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
                                    <path d="M14 3.5l4.5 4.5-10 10L4 19l1-4.5 9-11z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
                                </svg>
                            </div>
                            <div>
                                <h2 className="cc-title">Edit Product Category</h2>
                                <p className="cc-subtitle">Update the details of this category</p>
                            </div>
                        </div>

                        {success && (
                            <div className="cc-alert cc-alert--success">
                                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                                    <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.5" />
                                    <path d="M5 8l2 2 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                                Category updated! Redirecting…
                            </div>
                        )}

                        {error && (
                            <div className="cc-alert cc-alert--error">
                                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                                    <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.5" />
                                    <path d="M8 5v3.5M8 11h.01" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                                </svg>
                                {error}
                            </div>
                        )}

                        {fetching ? (
                            <div className="cc-fetch-state">
                                <span className="cc-spinner" />
                                Loading category…
                            </div>
                        ) : (
                            <>
                                {/* ── Basic Info ── */}
                                <div className="cc-section-label">Basic info</div>

                                <div className="cc-field">
                                    <label className="cc-label" htmlFor="cat-name">
                                        Category name <span className="cc-required">*</span>
                                    </label>
                                    <input
                                        id="cat-name"
                                        className="cc-input"
                                        type="text"
                                        placeholder="e.g. Storage"
                                        value={form.name}
                                        maxLength={100}
                                        onChange={(e) => setField("name", e.target.value)}
                                        disabled={loading || success}
                                        autoFocus
                                    />
                                </div>

                                <div className="cc-field">
                                    <label className="cc-label" htmlFor="cat-desc">Description</label>
                                    <textarea
                                        id="cat-desc"
                                        className="cc-input cc-textarea"
                                        placeholder="e.g. USB & drives"
                                        value={form.description}
                                        maxLength={255}
                                        onChange={(e) => setField("description", e.target.value)}
                                        disabled={loading || success}
                                        rows={3}
                                    />
                                    <span className="cc-char-count">{form.description.length}/255</span>
                                </div>

                                <div className="cc-row">
                                    <div className="cc-field">
                                        <label className="cc-label" htmlFor="cat-parent">Parent category</label>
                                        <select
                                            id="cat-parent"
                                            className="cc-input cc-select"
                                            value={form.parent_id}
                                            onChange={(e) => setField("parent_id", e.target.value)}
                                            disabled={loading || success || parentsLoading}
                                        >
                                            <option value="">
                                                {parentsLoading ? "Loading…" : "Select Parent Category"}
                                            </option>
                                            {parentCategories
                                                .filter((cat) => String(cat.id) !== String(categoryId))
                                                .map((cat) => (
                                                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                                                ))}
                                        </select>
                                    </div>
                                    <div className="cc-field">
                                        <label className="cc-label">Status</label>
                                        <button
                                            type="button"
                                            className={`cc-toggle ${form.is_active ? "cc-toggle--on" : "cc-toggle--off"}`}
                                            onClick={() => setField("is_active", !form.is_active)}
                                            disabled={loading || success}
                                        >
                                            <span className="cc-toggle-thumb" />
                                            <span>{form.is_active ? "Active" : "Inactive"}</span>
                                        </button>
                                    </div>
                                </div>

                                {/* Actions */}
                                <div className="cc-actions">
                                    <button className="cc-btn cc-btn--ghost" onClick={() => router.back()} disabled={loading || success}>
                                        Cancel
                                    </button>
                                    <button
                                        className="cc-btn cc-btn--primary"
                                        onClick={handleSubmit}
                                        disabled={loading || success || !form.name.trim()}
                                    >
                                        {loading ? (
                                            <><span className="cc-spinner" />Saving…</>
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
          .cc-page { display: flex; flex-direction: column; gap: 1.25rem;}

          .cc-back { display: inline-flex; align-items: center; gap: 0.4rem; background: none; border: none; cursor: pointer; font-size: 0.8125rem; font-weight: 600; color: var(--color-gray); padding: 0; transition: color 0.15s; }
          .cc-back:hover { color: var(--color-midnight-blue); }

          .cc-card { background: var(--color-white, #fffefa); border-radius: 16px; border: 1px solid rgba(17,18,18,0.07); box-shadow: 0 4px 20px rgba(0,0,0,0.06); position: relative; overflow: hidden; }
          .cc-card-accent { position: absolute; top: 0; left: 0; right: 0; height: 4px; background: linear-gradient(90deg, var(--color-orange), var(--color-khaki, #ffe24f)); border-radius: 16px 16px 0 0; }
          .cc-card-body { padding: 1.75rem; display: flex; flex-direction: column; gap: 1.1rem; }

          .cc-card-header { display: flex; align-items: center; gap: 0.9rem; }
          .cc-icon-wrap { width: 46px; height: 46px; border-radius: 12px; background: var(--color-cornsilk, #fff8e0); border: 1.5px solid rgba(255,174,0,0.25); display: flex; align-items: center; justify-content: center; color: var(--color-orange); flex-shrink: 0; }
          .cc-title { font-size: 1.15rem; font-weight: 800; color: var(--color-midnight-blue); margin: 0 0 2px; letter-spacing: -0.01em; }
          .cc-subtitle { font-size: 0.8rem; color: var(--color-gray); margin: 0; }

          .cc-alert { display: flex; align-items: center; gap: 0.5rem; padding: 0.65rem 0.9rem; border-radius: 10px; font-size: 0.8125rem; font-weight: 500; line-height: 1.4; }
          .cc-alert--success { background: #f0fdf4; border: 1px solid #bbf7d0; color: #15803d; }
          .cc-alert--error { background: #fef2f2; border: 1px solid #fecaca; color: #dc2626; }

          .cc-fetch-state { display: flex; align-items: center; gap: 0.6rem; padding: 2rem 0; justify-content: center; color: var(--color-gray); font-size: 0.875rem; }

          .cc-section-label { font-size: 0.72rem; font-weight: 700; letter-spacing: 0.07em; text-transform: uppercase; color: var(--color-gray); }
          .cc-row { display: grid; grid-template-columns: 1fr 1fr; gap: 0.85rem; }
          .cc-field { display: flex; flex-direction: column; gap: 0.35rem; }
          .cc-label { font-size: 0.8125rem; font-weight: 600; color: var(--color-dark-slate-gray); }
          .cc-required { color: #ef4444; }

          .cc-input { width: 100%; padding: 0 0.9rem; border: 1.5px solid #e5e7eb; border-radius: 10px; font-size: 0.9375rem; color: var(--color-midnight-blue); background: var(--color-ivory, #fffef5); outline: none; transition: border-color 0.18s, box-shadow 0.18s; box-sizing: border-box; font-family: inherit; }
          .cc-input:not(.cc-textarea) { height: 46px; }
          .cc-textarea { padding: 0.7rem 0.9rem; resize: vertical; min-height: 46px; line-height: 1.4; }
          .cc-input::placeholder { color: var(--color-silver); }
          .cc-input:hover { border-color: #d1d5db; }
          .cc-input:focus { border-color: var(--color-orange); box-shadow: 0 0 0 3px rgba(255,174,0,0.15); background: #ffffff; }
          .cc-input:disabled { opacity: 0.6; cursor: not-allowed; }
          .cc-select { cursor: pointer; padding-right: 2rem; appearance: none; background-image: url("data:image/svg+xml,%3Csvg width='10' height='6' viewBox='0 0 10 6' fill='none' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M1 1l4 4 4-4' stroke='%23888' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E"); background-repeat: no-repeat; background-position: right 0.75rem center; }
          .cc-char-count { align-self: flex-end; font-size: 0.7rem; color: var(--color-silver); }

          .cc-toggle { display: inline-flex; align-items: center; gap: 0.5rem; height: 46px; padding: 0 1rem; border-radius: 10px; border: 1.5px solid #e5e7eb; background: var(--color-ivory, #fffef5); cursor: pointer; font-size: 0.875rem; font-weight: 600; transition: border-color 0.18s, background 0.18s; width: 100%; }
          .cc-toggle:disabled { opacity: 0.6; cursor: not-allowed; }
          .cc-toggle--on { border-color: rgba(255,174,0,0.5); background: var(--color-cornsilk, #fff8e0); color: var(--color-orange); }
          .cc-toggle--off { color: var(--color-gray); }
          .cc-toggle-thumb { width: 32px; height: 18px; border-radius: 9px; background: #e5e7eb; position: relative; transition: background 0.2s; flex-shrink: 0; }
          .cc-toggle--on .cc-toggle-thumb { background: var(--color-orange); }
          .cc-toggle-thumb::after { content: ''; position: absolute; top: 2px; left: 2px; width: 14px; height: 14px; border-radius: 50%; background: #fff; transition: transform 0.2s; }
          .cc-toggle--on .cc-toggle-thumb::after { transform: translateX(14px); }

          .cc-actions { display: flex; gap: 0.75rem; justify-content: flex-end; padding-top: 0.4rem; }
          .cc-btn { display: inline-flex; align-items: center; gap: 0.45rem; height: 44px; padding: 0 1.25rem; border-radius: 10px; font-size: 0.875rem; font-weight: 700; cursor: pointer; transition: background 0.18s, transform 0.12s, opacity 0.15s; border: none; }
          .cc-btn:disabled { opacity: 0.55; cursor: not-allowed; }
          .cc-btn:active:not(:disabled) { transform: scale(0.97); }
          .cc-btn--primary { background: var(--color-orange); color: var(--color-midnight-blue); }
          .cc-btn--primary:hover:not(:disabled) { background: #e09a00; }
          .cc-btn--ghost { background: transparent; color: var(--color-dark-slate-gray); border: 1.5px solid #e5e7eb; }
          .cc-btn--ghost:hover:not(:disabled) { background: var(--color-linen); border-color: #d1d5db; }

          .cc-spinner { width: 16px; height: 16px; border: 2.5px solid rgba(17,18,18,0.2); border-top-color: var(--color-midnight-blue); border-radius: 50%; animation: cc-spin 0.7s linear infinite; flex-shrink: 0; }
          @keyframes cc-spin { to { transform: rotate(360deg); } }

          @media (max-width: 640px) {
            .cc-row { grid-template-columns: 1fr; }
          }
        `}</style>
            </div>
        </DashboardLayout>
    );
};

export default EditCategory;