"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/app/components/DashboardLayout";
import { getProductMaster, deleteProductMaster } from "@/api/productMaster";

const ProductCategoryList = () => {
  const router = useRouter();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await getProductMaster();
      setCategories(res.data?.data || res.data || []);
    } catch (err) {
      setError("Failed to load categories. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const getParentName = (parentId) => {
    if (!parentId) return null;
    const parent = categories.find((c) => c.id === parentId);
    return parent?.name || null;
  };

  const handleDelete = async (cat) => {
    if (!window.confirm(`Delete "${cat.name}"? This cannot be undone.`)) return;
    try {
      setDeletingId(cat.id);
      await deleteProductMaster(cat.id);
      setCategories((prev) => prev.filter((c) => c.id !== cat.id));
    } catch (err) {
      setError("Failed to delete category. Please try again.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <DashboardLayout>
      <div className="pc-page">
        {/* Header */}
        <div className="pc-header">
          <div className="pc-header-left">
            <h1 className="pc-title">Product Categories</h1>
            <p className="pc-subtitle">Manage master product categories</p>
          </div>
          <button
            className="pc-create-btn"
            onClick={() => router.push("/masters/product-category/create")}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M8 1v14M1 8h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            Create Category
          </button>
        </div>

        {/* Table Card */}
        <div className="pc-card">
          {loading ? (
            <div className="pc-state">
              <div className="pc-spinner" />
              <span>Loading categories…</span>
            </div>
          ) : error ? (
            <div className="pc-state pc-state--error">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.5" />
                <path d="M12 8v4M12 16h.01" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              <span>{error}</span>
              <button className="pc-retry-btn" onClick={fetchCategories}>Retry</button>
            </div>
          ) : categories.length === 0 ? (
            <div className="pc-state">
              <svg width="40" height="40" viewBox="0 0 40 40" fill="none">
                <rect x="6" y="10" width="28" height="22" rx="3" stroke="#BBBBBB" strokeWidth="1.5" />
                <path d="M13 16h14M13 21h8" stroke="#BBBBBB" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              <span style={{ color: "var(--color-gray)" }}>No categories yet.</span>
              <button
                className="pc-create-btn"
                onClick={() => router.push("/masters/product-category/create")}
              >
                Create your first category
              </button>
            </div>
          ) : (
            <table className="pc-table">
              <thead>
                <tr>
                  <th className="pc-th pc-th--num">#</th>
                  <th className="pc-th">Category Name</th>
                  <th className="pc-th">Parent</th>
                  <th className="pc-th">Status</th>
                  <th className="pc-th pc-th--right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((cat, idx) => {
                  const parentName = getParentName(cat.parent_id);
                  return (
                    <tr key={cat.id ?? idx} className="pc-tr">
                      <td className="pc-td pc-td--num">{idx + 1}</td>
                      <td className="pc-td">
                        <span className="pc-name-badge">{cat.name}</span>
                        {cat.description && (
                          <div className="pc-description">{cat.description}</div>
                        )}
                      </td>
                      <td className="pc-td">
                        {parentName ? (
                          <span className="pc-parent-badge">{parentName}</span>
                        ) : (
                          <span className="pc-muted">—</span>
                        )}
                      </td>
                      <td className="pc-td">
                        <span className={`pc-status-badge ${cat.is_active ? "pc-status-badge--active" : "pc-status-badge--inactive"}`}>
                          {cat.is_active ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="pc-td pc-td--right">
                        <div className="pc-actions">
                          <button
                            className="pc-action-btn"
                            onClick={() =>
                              router.push(`/masters/product-category/edit/${cat.id}`)
                            }
                          >
                            Edit
                          </button>
                          <button
                            className="pc-action-btn pc-action-btn--danger"
                            onClick={() => handleDelete(cat)}
                            disabled={deletingId === cat.id}
                          >
                            {deletingId === cat.id ? "Deleting…" : "Delete"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        <style>{`
          .pc-page {
            display: flex;
            flex-direction: column;
            gap: 1.5rem;
          }

          /* Header */
          .pc-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            flex-wrap: wrap;
            gap: 1rem;
          }
          .pc-header-left { display: flex; flex-direction: column; gap: 2px; }
          .pc-title {
            font-size: 1.4rem;
            font-weight: 800;
            color: var(--color-midnight-blue);
            margin: 0;
            letter-spacing: -0.01em;
          }
          .pc-subtitle {
            font-size: 0.8125rem;
            color: var(--color-gray);
            margin: 0;
          }

          /* Create button */
          .pc-create-btn {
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
          }
          .pc-create-btn:hover { background: #e09a00; }
          .pc-create-btn:active { transform: scale(0.97); }

          /* Card */
          .pc-card {
            background: var(--color-white, #fffefa);
            border-radius: 14px;
            border: 1px solid rgba(17,18,18,0.07);
            overflow: hidden;
            box-shadow: 0 2px 12px rgba(0,0,0,0.05);
          }

          /* Empty / loading state */
          .pc-state {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 0.75rem;
            padding: 3.5rem 1rem;
            color: var(--color-gray);
            font-size: 0.875rem;
          }
          .pc-state--error { color: #dc2626; }

          .pc-spinner {
            width: 28px;
            height: 28px;
            border: 3px solid rgba(255,174,0,0.2);
            border-top-color: var(--color-orange);
            border-radius: 50%;
            animation: pc-spin 0.7s linear infinite;
          }
          @keyframes pc-spin { to { transform: rotate(360deg); } }

          .pc-retry-btn {
            padding: 0.4rem 1rem;
            border: 1.5px solid #dc2626;
            border-radius: 8px;
            background: none;
            color: #dc2626;
            font-size: 0.8125rem;
            font-weight: 600;
            cursor: pointer;
          }
          .pc-retry-btn:hover { background: #fef2f2; }

          /* Table */
          .pc-table {
            width: 100%;
            border-collapse: collapse;
          }
          .pc-th {
            padding: 0.85rem 1.25rem;
            text-align: left;
            font-size: 0.72rem;
            font-weight: 700;
            letter-spacing: 0.1em;
            text-transform: uppercase;
            color: var(--color-gray);
            background: var(--color-linen, #f7f4e9);
            border-bottom: 1px solid rgba(17,18,18,0.07);
          }
          .pc-th--num { width: 56px; }
          .pc-th--right { text-align: right; }

          .pc-tr {
            border-bottom: 1px solid rgba(17,18,18,0.05);
            transition: background 0.13s;
          }
          .pc-tr:last-child { border-bottom: none; }
          .pc-tr:hover { background: rgba(255,174,0,0.04); }

          .pc-td {
            padding: 0.9rem 1.25rem;
            font-size: 0.875rem;
            color: var(--color-dark-slate-gray);
            vertical-align: middle;
          }
          .pc-td--num {
            color: var(--color-silver);
            font-size: 0.8125rem;
          }
          .pc-td--right { text-align: right; }

          .pc-name-badge {
            display: inline-flex;
            align-items: center;
            gap: 0.45rem;
            font-weight: 600;
            color: var(--color-midnight-blue);
          }
          .pc-name-badge::before {
            content: '';
            display: inline-block;
            width: 7px;
            height: 7px;
            border-radius: 50%;
            background: var(--color-orange);
            flex-shrink: 0;
          }
          .pc-description {
            margin: 3px 0 0 1.15rem;
            font-size: 0.75rem;
            color: var(--color-gray);
          }

          .pc-parent-badge {
            display: inline-flex;
            align-items: center;
            padding: 0.2rem 0.6rem;
            border-radius: 999px;
            background: var(--color-linen, #f7f4e9);
            color: var(--color-dark-slate-gray);
            font-size: 0.75rem;
            font-weight: 600;
          }
          .pc-muted { color: var(--color-silver); }

          .pc-status-badge {
            display: inline-flex;
            align-items: center;
            gap: 0.35rem;
            padding: 0.2rem 0.65rem;
            border-radius: 999px;
            font-size: 0.75rem;
            font-weight: 700;
          }
          .pc-status-badge::before {
            content: '';
            width: 6px;
            height: 6px;
            border-radius: 50%;
          }
          .pc-status-badge--active {
            background: #f0fdf4;
            color: #15803d;
          }
          .pc-status-badge--active::before { background: #22c55e; }
          .pc-status-badge--inactive {
            background: #f4f4f5;
            color: #71717a;
          }
          .pc-status-badge--inactive::before { background: #a1a1aa; }

          .pc-actions {
            display: inline-flex;
            gap: 0.5rem;
          }

          .pc-action-btn {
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
          .pc-action-btn:hover {
            background: var(--color-linen);
            border-color: var(--color-orange);
            color: var(--color-midnight-blue);
          }
          .pc-action-btn--danger {
            border-color: #fecaca;
            color: #dc2626;
          }
          .pc-action-btn--danger:hover {
            background: #fef2f2;
            border-color: #dc2626;
            color: #dc2626;
          }
          .pc-action-btn:disabled {
            opacity: 0.55;
            cursor: not-allowed;
          }
        `}</style>
      </div>
    </DashboardLayout>
  );
};

export default ProductCategoryList;