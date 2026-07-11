"use client";
import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import DashboardLayout from "@/app/components/DashboardLayout";
import { getProductMaster } from "@/api/productMaster";
import { createOption, updateOption, deleteOption } from "@/api/options";

const INPUT_TYPES = ["select", "radio", "checkbox", "text", "number"];

const emptyValue = () => ({ value: "", label: "", meta: [] }); // meta: [{key, value}]
const emptyOption = () => ({
    key: "",
    label: "",
    input_type: "select",
    is_required: false,
    values: [emptyValue()],
});

const metaArrayToObject = (metaArr) => {
    const entries = metaArr.filter((m) => m.key.trim());
    if (entries.length === 0) return undefined;
    return entries.reduce((acc, m) => ({ ...acc, [m.key.trim()]: m.value }), {});
};

const metaObjectToArray = (metaObj) => {
    if (!metaObj || typeof metaObj !== "object") return [];
    return Object.entries(metaObj).map(([key, value]) => ({ key, value: String(value) }));
};

const ProductOptions = () => {
    const router = useRouter();
    const params = useParams();
    const productId = params?.id;

    const [productName, setProductName] = useState("");
    const [options, setOptions] = useState([]);
    const [fetching, setFetching] = useState(false);
    const [error, setError] = useState(null);

    const [formMode, setFormMode] = useState(null); // null | "create" | optionId being edited
    const [form, setForm] = useState(emptyOption());
    const [saving, setSaving] = useState(false);
    const [deletingId, setDeletingId] = useState(null);

    useEffect(() => {
        if (!productId) return;
        fetchProduct();
    }, [productId]);

    const fetchProduct = async () => {
        try {
            setFetching(false);
            setError(null);
            const res = await getProductMaster(productId);
            const p = res.data?.data?.product || res.data?.data || res.data || {};
            setProductName(p.name || "");
            setOptions(
                (p.options || [])
                    .slice()
                    .sort((a, b) => a.sort_order - b.sort_order)
                    .map((o) => ({
                        id: o.id,
                        key: o.key,
                        label: o.label,
                        input_type: o.input_type,
                        is_required: o.is_required,
                        sort_order: o.sort_order,
                        values: (o.values || []).map((v) => ({
                            id: v.id,
                            value: v.value,
                            label: v.label,
                            meta: metaObjectToArray(v.meta),
                        })),
                    }))
            );
        } catch {
            setError("Failed to load product options. Please try again.");
        } finally {
            setFetching(false);
        }
    };

    const openCreateForm = () => {
        setForm(emptyOption());
        setFormMode("create");
        setError(null);
    };

    const openEditForm = (opt) => {
        setForm({
            key: opt.key,
            label: opt.label,
            input_type: opt.input_type,
            is_required: opt.is_required,
            values: opt.values.length ? opt.values.map((v) => ({ ...v, meta: [...v.meta] })) : [emptyValue()],
        });
        setFormMode(opt.id);
        setError(null);
    };

    const closeForm = () => {
        setFormMode(null);
        setForm(emptyOption());
        setError(null);
    };

    const setField = (key, value) => {
        setForm((f) => ({ ...f, [key]: value }));
        if (error) setError(null);
    };

    // ── Values ────────────────────────────────────────────────────
    const addValue = () => setForm((f) => ({ ...f, values: [...f.values, emptyValue()] }));
    const removeValue = (vi) => setForm((f) => ({ ...f, values: f.values.filter((_, i) => i !== vi) }));
    const updateValue = (vi, key, val) =>
        setForm((f) => ({ ...f, values: f.values.map((v, i) => (i === vi ? { ...v, [key]: val } : v)) }));

    // ── Meta (per value key/value pairs) ─────────────────────────
    const addMeta = (vi) =>
        setForm((f) => ({
            ...f,
            values: f.values.map((v, i) => (i === vi ? { ...v, meta: [...v.meta, { key: "", value: "" }] } : v)),
        }));
    const removeMeta = (vi, mi) =>
        setForm((f) => ({
            ...f,
            values: f.values.map((v, i) => (i === vi ? { ...v, meta: v.meta.filter((_, mI) => mI !== mi) } : v)),
        }));
    const updateMeta = (vi, mi, key, val) =>
        setForm((f) => ({
            ...f,
            values: f.values.map((v, i) =>
                i === vi ? { ...v, meta: v.meta.map((m, mI) => (mI === mi ? { ...m, [key]: val } : m)) } : v
            ),
        }));

    // ── Validation ────────────────────────────────────────────────
    const validate = () => {
        if (!form.key.trim()) return "Key is required.";
        if (!form.label.trim()) return "Label is required.";
        if (form.values.length === 0) return "Add at least one value.";
        for (const v of form.values) {
            if (!v.value.trim() || !v.label.trim()) return "Every value needs a value and a label.";
        }
        return null;
    };

    const handleSave = async () => {
        const err = validate();
        if (err) { setError(err); return; }
        try {
            setSaving(true);
            setError(null);

            const isCreate = formMode === "create";
            const sortOrder = isCreate
                ? options.length
                : options.find((o) => o.id === formMode)?.sort_order ?? 0;

            const payload = {
                key: form.key.trim(),
                label: form.label.trim(),
                input_type: form.input_type,
                is_required: form.is_required,
                sort_order: sortOrder,
                values: form.values.map((v, vi) => ({
                    value: v.value.trim(),
                    label: v.label.trim(),
                    meta: metaArrayToObject(v.meta),
                    sort_order: vi,
                })),
            };

            if (isCreate) {
                await createOption(productId, payload);
            } else {
                await updateOption(productId, formMode, payload);
            }

            await fetchProduct();
            closeForm();
        } catch (err) {
            setError(err?.response?.data?.message || "Failed to save option. Please try again.");
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (opt) => {
        if (!window.confirm(`Delete the "${opt.label}" option? This cannot be undone.`)) return;
        try {
            setDeletingId(opt.id);
            await deleteOption(productId, opt.id);
            setOptions((prev) => prev.filter((o) => o.id !== opt.id));
        } catch {
            setError("Failed to delete option. Please try again.");
        } finally {
            setDeletingId(null);
        }
    };

    return (
        <DashboardLayout>
            <div className="po-page">
                <button className="po-back" onClick={() => router.back()}>
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                        <path d="M10 3L5 8l5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    Back to Product
                </button>

                <div className="po-card">
                    <div className="po-card-accent" />
                    <div className="po-card-body">

                        <div className="po-card-header">
                            <div className="po-icon-wrap">
                                <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
                                    <path d="M3 11l7-7 8 8-7 7-8-8z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
                                    <circle cx="7.5" cy="7.5" r="1.3" fill="currentColor" />
                                </svg>
                            </div>
                            <div>
                                <h2 className="po-title">Product Options</h2>
                                <p className="po-subtitle">{productName ? `Manage variant options for ${productName}` : "Manage variant options"}</p>
                            </div>
                        </div>

                        {error && (
                            <div className="po-alert po-alert--error">
                                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                                    <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.5" />
                                    <path d="M8 5v3.5M8 11h.01" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                                </svg>
                                {error}
                            </div>
                        )}

                        {fetching ? (
                            <div className="po-fetch-state">
                                <span className="po-spinner" />
                                Loading options…
                            </div>
                        ) : (
                            <>
                                <div className="po-section-row">
                                    <div className="po-section-label">Existing options</div>
                                    {formMode === null && (
                                        <button type="button" className="po-add-btn" onClick={openCreateForm}>
                                            <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
                                                <path d="M6.5 1v11M1 6.5h11" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                                            </svg>
                                            Add option
                                        </button>
                                    )}
                                </div>

                                {options.length === 0 && formMode !== "create" && (
                                    <p className="po-empty-hint">No options yet — add one to let this product have variants like size or capacity.</p>
                                )}

                                <div className="po-options">
                                    {options.map((opt) => (
                                        <div key={opt.id} className="po-option-card">
                                            <div className="po-option-top">
                                                <div>
                                                    <span className="po-option-label">{opt.label}</span>
                                                    <span className="po-option-meta">
                                                        {opt.input_type}{opt.is_required ? " · required" : ""}
                                                    </span>
                                                </div>
                                                <div className="po-option-actions">
                                                    <button
                                                        type="button"
                                                        className="po-icon-btn"
                                                        onClick={() => openEditForm(opt)}
                                                        disabled={formMode !== null || deletingId === opt.id}
                                                        title="Edit"
                                                    >
                                                        <svg width="14" height="14" viewBox="0 0 22 22" fill="none">
                                                            <path d="M14 3.5l4.5 4.5-10 10L4 19l1-4.5 9-11z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
                                                        </svg>
                                                    </button>
                                                    <button
                                                        type="button"
                                                        className="po-icon-btn po-icon-btn--danger"
                                                        onClick={() => handleDelete(opt)}
                                                        disabled={formMode !== null || deletingId === opt.id}
                                                        title="Delete"
                                                    >
                                                        {deletingId === opt.id ? (
                                                            <span className="po-spinner po-spinner--sm" />
                                                        ) : (
                                                            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                                                                <path d="M2 4h10M5.5 4V2.5h3V4M3.5 4l.5 8.5h6L10.5 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                                                            </svg>
                                                        )}
                                                    </button>
                                                </div>
                                            </div>
                                            <div className="po-value-chips">
                                                {opt.values.map((v, vi) => (
                                                    <span key={vi} className="po-value-chip">
                                                        {v.meta.some((m) => m.key === "hex" && m.value) && (
                                                            <span
                                                                className="po-swatch"
                                                                style={{ background: v.meta.find((m) => m.key === "hex").value }}
                                                            />
                                                        )}
                                                        {v.label}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                {/* ── Create/Edit form ── */}
                                {formMode !== null && (
                                    <div className="po-form-card">
                                        <div className="po-section-label">{formMode === "create" ? "New option" : "Edit option"}</div>

                                        <div className="po-form-row">
                                            <div className="po-field">
                                                <label className="po-label">Key <span className="po-required">*</span></label>
                                                <input
                                                    className="po-input"
                                                    type="text"
                                                    placeholder="e.g. capacity"
                                                    value={form.key}
                                                    onChange={(e) => setField("key", e.target.value)}
                                                    disabled={saving}
                                                />
                                            </div>
                                            <div className="po-field">
                                                <label className="po-label">Label <span className="po-required">*</span></label>
                                                <input
                                                    className="po-input"
                                                    type="text"
                                                    placeholder="e.g. Capacity"
                                                    value={form.label}
                                                    onChange={(e) => setField("label", e.target.value)}
                                                    disabled={saving}
                                                />
                                            </div>
                                        </div>

                                        <div className="po-form-row">
                                            <div className="po-field">
                                                <label className="po-label">Input type</label>
                                                <select
                                                    className="po-input po-select"
                                                    value={form.input_type}
                                                    onChange={(e) => setField("input_type", e.target.value)}
                                                    disabled={saving}
                                                >
                                                    {INPUT_TYPES.map((t) => (
                                                        <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>
                                                    ))}
                                                </select>
                                            </div>
                                            <div className="po-field">
                                                <label className="po-label">&nbsp;</label>
                                                <label className="po-checkbox">
                                                    <input
                                                        type="checkbox"
                                                        checked={form.is_required}
                                                        onChange={(e) => setField("is_required", e.target.checked)}
                                                        disabled={saving}
                                                    />
                                                    Required
                                                </label>
                                            </div>
                                        </div>

                                        <div className="po-section-row">
                                            <div className="po-label">Values</div>
                                            <button type="button" className="po-add-value-btn" onClick={addValue} disabled={saving}>
                                                + Add value
                                            </button>
                                        </div>

                                        <div className="po-values">
                                            {form.values.map((val, vi) => (
                                                <div key={vi} className="po-value-block">
                                                    <div className="po-value-row">
                                                        <input
                                                            className="po-input po-input--sm"
                                                            type="text"
                                                            placeholder="Value (e.g. 128gb)"
                                                            value={val.value}
                                                            onChange={(e) => updateValue(vi, "value", e.target.value)}
                                                            disabled={saving}
                                                        />
                                                        <input
                                                            className="po-input po-input--sm"
                                                            type="text"
                                                            placeholder="Label (e.g. 128 GB)"
                                                            value={val.label}
                                                            onChange={(e) => updateValue(vi, "label", e.target.value)}
                                                            disabled={saving}
                                                        />
                                                        {form.values.length > 1 && (
                                                            <button type="button" className="po-remove-btn" onClick={() => removeValue(vi)} disabled={saving} aria-label="Remove value">
                                                                <svg width="12" height="12" viewBox="0 0 14 14" fill="none">
                                                                    <path d="M2 7h10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                                                                </svg>
                                                            </button>
                                                        )}
                                                    </div>

                                                    <div className="po-meta-list">
                                                        {val.meta.map((m, mi) => (
                                                            <div key={mi} className="po-meta-row">
                                                                <input
                                                                    className="po-input po-input--xs"
                                                                    type="text"
                                                                    placeholder="Meta key (e.g. hex)"
                                                                    value={m.key}
                                                                    onChange={(e) => updateMeta(vi, mi, "key", e.target.value)}
                                                                    disabled={saving}
                                                                />
                                                                <input
                                                                    className="po-input po-input--xs"
                                                                    type="text"
                                                                    placeholder="Meta value (e.g. #111111)"
                                                                    value={m.value}
                                                                    onChange={(e) => updateMeta(vi, mi, "value", e.target.value)}
                                                                    disabled={saving}
                                                                />
                                                                <button type="button" className="po-remove-btn po-remove-btn--sm" onClick={() => removeMeta(vi, mi)} disabled={saving} aria-label="Remove meta">
                                                                    <svg width="10" height="10" viewBox="0 0 14 14" fill="none">
                                                                        <path d="M2 7h10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                                                                    </svg>
                                                                </button>
                                                            </div>
                                                        ))}
                                                        <button type="button" className="po-add-meta-btn" onClick={() => addMeta(vi)} disabled={saving}>
                                                            + Add meta field
                                                        </button>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>

                                        <div className="po-form-actions">
                                            <button type="button" className="po-btn po-btn--ghost" onClick={closeForm} disabled={saving}>
                                                Cancel
                                            </button>
                                            <button type="button" className="po-btn po-btn--primary" onClick={handleSave} disabled={saving}>
                                                {saving ? (
                                                    <><span className="po-spinner" />Saving…</>
                                                ) : formMode === "create" ? "Create Option" : "Save Changes"}
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </>
                        )}

                    </div>
                </div>

                <style>{`
          .po-page { display: flex; flex-direction: column; gap: 1.25rem; }

          .po-back { display: inline-flex; align-items: center; gap: 0.4rem; background: none; border: none; cursor: pointer; font-size: 0.8125rem; font-weight: 600; color: var(--color-gray); padding: 0; transition: color 0.15s; }
          .po-back:hover { color: var(--color-midnight-blue); }

          .po-card { background: var(--color-white, #fffefa); border-radius: 16px; border: 1px solid rgba(17,18,18,0.07); box-shadow: 0 4px 20px rgba(0,0,0,0.06); position: relative; overflow: hidden; }
          .po-card-accent { position: absolute; top: 0; left: 0; right: 0; height: 4px; background: linear-gradient(90deg, var(--color-orange), var(--color-khaki, #ffe24f)); border-radius: 16px 16px 0 0; }
          .po-card-body { padding: 1.75rem; display: flex; flex-direction: column; gap: 1.1rem; }

          .po-card-header { display: flex; align-items: center; gap: 0.9rem; }
          .po-icon-wrap { width: 46px; height: 46px; border-radius: 12px; background: var(--color-cornsilk, #fff8e0); border: 1.5px solid rgba(255,174,0,0.25); display: flex; align-items: center; justify-content: center; color: var(--color-orange); flex-shrink: 0; }
          .po-title { font-size: 1.15rem; font-weight: 800; color: var(--color-midnight-blue); margin: 0 0 2px; letter-spacing: -0.01em; }
          .po-subtitle { font-size: 0.8rem; color: var(--color-gray); margin: 0; }

          .po-alert { display: flex; align-items: center; gap: 0.5rem; padding: 0.65rem 0.9rem; border-radius: 10px; font-size: 0.8125rem; font-weight: 500; line-height: 1.4; }
          .po-alert--error { background: #fef2f2; border: 1px solid #fecaca; color: #dc2626; }

          .po-fetch-state { display: flex; align-items: center; gap: 0.6rem; padding: 2rem 0; justify-content: center; color: var(--color-gray); font-size: 0.875rem; }

          .po-section-label { font-size: 0.72rem; font-weight: 700; letter-spacing: 0.07em; text-transform: uppercase; color: var(--color-gray); }
          .po-section-row { display: flex; align-items: center; justify-content: space-between; }
          .po-empty-hint { font-size: 0.8125rem; color: var(--color-gray); margin: 0; }

          .po-add-btn { display: inline-flex; align-items: center; gap: 0.35rem; background: none; border: none; cursor: pointer; font-size: 0.8rem; font-weight: 700; color: var(--color-orange); padding: 0; transition: opacity 0.15s; }
          .po-add-btn:hover:not(:disabled) { opacity: 0.75; }

          .po-options { display: flex; flex-direction: column; gap: 0.7rem; }
          .po-option-card { border: 1.5px solid #e5e7eb; border-radius: 12px; padding: 0.85rem 0.9rem; background: var(--color-ivory, #fffef5); display: flex; flex-direction: column; gap: 0.55rem; }
          .po-option-top { display: flex; align-items: center; justify-content: space-between; gap: 0.6rem; }
          .po-option-label { font-size: 0.9rem; font-weight: 700; color: var(--color-midnight-blue); margin-right: 0.5rem; }
          .po-option-meta { font-size: 0.75rem; color: var(--color-gray); text-transform: capitalize; }
          .po-option-actions { display: flex; gap: 0.4rem; flex-shrink: 0; }

          .po-icon-btn { width: 30px; height: 30px; border-radius: 8px; border: 1.5px solid rgba(17,18,18,0.1); background: #fff; color: var(--color-dark-slate-gray); display: flex; align-items: center; justify-content: center; cursor: pointer; transition: background 0.15s, border-color 0.15s; }
          .po-icon-btn:hover:not(:disabled) { background: var(--color-linen); border-color: var(--color-orange); color: var(--color-midnight-blue); }
          .po-icon-btn--danger { border-color: #fecaca; color: #dc2626; }
          .po-icon-btn--danger:hover:not(:disabled) { background: #fef2f2; border-color: #dc2626; }
          .po-icon-btn:disabled { opacity: 0.45; cursor: not-allowed; }

          .po-value-chips { display: flex; flex-wrap: wrap; gap: 0.4rem; }
          .po-value-chip { display: inline-flex; align-items: center; gap: 0.35rem; padding: 0.25rem 0.7rem; border-radius: 999px; background: var(--color-cornsilk, #fff8e0); border: 1px solid rgba(255,174,0,0.25); color: var(--color-dark-slate-gray); font-size: 0.78rem; font-weight: 600; }
          .po-swatch { width: 11px; height: 11px; border-radius: 50%; border: 1px solid rgba(0,0,0,0.15); flex-shrink: 0; }

          .po-form-card { border: 1.5px solid rgba(255,174,0,0.3); border-radius: 12px; padding: 1rem; background: var(--color-cornsilk, #fff8e0); display: flex; flex-direction: column; gap: 0.85rem; }
          .po-form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 0.7rem; }
          .po-field { display: flex; flex-direction: column; gap: 0.3rem; }
          .po-label { font-size: 0.8rem; font-weight: 600; color: var(--color-dark-slate-gray); }
          .po-required { color: #ef4444; }

          .po-input { width: 100%; padding: 0 0.8rem; border: 1.5px solid #e5e7eb; border-radius: 9px; font-size: 0.875rem; color: var(--color-midnight-blue); background: #fff; outline: none; transition: border-color 0.18s, box-shadow 0.18s; box-sizing: border-box; font-family: inherit; height: 42px; }
          .po-input--sm { height: 38px; font-size: 0.8125rem; }
          .po-input--xs { height: 34px; font-size: 0.78rem; }
          .po-input:focus { border-color: var(--color-orange); box-shadow: 0 0 0 3px rgba(255,174,0,0.15); }
          .po-input:disabled { opacity: 0.6; cursor: not-allowed; }
          .po-select { cursor: pointer; padding-right: 1.8rem; appearance: none; background-image: url("data:image/svg+xml,%3Csvg width='10' height='6' viewBox='0 0 10 6' fill='none' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M1 1l4 4 4-4' stroke='%23888' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E"); background-repeat: no-repeat; background-position: right 0.65rem center; }

          .po-checkbox { display: inline-flex; align-items: center; gap: 0.4rem; font-size: 0.8125rem; font-weight: 600; color: var(--color-dark-slate-gray); cursor: pointer; height: 42px; }
          .po-checkbox input { width: 15px; height: 15px; accent-color: var(--color-orange); cursor: pointer; }

          .po-values { display: flex; flex-direction: column; gap: 0.6rem; }
          .po-value-block { display: flex; flex-direction: column; gap: 0.4rem; padding: 0.6rem; background: #fff; border: 1px solid #e5e7eb; border-radius: 10px; }
          .po-value-row { display: flex; align-items: center; gap: 0.5rem; }
          .po-meta-list { display: flex; flex-direction: column; gap: 0.35rem; padding-left: 0.1rem; }
          .po-meta-row { display: flex; align-items: center; gap: 0.4rem; }
          .po-add-meta-btn, .po-add-value-btn { align-self: flex-start; background: none; border: none; cursor: pointer; font-size: 0.73rem; font-weight: 700; color: var(--color-orange); padding: 0.15rem 0; }
          .po-add-meta-btn:hover:not(:disabled), .po-add-value-btn:hover:not(:disabled) { opacity: 0.75; }

          .po-remove-btn { width: 32px; height: 32px; border-radius: 8px; border: 1.5px solid #fecaca; background: #fef2f2; color: #dc2626; display: flex; align-items: center; justify-content: center; cursor: pointer; flex-shrink: 0; transition: background 0.15s; }
          .po-remove-btn:hover:not(:disabled) { background: #fee2e2; }
          .po-remove-btn:disabled { opacity: 0.4; cursor: not-allowed; }
          .po-remove-btn--sm { width: 26px; height: 26px; }

          .po-form-actions { display: flex; gap: 0.6rem; justify-content: flex-end; padding-top: 0.2rem; }
          .po-btn { display: inline-flex; align-items: center; gap: 0.4rem; height: 40px; padding: 0 1.1rem; border-radius: 9px; font-size: 0.8125rem; font-weight: 700; cursor: pointer; transition: background 0.18s, transform 0.12s, opacity 0.15s; border: none; }
          .po-btn:disabled { opacity: 0.55; cursor: not-allowed; }
          .po-btn:active:not(:disabled) { transform: scale(0.97); }
          .po-btn--primary { background: var(--color-orange); color: var(--color-midnight-blue); }
          .po-btn--primary:hover:not(:disabled) { background: #e09a00; }
          .po-btn--ghost { background: transparent; color: var(--color-dark-slate-gray); border: 1.5px solid #e5e7eb; }
          .po-btn--ghost:hover:not(:disabled) { background: #fff; border-color: #d1d5db; }

          .po-spinner { width: 15px; height: 15px; border: 2.5px solid rgba(17,18,18,0.2); border-top-color: var(--color-midnight-blue); border-radius: 50%; animation: po-spin 0.7s linear infinite; flex-shrink: 0; }
          .po-spinner--sm { width: 13px; height: 13px; border-color: rgba(220,38,38,0.25); border-top-color: #dc2626; }
          @keyframes po-spin { to { transform: rotate(360deg); } }

          @media (max-width: 640px) {
            .po-form-row { grid-template-columns: 1fr; }
          }
        `}</style>
            </div>
        </DashboardLayout>
    );
};

export default ProductOptions;