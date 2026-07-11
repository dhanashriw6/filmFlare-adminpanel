"use client";
import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import DashboardLayout from "@/app/components/DashboardLayout";
import {
  getOptions,
  createOption,
  updateOption,
  deleteOption,
} from "@/api/options";

const INPUT_TYPES = [
  { value: "select", label: "Select (dropdown / pills)" },
  { value: "color", label: "Color (swatches)" },
  { value: "number", label: "Number (stepper / buttons)" },
  { value: "text", label: "Text (pills)" },
];

const emptyValue = () => ({
  value: "",
  label: "",
  meta: {},
  sort_order: 0,
});

const emptyOption = () => ({
  key: "",
  label: "",
  input_type: "select",
  is_required: false,
  sort_order: 0,
  values: [emptyValue()],
});

const ProductOptions = () => {
  const router = useRouter();
  const params = useParams();
  const productId = params?.id;

  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingOption, setEditingOption] = useState(null); // null = create mode

  useEffect(() => {
    if (productId) fetchOptions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId]);

  const fetchOptions = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await getOptions(productId);
      const list = res.data?.data?.options || res.data || [];
      setOptions(
        [...list].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
      );
    } catch (err) {
      setError("Failed to load options. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const openCreateModal = () => {
    setEditingOption(null);
    setModalOpen(true);
  };

  const openEditModal = (option) => {
    setEditingOption(option);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingOption(null);
  };

  const handleSaved = () => {
    closeModal();
    fetchOptions();
  };

  const handleDelete = async (option) => {
    if (
      !window.confirm(
        `Delete option "${option.label}"? This will remove all its values too.`
      )
    )
      return;
    try {
      setDeletingId(option.id);
      await deleteOption(productId, option.id);
      setOptions((prev) => prev.filter((o) => o.id !== option.id));
    } catch (err) {
      setError("Failed to delete option. Please try again.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <DashboardLayout>
      <div className="po-page">
        {/* Header */}
        <div className="po-header">
          <div className="po-header-left">
            <button
              className="po-back-btn"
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
            <h1 className="po-title">Product Options</h1>
            <p className="po-subtitle">
              Define selectable options and their values for this product
            </p>
          </div>
          <button className="po-create-btn" onClick={openCreateModal}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path
                d="M8 1v14M1 8h14"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
            Add Option
          </button>
        </div>

        {/* Content */}
        {loading ? (
          <div className="po-card">
            <div className="po-state">
              <div className="po-spinner" />
              <span>Loading options…</span>
            </div>
          </div>
        ) : error ? (
          <div className="po-card">
            <div className="po-state po-state--error">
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
              <button className="po-retry-btn" onClick={fetchOptions}>
                Retry
              </button>
            </div>
          </div>
        ) : options.length === 0 ? (
          <div className="po-card">
            <div className="po-state">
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
                No options yet.
              </span>
              <button className="po-create-btn" onClick={openCreateModal}>
                Add your first option
              </button>
            </div>
          </div>
        ) : (
          <div className="po-list">
            {options.map((option) => (
              <div className="po-option-card" key={option.id}>
                <div className="po-option-head">
                  <div className="po-option-head-left">
                    <span className="po-option-label">{option.label}</span>
                    <span className="po-option-key">{option.key}</span>
                    <span
                      className={`po-type-badge po-type-badge--${option.input_type}`}
                    >
                      {option.input_type}
                    </span>
                    {option.is_required ? (
                      <span className="po-required-badge">Required</span>
                    ) : null}
                  </div>
                  <div className="po-option-actions">
                    <button
                      className="po-action-btn"
                      onClick={() => openEditModal(option)}
                    >
                      Edit
                    </button>
                    <button
                      className="po-action-btn po-action-btn--danger"
                      onClick={() => handleDelete(option)}
                      disabled={deletingId === option.id}
                    >
                      {deletingId === option.id ? "Deleting…" : "Delete"}
                    </button>
                  </div>
                </div>

                <ValuesPreview option={option} />
              </div>
            ))}
          </div>
        )}

        {modalOpen && (
          <OptionModal
            productId={productId}
            option={editingOption}
            onClose={closeModal}
            onSaved={handleSaved}
          />
        )}

        <style>{`
          .po-page { display: flex; flex-direction: column; gap: 1.5rem; }

          .po-header {
            display: flex;
            align-items: flex-start;
            justify-content: space-between;
            flex-wrap: wrap;
            gap: 1rem;
          }
          .po-header-left { display: flex; flex-direction: column; gap: 4px; }

          .po-back-btn {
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
          .po-back-btn:hover { color: var(--color-midnight-blue); }

          .po-title {
            font-size: 1.4rem;
            font-weight: 800;
            color: var(--color-midnight-blue);
            margin: 0;
            letter-spacing: -0.01em;
          }
          .po-subtitle { font-size: 0.8125rem; color: var(--color-gray); margin: 0; }

          .po-create-btn {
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
          .po-create-btn:hover { background: #e09a00; }
          .po-create-btn:active { transform: scale(0.97); }

          .po-card {
            background: var(--color-white, #fffefa);
            border-radius: 14px;
            border: 1px solid rgba(17,18,18,0.07);
            overflow: hidden;
            box-shadow: 0 2px 12px rgba(0,0,0,0.05);
          }

          .po-state {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 0.75rem;
            padding: 3.5rem 1rem;
            color: var(--color-gray);
            font-size: 0.875rem;
          }
          .po-state--error { color: #dc2626; }

          .po-spinner {
            width: 28px; height: 28px;
            border: 3px solid rgba(255,174,0,0.2);
            border-top-color: var(--color-orange);
            border-radius: 50%;
            animation: po-spin 0.7s linear infinite;
          }
          @keyframes po-spin { to { transform: rotate(360deg); } }

          .po-retry-btn {
            padding: 0.4rem 1rem;
            border: 1.5px solid #dc2626;
            border-radius: 8px;
            background: none;
            color: #dc2626;
            font-size: 0.8125rem;
            font-weight: 600;
            cursor: pointer;
          }
          .po-retry-btn:hover { background: #fef2f2; }

          .po-list { display: flex; flex-direction: column; gap: 1rem; }

          .po-option-card {
            background: var(--color-white, #fffefa);
            border-radius: 14px;
            border: 1px solid rgba(17,18,18,0.07);
            box-shadow: 0 2px 12px rgba(0,0,0,0.05);
            padding: 1.1rem 1.25rem;
            display: flex;
            flex-direction: column;
            gap: 0.9rem;
          }

          .po-option-head {
            display: flex;
            align-items: center;
            justify-content: space-between;
            flex-wrap: wrap;
            gap: 0.75rem;
          }
          .po-option-head-left {
            display: flex;
            align-items: center;
            gap: 0.6rem;
            flex-wrap: wrap;
          }
          .po-option-label {
            font-size: 0.95rem;
            font-weight: 700;
            color: var(--color-midnight-blue);
          }
          .po-option-key {
            font-size: 0.75rem;
            font-family: ui-monospace, monospace;
            color: var(--color-gray);
            background: var(--color-linen, #f7f4e9);
            padding: 0.15rem 0.5rem;
            border-radius: 6px;
          }

          .po-type-badge {
            display: inline-flex;
            align-items: center;
            padding: 0.2rem 0.6rem;
            border-radius: 999px;
            background: rgba(255,174,0,0.1);
            color: #b45309;
            font-size: 0.72rem;
            font-weight: 700;
            text-transform: capitalize;
          }

          .po-required-badge {
            display: inline-flex;
            align-items: center;
            padding: 0.2rem 0.6rem;
            border-radius: 999px;
            background: #fef2f2;
            color: #dc2626;
            font-size: 0.72rem;
            font-weight: 700;
          }

          .po-option-actions { display: inline-flex; gap: 0.5rem; }

          .po-action-btn {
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
          .po-action-btn:hover {
            background: var(--color-linen);
            border-color: var(--color-orange);
            color: var(--color-midnight-blue);
          }
          .po-action-btn--danger { border-color: #fecaca; color: #dc2626; }
          .po-action-btn--danger:hover {
            background: #fef2f2; border-color: #dc2626; color: #dc2626;
          }
          .po-action-btn:disabled { opacity: 0.55; cursor: not-allowed; }

          /* Values preview */
          .po-values-row {
            display: flex;
            flex-wrap: wrap;
            gap: 0.5rem;
          }

          .po-pill {
            display: inline-flex;
            align-items: center;
            padding: 0.3rem 0.75rem;
            border-radius: 999px;
            background: var(--color-linen, #f7f4e9);
            border: 1px solid rgba(17,18,18,0.07);
            font-size: 0.8125rem;
            font-weight: 600;
            color: var(--color-dark-slate-gray);
          }

          .po-number-pill {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            min-width: 2.2rem;
            padding: 0.3rem 0.6rem;
            border-radius: 8px;
            background: var(--color-white, #fffefa);
            border: 1.5px solid rgba(17,18,18,0.12);
            font-size: 0.8125rem;
            font-weight: 700;
            font-family: ui-monospace, monospace;
            color: var(--color-midnight-blue);
          }

          .po-swatch-wrap {
            display: inline-flex;
            flex-direction: column;
            align-items: center;
            gap: 0.3rem;
          }
          .po-swatch {
            width: 26px; height: 26px;
            border-radius: 50%;
            border: 2px solid rgba(17,18,18,0.12);
            box-shadow: 0 1px 3px rgba(0,0,0,0.12);
          }
          .po-swatch-label {
            font-size: 0.68rem;
            color: var(--color-gray);
            max-width: 60px;
            text-align: center;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
          }

          .po-empty-values {
            font-size: 0.8125rem;
            color: var(--color-silver);
            font-style: italic;
          }

          /* Modal */
          .po-modal-overlay {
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
          .po-modal {
            background: var(--color-white, #fffefa);
            border-radius: 16px;
            width: 100%;
            max-width: 640px;
            box-shadow: 0 12px 40px rgba(0,0,0,0.2);
            display: flex;
            flex-direction: column;
            max-height: calc(100vh - 6rem);
          }
          .po-modal-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 1.25rem 1.5rem;
            border-bottom: 1px solid rgba(17,18,18,0.07);
          }
          .po-modal-title {
            font-size: 1.05rem;
            font-weight: 800;
            color: var(--color-midnight-blue);
            margin: 0;
          }
          .po-modal-close {
            border: none;
            background: none;
            cursor: pointer;
            color: var(--color-gray);
            padding: 4px;
            border-radius: 6px;
            line-height: 0;
          }
          .po-modal-close:hover { background: var(--color-linen); color: var(--color-midnight-blue); }

          .po-modal-body {
            padding: 1.5rem;
            overflow-y: auto;
            display: flex;
            flex-direction: column;
            gap: 1.1rem;
          }

          .po-field-row { display: flex; gap: 0.9rem; flex-wrap: wrap; }
          .po-field { display: flex; flex-direction: column; gap: 0.35rem; flex: 1 1 200px; }
          .po-field label {
            font-size: 0.75rem;
            font-weight: 700;
            color: var(--color-gray);
            text-transform: uppercase;
            letter-spacing: 0.04em;
          }
          .po-field input[type="text"],
          .po-field input[type="number"],
          .po-field select {
            padding: 0.55rem 0.75rem;
            border: 1.5px solid rgba(17,18,18,0.12);
            border-radius: 9px;
            font-size: 0.875rem;
            color: var(--color-dark-slate-gray);
            background: var(--color-white, #fffefa);
            font-family: inherit;
          }
          .po-field input:focus,
          .po-field select:focus {
            outline: none;
            border-color: var(--color-orange);
          }

          .po-checkbox-field {
            display: flex;
            align-items: center;
            gap: 0.5rem;
            flex: 1 1 200px;
          }
          .po-checkbox-field label {
            font-size: 0.8125rem;
            font-weight: 600;
            color: var(--color-dark-slate-gray);
          }
          .po-checkbox-field input { width: 16px; height: 16px; accent-color: var(--color-orange); }

          .po-values-section-head {
            display: flex;
            align-items: center;
            justify-content: space-between;
          }
          .po-values-section-title {
            font-size: 0.8rem;
            font-weight: 700;
            color: var(--color-midnight-blue);
            text-transform: uppercase;
            letter-spacing: 0.04em;
          }

          .po-add-value-btn {
            display: inline-flex;
            align-items: center;
            gap: 0.3rem;
            border: 1.5px dashed rgba(255,174,0,0.5);
            background: rgba(255,174,0,0.05);
            color: #b45309;
            border-radius: 8px;
            padding: 0.35rem 0.75rem;
            font-size: 0.78rem;
            font-weight: 700;
            cursor: pointer;
          }
          .po-add-value-btn:hover { background: rgba(255,174,0,0.12); }

          .po-value-row {
            display: flex;
            align-items: center;
            gap: 0.5rem;
            background: var(--color-linen, #f7f4e9);
            border-radius: 10px;
            padding: 0.6rem 0.7rem;
          }
          .po-value-row input[type="text"] {
            padding: 0.45rem 0.6rem;
            border: 1.5px solid rgba(17,18,18,0.1);
            border-radius: 7px;
            font-size: 0.8125rem;
            flex: 1 1 auto;
            min-width: 0;
            background: var(--color-white, #fffefa);
          }
          .po-value-row input[type="text"]:focus { outline: none; border-color: var(--color-orange); }
          .po-value-row input[type="color"] {
            width: 34px; height: 34px;
            border: 1.5px solid rgba(17,18,18,0.1);
            border-radius: 7px;
            padding: 2px;
            cursor: pointer;
            background: var(--color-white, #fffefa);
            flex-shrink: 0;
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

          .po-no-values-msg {
            font-size: 0.8125rem;
            color: var(--color-silver);
            font-style: italic;
            padding: 0.5rem 0;
          }

          .po-modal-error {
            font-size: 0.8125rem;
            color: #dc2626;
            background: #fef2f2;
            border: 1px solid #fecaca;
            border-radius: 8px;
            padding: 0.6rem 0.85rem;
          }

          .po-modal-footer {
            display: flex;
            justify-content: flex-end;
            gap: 0.75rem;
            padding: 1.1rem 1.5rem;
            border-top: 1px solid rgba(17,18,18,0.07);
          }

          .po-cancel-btn {
            padding: 0.55rem 1.1rem;
            border-radius: 10px;
            border: 1.5px solid rgba(17,18,18,0.12);
            background: none;
            font-size: 0.875rem;
            font-weight: 700;
            color: var(--color-dark-slate-gray);
            cursor: pointer;
          }
          .po-cancel-btn:hover { background: var(--color-linen); }

          .po-save-btn {
            padding: 0.55rem 1.25rem;
            border-radius: 10px;
            border: none;
            background: var(--color-orange);
            font-size: 0.875rem;
            font-weight: 700;
            color: var(--color-midnight-blue);
            cursor: pointer;
          }
          .po-save-btn:hover { background: #e09a00; }
          .po-save-btn:disabled { opacity: 0.6; cursor: not-allowed; }
        `}</style>
      </div>
    </DashboardLayout>
  );
};

/**
 * Renders the values of an option differently depending on input_type.
 * The underlying data model (values array of {value,label,meta,sort_order})
 * never changes - input_type is only a display hint.
 */
const ValuesPreview = ({ option }) => {
  const values = [...(option.values || [])].sort(
    (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)
  );

  if (values.length === 0) {
    return <div className="po-empty-values">No values added yet.</div>;
  }

  if (option.input_type === "color") {
    return (
      <div className="po-values-row">
        {values.map((v, i) => (
          <div className="po-swatch-wrap" key={i} title={v.label}>
            <span
              className="po-swatch"
              style={{ background: v.meta?.hex || "#e5e5e5" }}
            />
            <span className="po-swatch-label">{v.label}</span>
          </div>
        ))}
      </div>
    );
  }

  if (option.input_type === "number") {
    return (
      <div className="po-values-row">
        {values.map((v, i) => (
          <span className="po-number-pill" key={i} title={v.label}>
            {v.label}
          </span>
        ))}
      </div>
    );
  }

  // select and text (and any other future type) both render as simple pills
  return (
    <div className="po-values-row">
      {values.map((v, i) => (
        <span className="po-pill" key={i}>
          {v.label}
        </span>
      ))}
    </div>
  );
};

/**
 * Create / Edit modal for a single option, including its values.
 */
const OptionModal = ({ productId, option, onClose, onSaved }) => {
  const isEdit = !!option;
  const [form, setForm] = useState(() =>
    option
      ? {
          key: option.key,
          label: option.label,
          input_type: option.input_type,
          is_required: !!option.is_required,
          sort_order: option.sort_order ?? 0,
          values:
            option.values && option.values.length > 0
              ? option.values.map((v) => ({
                  value: v.value,
                  label: v.label,
                  meta: v.meta || {},
                  sort_order: v.sort_order ?? 0,
                }))
              : [emptyValue()],
        }
      : emptyOption()
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const updateValueField = (index, field, value) => {
    setForm((prev) => {
      const values = [...prev.values];
      values[index] = { ...values[index], [field]: value };
      return { ...prev, values };
    });
  };

  const updateValueMeta = (index, metaField, value) => {
    setForm((prev) => {
      const values = [...prev.values];
      values[index] = {
        ...values[index],
        meta: { ...(values[index].meta || {}), [metaField]: value },
      };
      return { ...prev, values };
    });
  };

  const addValueRow = () => {
    setForm((prev) => ({ ...prev, values: [...prev.values, emptyValue()] }));
  };

  const removeValueRow = (index) => {
    setForm((prev) => ({
      ...prev,
      values: prev.values.filter((_, i) => i !== index),
    }));
  };

  const validate = () => {
    if (!form.key.trim()) return "Key is required.";
    if (!form.label.trim()) return "Label is required.";
    if (form.values.length === 0) return "Add at least one value.";
    for (const v of form.values) {
      if (!v.value.trim() || !v.label.trim()) {
        return "Every value needs both a value and a label.";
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
      const payload = {
        key: form.key.trim(),
        label: form.label.trim(),
        input_type: form.input_type,
        is_required: form.is_required,
        sort_order: Number(form.sort_order) || 0,
        values: form.values.map((v, i) => ({
          value: v.value.trim(),
          label: v.label.trim(),
          meta: v.meta && Object.keys(v.meta).length > 0 ? v.meta : undefined,
          sort_order: i,
        })),
      };

      if (isEdit) {
        await updateOption(productId, option.id, payload);
      } else {
        await createOption(productId, payload);
      }
      onSaved();
    } catch (err) {
      setError("Failed to save option. Please check the fields and try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="po-modal-overlay" onClick={onClose}>
      <div className="po-modal" onClick={(e) => e.stopPropagation()}>
        <div className="po-modal-header">
          <h2 className="po-modal-title">
            {isEdit ? "Edit Option" : "Add Option"}
          </h2>
          <button className="po-modal-close" onClick={onClose}>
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
          <div className="po-modal-body">
            {error && <div className="po-modal-error">{error}</div>}

            <div className="po-field-row">
              <div className="po-field">
                <label>Key</label>
                <input
                  type="text"
                  placeholder="capacity"
                  value={form.key}
                  onChange={(e) => updateField("key", e.target.value)}
                />
              </div>
              <div className="po-field">
                <label>Label</label>
                <input
                  type="text"
                  placeholder="Capacity"
                  value={form.label}
                  onChange={(e) => updateField("label", e.target.value)}
                />
              </div>
            </div>

            <div className="po-field-row">
              <div className="po-field">
                <label>Input Type</label>
                <select
                  value={form.input_type}
                  onChange={(e) => updateField("input_type", e.target.value)}
                >
                  {INPUT_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="po-field">
                <label>Sort Order</label>
                <input
                  type="number"
                  value={form.sort_order}
                  onChange={(e) => updateField("sort_order", e.target.value)}
                />
              </div>
              <div className="po-checkbox-field">
                <input
                  type="checkbox"
                  id="po-is-required"
                  checked={form.is_required}
                  onChange={(e) =>
                    updateField("is_required", e.target.checked)
                  }
                />
                <label htmlFor="po-is-required">Required option</label>
              </div>
            </div>

            <div>
              <div className="po-values-section-head">
                <span className="po-values-section-title">Values</span>
                <button
                  type="button"
                  className="po-add-value-btn"
                  onClick={addValueRow}
                >
                  + Add Value
                </button>
              </div>

              {form.values.length === 0 ? (
                <div className="po-no-values-msg">No values yet.</div>
              ) : (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "0.5rem",
                    marginTop: "0.75rem",
                  }}
                >
                  {form.values.map((v, i) => (
                    <div className="po-value-row" key={i}>
                      {form.input_type === "color" && (
                        <input
                          type="color"
                          value={v.meta?.hex || "#111111"}
                          onChange={(e) =>
                            updateValueMeta(i, "hex", e.target.value)
                          }
                          title="Swatch color"
                        />
                      )}
                      <input
                        type="text"
                        placeholder="value (e.g. 128gb)"
                        value={v.value}
                        onChange={(e) =>
                          updateValueField(i, "value", e.target.value)
                        }
                      />
                      <input
                        type="text"
                        placeholder="label (e.g. 128 GB)"
                        value={v.label}
                        onChange={(e) =>
                          updateValueField(i, "label", e.target.value)
                        }
                      />
                      <button
                        type="button"
                        className="po-value-remove-btn"
                        onClick={() => removeValueRow(i)}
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
              )}
            </div>
          </div>

          <div className="po-modal-footer">
            <button
              type="button"
              className="po-cancel-btn"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </button>
            <button type="submit" className="po-save-btn" disabled={saving}>
              {saving ? "Saving…" : isEdit ? "Save Changes" : "Create Option"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ProductOptions;