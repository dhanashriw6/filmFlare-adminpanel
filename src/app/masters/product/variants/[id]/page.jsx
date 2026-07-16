"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import DashboardLayout from "@/app/components/DashboardLayout";
import {
  getVariants,
  createVariant,
  updateVariant,
  deleteVariant,
} from "@/api/variants";
import { getOptions } from "@/api/options";
import { getUploadUrl } from "@/api/documents";

const emptySpecification = () => ({
  label: "",
  value: "",
});

const emptyVariant = () => ({
  sku: "",
  name: "",
  price: "",
  stock_quantity: "",
  is_active: true,
  sort_order: 0,
  option_values: [],
  specifications: [emptySpecification()],
});

const formatCurrency = (value) => {
  if (value === null || value === undefined || value === "") return "—";
  const num = Number(value);
  if (Number.isNaN(num)) return "—";
  return num.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

const ProductVariants = () => {
  const router = useRouter();
  const params = useParams();
  const productId = params?.id;

  const [variants, setVariants] = useState([]);
  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingVariant, setEditingVariant] = useState(null); // null = create mode

  useEffect(() => {
    if (productId) fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId]);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [variantsRes, optionsRes] = await Promise.all([
        getVariants(productId),
        getOptions(productId).catch(() => ({ data: [] })),
      ]);
      const variantList = variantsRes.data?.data || variantsRes.data || [];
      const optionList = optionsRes.data?.data?.options || optionsRes.data || [];
      setVariants(
        [...variantList].sort(
          (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)
        )
      );
      setOptions(optionList);
    } catch (err) {
      setError("Failed to load variants. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const getOptionById = (optionId) =>
    options.find((o) => o.id === optionId || o.id === Number(optionId));

  const getValueLabel = (optionId, optionValueId) => {
    const option = getOptionById(optionId);
    if (!option) return optionValueId;
    const val = (option.values || []).find(
      (v) => v.id === optionValueId || v.id === Number(optionValueId)
    );
    return val?.label ?? optionValueId;
  };

  const openCreateModal = () => {
    setEditingVariant(null);
    setModalOpen(true);
  };

  const openEditModal = (variant) => {
    setEditingVariant(variant);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingVariant(null);
  };

  const handleSaved = () => {
    closeModal();
    fetchData();
  };

  const handleDelete = async (variant) => {
    if (
      !window.confirm(
        `Delete variant "${variant.name || variant.sku}"? This cannot be undone.`
      )
    )
      return;
    try {
      setDeletingId(variant.id);
      await deleteVariant(productId, variant.id);
      setVariants((prev) => prev.filter((v) => v.id !== variant.id));
    } catch (err) {
      setError("Failed to delete variant. Please try again.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <DashboardLayout>
      <div className="pv-page">
        {/* Header */}
        <div className="pv-header">
          <div className="pv-header-left">
            <button
              className="pv-back-btn"
              onClick={() => router.push("/masters/product")}
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path
                  d="M10 12L6 8l4-4"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              Back to Products
            </button>
            <h1 className="pv-title">Product Variants</h1>
            <p className="pv-subtitle">
              Manage sellable variants, pricing and stock for this product
            </p>
          </div>
          <button className="pv-create-btn" onClick={openCreateModal}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path
                d="M8 1v14M1 8h14"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
            Add Variant
          </button>
        </div>

        {/* Content */}
        {loading ? (
          <div className="pv-card">
            <div className="pv-state">
              <div className="pv-spinner" />
              <span>Loading variants…</span>
            </div>
          </div>
        ) : error ? (
          <div className="pv-card">
            <div className="pv-state pv-state--error">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <circle
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
                <path
                  d="M12 8v4M12 16h.01"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
              <span>{error}</span>
              <button className="pv-retry-btn" onClick={fetchData}>
                Retry
              </button>
            </div>
          </div>
        ) : variants.length === 0 ? (
          <div className="pv-card">
            <div className="pv-state">
              <svg width="40" height="40" viewBox="0 0 40 40" fill="none">
                <rect
                  x="6"
                  y="10"
                  width="28"
                  height="22"
                  rx="3"
                  stroke="#BBBBBB"
                  strokeWidth="1.5"
                />
                <path
                  d="M13 16h14M13 21h8M13 26h5"
                  stroke="#BBBBBB"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
              <span style={{ color: "var(--color-gray)" }}>
                No variants yet.
              </span>
              <button className="pv-create-btn" onClick={openCreateModal}>
                Add your first variant
              </button>
            </div>
          </div>
        ) : (
          <div className="pv-list">
            {variants.map((variant) => (
              <div className="pv-variant-card" key={variant.id}>
                <div className="pv-variant-head">
                  <div className="pv-variant-head-left">
                    <span className="pv-variant-sku">{variant.sku}</span>
                    <span className="pv-variant-name">{variant.name}</span>
                    <span
                      className={`pv-status-badge ${variant.is_active
                        ? "pv-status-badge--active"
                        : "pv-status-badge--inactive"
                        }`}
                    >
                      {variant.is_active ? "Active" : "Inactive"}
                    </span>
                  </div>
                  <div className="pv-variant-actions">
                    <button
                      className="pv-action-btn"
                      onClick={() => openEditModal(variant)}
                    >
                      Edit
                    </button>
                    <button
                      className="pv-action-btn pv-action-btn--danger"
                      onClick={() => handleDelete(variant)}
                      disabled={deletingId === variant.id}
                    >
                      {deletingId === variant.id ? "Deleting…" : "Delete"}
                    </button>
                  </div>
                </div>

                <div className="pv-variant-meta">
                  <div className="pv-meta-item">
                    <span className="pv-meta-label">Price</span>
                    <span className="pv-meta-value">
                      {formatCurrency(variant.price)}
                    </span>
                  </div>
                  <div className="pv-meta-item">
                    <span className="pv-meta-label">Stock</span>
                    <span className="pv-meta-value">
                      {variant.stock_quantity ?? "—"}
                    </span>
                  </div>
                  <div className="pv-meta-item">
                    <span className="pv-meta-label">Sort</span>
                    <span className="pv-meta-value">
                      {variant.sort_order ?? "—"}
                    </span>
                  </div>
                  <div className="pv-meta-item">
                    <span className="pv-meta-label">Images</span>
                    <span className="pv-meta-value">
                      {variant.images?.length
                        ? `${variant.images.length} image${variant.images.length > 1 ? "s" : ""
                        }`
                        : "—"}
                    </span>
                  </div>
                </div>

                {variant.option_values && variant.option_values.length > 0 && (
                  <div className="pv-values-row">
                    {variant.option_values.map((ov, i) => (
                      <span className="pv-pill" key={i}>
                        {getOptionById(ov.option_id)?.label ?? ov.option_id}:{" "}
                        {getValueLabel(ov.option_id, ov.option_value_id)}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {modalOpen && (
          <VariantModal
            productId={productId}
            variant={editingVariant}
            options={options}
            onClose={closeModal}
            onSaved={handleSaved}
          />
        )}

        <style>{`
          .pv-page { display: flex; flex-direction: column; gap: 1.5rem; }

          .pv-header {
            display: flex;
            align-items: flex-start;
            justify-content: space-between;
            flex-wrap: wrap;
            gap: 1rem;
          }
          .pv-header-left { display: flex; flex-direction: column; gap: 4px; }

          .pv-back-btn {
            display: inline-flex;
            align-items: center;
            gap: 0.3rem;
            border: none;
            background: none;
            padding: 0;
            margin-bottom: 4px;
            font-size: 0.8125rem;
            font-weight: 600;
            color: var(--color-gray);
            cursor: pointer;
            width: fit-content;
          }
          .pv-back-btn:hover { color: var(--color-midnight-blue); }

          .pv-title {
            font-size: 1.4rem;
            font-weight: 800;
            color: var(--color-midnight-blue);
            margin: 0;
            letter-spacing: -0.01em;
          }
          .pv-subtitle { font-size: 0.8125rem; color: var(--color-gray); margin: 0; }

          .pv-create-btn {
            display: inline-flex;
            align-items: center;
            gap: 0.45rem;
            padding: 0.55rem 1.1rem;
            background: var(--color-orange);
            color: var(--color-midnight-blue);
            border: none;
            border-radius: 10px;
            font-size: 0.875rem;
            font-weight: 700;
            cursor: pointer;
            transition: background 0.18s, transform 0.12s;
            white-space: nowrap;
            height: fit-content;
          }
          .pv-create-btn:hover { background: #e09a00; }
          .pv-create-btn:active { transform: scale(0.97); }

          .pv-card {
            background: var(--color-white, #fffefa);
            border-radius: 14px;
            border: 1px solid rgba(17,18,18,0.07);
            overflow: hidden;
            box-shadow: 0 2px 12px rgba(0,0,0,0.05);
          }

          .pv-state {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 0.75rem;
            padding: 3.5rem 1rem;
            color: var(--color-gray);
            font-size: 0.875rem;
          }
          .pv-state--error { color: #dc2626; }

          .pv-spinner {
            width: 28px; height: 28px;
            border: 3px solid rgba(255,174,0,0.2);
            border-top-color: var(--color-orange);
            border-radius: 50%;
            animation: pv-spin 0.7s linear infinite;
          }
          @keyframes pv-spin { to { transform: rotate(360deg); } }

          .pv-retry-btn {
            padding: 0.4rem 1rem;
            border: 1.5px solid #dc2626;
            border-radius: 8px;
            background: none;
            color: #dc2626;
            font-size: 0.8125rem;
            font-weight: 600;
            cursor: pointer;
          }
          .pv-retry-btn:hover { background: #fef2f2; }

          .pv-list { display: flex; flex-direction: column; gap: 1rem; }

          .pv-variant-card {
            background: var(--color-white, #fffefa);
            border-radius: 14px;
            border: 1px solid rgba(17,18,18,0.07);
            box-shadow: 0 2px 12px rgba(0,0,0,0.05);
            padding: 1.1rem 1.25rem;
            display: flex;
            flex-direction: column;
            gap: 0.85rem;
          }

          .pv-variant-head {
            display: flex;
            align-items: center;
            justify-content: space-between;
            flex-wrap: wrap;
            gap: 0.75rem;
          }
          .pv-variant-head-left {
            display: flex;
            align-items: center;
            gap: 0.6rem;
            flex-wrap: wrap;
          }
          .pv-variant-sku {
            font-size: 0.75rem;
            font-family: ui-monospace, monospace;
            color: var(--color-gray);
            background: var(--color-linen, #f7f4e9);
            padding: 0.15rem 0.5rem;
            border-radius: 6px;
          }
          .pv-variant-name {
            font-size: 0.95rem;
            font-weight: 700;
            color: var(--color-midnight-blue);
          }

          .pv-status-badge {
            display: inline-flex;
            align-items: center;
            gap: 0.35rem;
            padding: 0.2rem 0.65rem;
            border-radius: 999px;
            font-size: 0.75rem;
            font-weight: 700;
          }
          .pv-status-badge::before { content: ''; width: 6px; height: 6px; border-radius: 50%; }
          .pv-status-badge--active { background: #f0fdf4; color: #15803d; }
          .pv-status-badge--active::before { background: #22c55e; }
          .pv-status-badge--inactive { background: #f4f4f5; color: #71717a; }
          .pv-status-badge--inactive::before { background: #a1a1aa; }

          .pv-variant-actions { display: inline-flex; gap: 0.5rem; }

          .pv-action-btn {
            padding: 0.35rem 0.85rem;
            border: 1.5px solid rgba(17,18,18,0.1);
            border-radius: 8px;
            background: none;
            font-size: 0.8125rem;
            font-weight: 600;
            color: var(--color-dark-slate-gray);
            cursor: pointer;
            transition: background 0.15s, border-color 0.15s, color 0.15s;
          }
          .pv-action-btn:hover {
            background: var(--color-linen);
            border-color: var(--color-orange);
            color: var(--color-midnight-blue);
          }
          .pv-action-btn--danger { border-color: #fecaca; color: #dc2626; }
          .pv-action-btn--danger:hover {
            background: #fef2f2; border-color: #dc2626; color: #dc2626;
          }
          .pv-action-btn:disabled { opacity: 0.55; cursor: not-allowed; }

          .pv-variant-meta {
            display: flex;
            flex-wrap: wrap;
            gap: 1.5rem;
          }
          .pv-meta-item { display: flex; flex-direction: column; gap: 2px; }
          .pv-meta-label {
            font-size: 0.68rem;
            font-weight: 700;
            color: var(--color-gray);
            text-transform: uppercase;
            letter-spacing: 0.06em;
          }
          .pv-meta-value {
            font-size: 0.875rem;
            font-weight: 700;
            color: var(--color-dark-slate-gray);
          }

          .pv-values-row { display: flex; flex-wrap: wrap; gap: 0.5rem; }
          .pv-pill {
            display: inline-flex;
            align-items: center;
            padding: 0.3rem 0.75rem;
            border-radius: 999px;
            background: rgba(255,174,0,0.08);
            border: 1px solid rgba(255,174,0,0.25);
            font-size: 0.78rem;
            font-weight: 600;
            color: #b45309;
          }

          /* Modal */
          .pv-modal-overlay {
            position: fixed;
            inset: 0;
            background: rgba(17,18,18,0.45);
            display: flex;
            align-items: flex-start;
            justify-content: center;
            padding: 3rem 1rem;
            z-index: 50;
            overflow-y: auto;
          }
          .pv-modal {
            background: var(--color-white, #fffefa);
            border-radius: 16px;
            width: 100%;
            max-width: 680px;
            box-shadow: 0 12px 40px rgba(0,0,0,0.2);
            display: flex;
            flex-direction: column;
          
          }
          .pv-modal-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 1.25rem 1.5rem;
            border-bottom: 1px solid rgba(17,18,18,0.07);
          }
          .pv-modal-title {
            font-size: 1.05rem;
            font-weight: 800;
            color: var(--color-midnight-blue);
            margin: 0;
          }
          .pv-modal-close {
            border: none;
            background: none;
            cursor: pointer;
            color: var(--color-gray);
            padding: 4px;
            border-radius: 6px;
            line-height: 0;
          }
          .pv-modal-close:hover { background: var(--color-linen); color: var(--color-midnight-blue); }

          .pv-modal-body {
            padding: 1.5rem;
            overflow-y: auto;
            display: flex;
            flex-direction: column;
            gap: 1.1rem;
          }

          .pv-field-row { display: flex; gap: 0.9rem; flex-wrap: wrap; }
          .pv-field { display: flex; flex-direction: column; gap: 0.35rem; flex: 1 1 160px; }
          .pv-field label {
            font-size: 0.75rem;
            font-weight: 700;
            color: var(--color-gray);
            text-transform: uppercase;
            letter-spacing: 0.04em;
          }
          .pv-field input[type="text"],
          .pv-field input[type="number"],
          .pv-field select {
            padding: 0.55rem 0.75rem;
            border: 1.5px solid rgba(17,18,18,0.12);
            border-radius: 9px;
            font-size: 0.875rem;
            color: var(--color-dark-slate-gray);
            background: var(--color-white, #fffefa);
            font-family: inherit;
          }
          .pv-field input:focus,
          .pv-field select:focus { outline: none; border-color: var(--color-orange); }

          .pv-checkbox-field {
            display: flex;
            align-items: center;
            gap: 0.5rem;
            flex: 1 1 160px;
          }
          .pv-checkbox-field label {
            font-size: 0.8125rem;
            font-weight: 600;
            color: var(--color-dark-slate-gray);
          }
          .pv-checkbox-field input { width: 16px; height: 16px; accent-color: var(--color-orange); }

          .pv-section-title {
            font-size: 0.8rem;
            font-weight: 700;
            color: var(--color-midnight-blue);
            text-transform: uppercase;
            letter-spacing: 0.04em;
            margin-bottom: 0.6rem;
          }

          .pv-no-options-msg {
            font-size: 0.8125rem;
            color: var(--color-gray);
            background: var(--color-linen, #f7f4e9);
            border-radius: 9px;
            padding: 0.65rem 0.85rem;
          }

          .pv-images-section-head {
            display: flex;
            align-items: center;
            justify-content: space-between;
          }
            .pv-spec-row {
  display: flex;
  gap: 0.5rem;
  align-items: center;
  margin-top: 0.6rem;
}

.pv-spec-row input {
  flex: 1;
  padding: 0.55rem 0.75rem;
  border: 1.5px solid rgba(17,18,18,0.12);
  border-radius: 8px;
}

.pv-add-spec-btn {
  border: 1.5px dashed rgba(255,174,0,0.5);
  background: rgba(255,174,0,0.05);
  color: #b45309;
  border-radius: 8px;
  padding: 0.35rem 0.75rem;
  cursor: pointer;
}

.pv-add-spec-btn:hover {
  background: rgba(255,174,0,0.12);
}
          
          .pv-dropzone {
            border: 1.5px dashed rgba(255, 174, 0, 0.4);
            border-radius: 12px;
            background: var(--color-linen, #f7f4e9);
            padding: 1.5rem 1rem;
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 0.35rem;
            cursor: pointer;
            transition: border-color 0.18s, background 0.18s;
            margin-top: 0.75rem;
          }
          .pv-dropzone:hover {
            border-color: var(--color-orange);
            background: rgba(255, 174, 0, 0.05);
          }
          .pv-dropzone-icon {
            color: var(--color-orange);
            opacity: 0.8;
          }
          .pv-dropzone-title {
            font-size: 0.875rem;
            font-weight: 600;
            color: var(--color-dark-slate-gray);
            margin: 0;
          }
          .pv-dropzone-hint {
            font-size: 0.75rem;
            color: var(--color-gray);
            margin: 0;
          }

          .pv-img-grid {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(90px, 1fr));
            gap: 0.6rem;
            margin-top: 0.75rem;
          }
          .pv-img-tile {
            position: relative;
            border-radius: 10px;
            overflow: hidden;
            aspect-ratio: 1;
            border: 1.5px solid rgba(17, 18, 18, 0.08);
          }
          .pv-img-tile--uploading {
            opacity: 0.8;
          }
          .pv-img-tile--error {
            border-color: #fecaca;
          }
          .pv-img-tile--done {
            border-color: rgba(255, 174, 0, 0.4);
          }
          .pv-img-thumb {
            width: 100%;
            height: 100%;
            object-fit: cover;
            display: block;
          }
          .pv-img-overlay {
            position: absolute;
            inset: 0;
            background: rgba(0, 0, 0, 0.45);
            display: flex;
            align-items: center;
            justify-content: center;
          }
          .pv-img-overlay--error {
            background: rgba(220, 38, 38, 0.6);
          }
          .pv-img-badge {
            position: absolute;
            top: 5px;
            left: 5px;
            width: 18px;
            height: 18px;
            border-radius: 50%;
            background: var(--color-orange);
            display: flex;
            align-items: center;
            justify-content: center;
          }
          .pv-img-actions {
            position: absolute;
            top: 4px;
            right: 4px;
            display: flex;
            gap: 3px;
            opacity: 0;
            transition: opacity 0.15s;
          }
          .pv-img-tile:hover .pv-img-actions {
            opacity: 1;
          }
          .pv-img-btn {
            width: 22px;
            height: 22px;
            border-radius: 6px;
            border: none;
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
          }
          .pv-img-btn--remove {
            background: rgba(220, 38, 38, 0.85);
            color: #fff;
          }
          .pv-img-btn--retry {
            background: rgba(255, 174, 0, 0.9);
            color: #111;
          }
          .pv-no-images-msg {
            font-size: 0.8125rem;
            color: var(--color-silver);
            font-style: italic;
            padding: 0.25rem 0;
          }
  .po-value-remove-btn {
            border: none;
            background: none;
            color: #dc2626;
            cursor: pointer;
            padding: 4px;
            line-height: 0;
            border-radius: 6px;
            flex-shrink: 0;
          }
          .po-value-remove-btn:hover { background: #fef2f2; }

          .pv-modal-error {
            font-size: 0.8125rem;
            color: #dc2626;
            background: #fef2f2;
            border: 1px solid #fecaca;
            border-radius: 8px;
            padding: 0.6rem 0.85rem;
          }

          .pv-modal-footer {
            display: flex;
            justify-content: flex-end;
            gap: 0.75rem;
            padding: 1.1rem 1.5rem;
            border-top: 1px solid rgba(17,18,18,0.07);
          }

          .pv-cancel-btn {
            padding: 0.55rem 1.1rem;
            border-radius: 10px;
            border: 1.5px solid rgba(17,18,18,0.12);
            background: none;
            font-size: 0.875rem;
            font-weight: 700;
            color: var(--color-dark-slate-gray);
            cursor: pointer;
          }
          .pv-cancel-btn:hover { background: var(--color-linen); }

          .pv-save-btn {
            padding: 0.55rem 1.25rem;
            border-radius: 10px;
            border: none;
            background: var(--color-orange);
            font-size: 0.875rem;
            font-weight: 700;
            color: var(--color-midnight-blue);
            cursor: pointer;
          }
          .pv-save-btn:hover { background: #e09a00; }
          .pv-save-btn:disabled { opacity: 0.6; cursor: not-allowed; }
        `}</style>
      </div>
    </DashboardLayout>
  );
};

/**
 * Create / Edit modal for a single variant: core fields, per-option value
 * pickers (sourced from the product's options), and an image list that
 * tracks inserts/deletes in the shape the API expects.
 */
const VariantModal = ({ productId, variant, options, onClose, onSaved }) => {
  const isEdit = !!variant;

  const [form, setForm] = useState(() =>
    variant
      ? {
        sku: variant.sku || "",
        name: variant.name || "",
        price: variant.price ?? "",
        stock_quantity: variant.stock_quantity ?? "",
        is_active: variant.is_active ?? true,
        sort_order: variant.sort_order ?? 0,
        option_values: (variant.option_values || []).map((ov) => ({
          option_id: ov.option_id,
          option_value_id: ov.option_value_id,
        })),
        specifications:
          variant.specifications?.length > 0
            ? variant.specifications
            : [emptySpecification()],
      }
      : emptyVariant()
  );

  // Existing images (edit mode) that the user can mark for deletion.
  const [existingImages, setExistingImages] = useState(
    variant?.images ? variant.images.filter((img) => img.id) : []
  );
  const [imagesToDelete, setImagesToDelete] = useState([]);

  // New images: picked from disk, uploaded to a presigned URL, then queued
  // as { type: "insert", key, document_type: "image" } once done.
  const fileInputRef = useRef(null);
  const [imageSlots, setImageSlots] = useState([]);
  const [newImages, setNewImages] = useState([]);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const selectedValueForOption = (optionId) =>
    form.option_values.find((ov) => ov.option_id === optionId)
      ?.option_value_id ?? "";

  const handleOptionValueChange = (optionId, optionValueId) => {
    setForm((prev) => {
      const rest = prev.option_values.filter(
        (ov) => ov.option_id !== optionId
      );
      if (optionValueId === "") {
        return { ...prev, option_values: rest };
      }
      return {
        ...prev,
        option_values: [
          ...rest,
          { option_id: optionId, option_value_id: Number(optionValueId) },
        ],
      };
    });
  };

  const removeExistingImage = (image) => {
    setExistingImages((prev) => prev.filter((img) => img.id !== image.id));
    setImagesToDelete((prev) => [...prev, image.id]);
  };

  // ── Image upload (same flow as the create-product form) ────────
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
    setImageSlots((prev) =>
      prev.map((s) => (s.id === slot.id ? { ...s, status: "uploading" } : s))
    );
    try {
      const res = await getUploadUrl({
        document_for: "product_variant",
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

      setImageSlots((prev) =>
        prev.map((s) => (s.id === slot.id ? { ...s, status: "done", key } : s))
      );
      setNewImages((prev) => [
        ...prev,
        { type: "insert", key, document_type: "image" },
      ]);
    } catch {
      setImageSlots((prev) =>
        prev.map((s) => (s.id === slot.id ? { ...s, status: "error" } : s))
      );
    }
  };

  const retryUpload = (slot) => uploadImage(slot);

  const removeNewImage = (slot) => {
    URL.revokeObjectURL(slot.preview);
    setImageSlots((prev) => prev.filter((s) => s.id !== slot.id));
    if (slot.key) {
      setNewImages((prev) => prev.filter((img) => img.key !== slot.key));
    }
  };
  const updateSpecification = (index, field, value) => {
    setForm((prev) => {
      const specifications = [...prev.specifications];
      specifications[index] = {
        ...specifications[index],
        [field]: value,
      };

      return { ...prev, specifications };
    });
  };

  const addSpecification = () => {
    setForm((prev) => ({
      ...prev,
      specifications: [
        ...prev.specifications,
        emptySpecification(),
      ],
    }));
  };

  const removeSpecification = (index) => {
    setForm((prev) => ({
      ...prev,
      specifications: prev.specifications.filter((_, i) => i !== index),
    }));
  };

  const validate = () => {
    if (!form.sku.trim()) return "SKU is required.";
    if (!form.name.trim()) return "Name is required.";
    if (form.price === "" || Number.isNaN(Number(form.price)))
      return "Price must be a number.";
    if (imageSlots.some((s) => s.status === "uploading"))
      return "Please wait for images to finish uploading.";
    if (imageSlots.some((s) => s.status === "error"))
      return "Some images failed to upload. Retry or remove them.";
    for (const option of options) {
      if (option.is_required && selectedValueForOption(option.id) === "") {
        return `Please select a value for "${option.label}".`;
      }

    }
    for (const spec of form.specifications) {
      if (!spec.label.trim() || !spec.value.trim()) {
        return "Every specification needs both a label and a value.";
      }
    }
    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }
    setError(null);
    setSaving(true);
    try {
      const deleteImageEntries = imagesToDelete.map((id) => ({
        type: "delete",
        id,
        document_type: "image",
      }));

      const payload = {
        sku: form.sku.trim(),
        name: form.name.trim(),
        price: Number(form.price),
        stock_quantity:
          form.stock_quantity === "" ? 0 : Number(form.stock_quantity),
        is_active: form.is_active,
        sort_order: Number(form.sort_order) || 0,
        option_values: form.option_values,
        specifications: form.specifications.map((s) => ({
          label: s.label.trim(),
          value: s.value.trim(),
        })),
        images: [...newImages, ...deleteImageEntries],
      };

      if (isEdit) {
        await updateVariant(productId, variant.id, payload);
      } else {
        await createVariant(productId, payload);
      }
      onSaved();
    } catch (err) {
      setError(
        "Failed to save variant. Please check the fields and try again."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="pv-modal-overlay" onClick={onClose}>
      <div className="pv-modal" onClick={(e) => e.stopPropagation()}>
        <div className="pv-modal-header">
          <h2 className="pv-modal-title">
            {isEdit ? "Edit Variant" : "Add Variant"}
          </h2>
          <button className="pv-modal-close" onClick={onClose}>
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
              <path
                d="M4 4l10 10M14 4L4 14"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="pv-modal-body">
            {error && <div className="pv-modal-error">{error}</div>}

            <div className="pv-field-row">
              <div className="pv-field">
                <label>SKU</label>
                <input
                  type="text"
                  placeholder="USB-64"
                  value={form.sku}
                  onChange={(e) => updateField("sku", e.target.value)}
                />
              </div>
              <div className="pv-field">
                <label>Name</label>
                <input
                  type="text"
                  placeholder="64 GB"
                  value={form.name}
                  onChange={(e) => updateField("name", e.target.value)}
                />
              </div>
            </div>

            <div className="pv-field-row">
              <div className="pv-field">
                <label>Price</label>
                <input
                  type="number"
                  step="0.01"
                  placeholder="599"
                  value={form.price}
                  onChange={(e) => updateField("price", e.target.value)}
                />
              </div>
              <div className="pv-field">
                <label>Stock Quantity</label>
                <input
                  type="number"
                  placeholder="25"
                  value={form.stock_quantity}
                  onChange={(e) =>
                    updateField("stock_quantity", e.target.value)
                  }
                />
              </div>
              <div className="pv-field">
                <label>Sort Order</label>
                <input
                  type="number"
                  value={form.sort_order}
                  onChange={(e) => updateField("sort_order", e.target.value)}
                />
              </div>
              <div className="pv-checkbox-field">
                <input
                  type="checkbox"
                  id="pv-is-active"
                  checked={form.is_active}
                  onChange={(e) => updateField("is_active", e.target.checked)}
                />
                <label htmlFor="pv-is-active">Active</label>
              </div>
            </div>

            <div>
              <div className="pv-section-title">Option Values</div>
              {options.length === 0 ? (
                <div className="pv-no-options-msg">
                  This product has no options yet. Add options first if this
                  variant should be tied to a specific combination (e.g.
                  Capacity: 64 GB).
                </div>
              ) : (
                <div className="pv-field-row">
                  {options.map((option) => (
                    <div className="pv-field" key={option.id}>
                      <label>
                        {option.label}
                        {option.is_required ? " *" : ""}
                      </label>
                      <select
                        value={selectedValueForOption(option.id)}
                        onChange={(e) =>
                          handleOptionValueChange(option.id, e.target.value)
                        }
                      >
                        <option value="">— None —</option>
                        {(option.values || []).map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <div className="pv-images-section-head">
                <div className="pv-section-title" style={{ marginBottom: 0 }}>
                  Specifications
                </div>

                <button
                  type="button"
                  className="pv-add-spec-btn"
                  onClick={addSpecification}
                >
                  + Add Specification
                </button>
              </div>

              {form.specifications.map((spec, index) => (
                <div className="pv-spec-row" key={index}>
                  <input
                    type="text"
                    placeholder="Label"
                    value={spec.label}
                    onChange={(e) =>
                      updateSpecification(index, "label", e.target.value)
                    }
                  />

                  <input
                    type="text"
                    placeholder="Value"
                    value={spec.value}
                    onChange={(e) =>
                      updateSpecification(index, "value", e.target.value)
                    }
                  />
                  <button
                    type="button"
                    className="po-value-remove-btn"
                    onClick={() => removeSpecification(index)}
                    title="Remove value"
                  >
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                      <path
                        d="M3.5 3.5l9 9M12.5 3.5l-9 9"
                        stroke="currentColor"
                        strokeWidth="1.75"
                        strokeLinecap="round"
                      />
                    </svg>
                  </button>

                </div>
              ))}
            </div>

            <div>
              <div className="pv-images-section-head">
                <div className="pv-section-title" style={{ marginBottom: 0 }}>
                  Images
                </div>
              </div>

              <div
                className="pv-dropzone"
                onClick={() => fileInputRef.current?.click()}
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
                />
                <div className="pv-dropzone-icon">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                    <rect x="3" y="5" width="18" height="14" rx="2.5" stroke="currentColor" strokeWidth="1.5" />
                    <circle cx="8.5" cy="10.5" r="1.5" stroke="currentColor" strokeWidth="1.5" />
                    <path d="M3 16l4.5-4.5 3 3 3-3 4.5 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
                <p className="pv-dropzone-title">Click or drag images here</p>
                <p className="pv-dropzone-hint">JPEG, PNG, WEBP — multiple allowed</p>
              </div>

              <div className="pv-img-grid">
                {existingImages.map((img) => (
                  <div key={`existing-${img.id}`} className="pv-img-tile pv-img-tile--done">
                    {img.url ? (
                      <img src={img.url} alt="" className="pv-img-thumb" />
                    ) : (
                      <div className="pv-image-thumb-fallback">
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                          <rect x="2" y="3" width="12" height="10" rx="1.5" stroke="currentColor" strokeWidth="1.3" />
                        </svg>
                      </div>
                    )}
                    <div className="pv-img-actions">
                      <button
                        type="button"
                        className="pv-img-btn pv-img-btn--remove"
                        onClick={() => removeExistingImage(img)}
                        title="Remove image"
                      >
                        <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                          <path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                        </svg>
                      </button>
                    </div>
                  </div>
                ))}

                {imageSlots.map((slot) => (
                  <div key={slot.id} className={`pv-img-tile pv-img-tile--${slot.status}`}>
                    <img src={slot.preview} alt="" className="pv-img-thumb" />

                    {slot.status === "uploading" && (
                      <div className="pv-img-overlay">
                        <span className="pv-spinner" style={{ width: "16px", height: "16px", borderWidth: "2.5px" }} />
                      </div>
                    )}

                    {slot.status === "error" && (
                      <div className="pv-img-overlay pv-img-overlay--error">
                        <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                          <circle cx="9" cy="9" r="8" stroke="#fff" strokeWidth="1.5" />
                          <path d="M9 5v4M9 12h.01" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" />
                        </svg>
                      </div>
                    )}

                    {slot.status === "done" && (
                      <div className="pv-img-badge">
                        <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                          <path d="M2 5l2 2 4-4" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </div>
                    )}

                    <div className="pv-img-actions">
                      {slot.status === "error" && (
                        <button
                          type="button"
                          className="pv-img-btn pv-img-btn--retry"
                          onClick={() => retryUpload(slot)}
                          title="Retry"
                        >
                          <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                            <path d="M10 6A4 4 0 112 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                            <path d="M10 3v3h-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" style={{ strokeLinejoin: "round" }} />
                          </svg>
                        </button>
                      )}
                      <button
                        type="button"
                        className="pv-img-btn pv-img-btn--remove"
                        onClick={() => removeNewImage(slot)}
                        title="Remove"
                      >
                        <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                          <path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                        </svg>
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {existingImages.length === 0 && imageSlots.length === 0 && (
                <div className="pv-no-images-msg" style={{ marginTop: "0.5rem" }}>No images added yet.</div>
              )}
            </div>
          </div>

          <div className="pv-modal-footer">
            <button
              type="button"
              className="pv-cancel-btn"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </button>
            <button type="submit" className="pv-save-btn" disabled={saving}>
              {saving ? "Saving…" : isEdit ? "Save Changes" : "Create Variant"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ProductVariants;