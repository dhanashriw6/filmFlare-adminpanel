"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/app/components/DashboardLayout";
import { getProducts, archiveProduct } from "@/api/product";
import { getProductMaster } from "@/api/productMaster";

const ProductList = () => {
  const router = useRouter();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [archivingId, setArchivingId] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [productsRes, categoriesRes] = await Promise.all([
        getProducts(),
        getProductMaster().catch(() => ({ data: [] })),
      ]);
      setProducts(productsRes.data?.data || productsRes.data || []);
      setCategories(categoriesRes.data?.data || categoriesRes.data || []);
    } catch (err) {
      setError("Failed to load products. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const getCategoryName = (categoryId) =>
    categories.find((c) => c.id === categoryId)?.name || null;

  const handleArchive = async (product) => {
    if (!window.confirm(`Archive "${product.name}"? It will no longer be available for use.`)) return;
    try {
      setArchivingId(product.id);
      await archiveProduct(product.id);
      setProducts((prev) => prev.filter((p) => p.id !== product.id));
    } catch (err) {
      setError("Failed to archive product. Please try again.");
    } finally {
      setArchivingId(null);
    }
  };

  return (
    <DashboardLayout>
      <div className="pl-page">
        {/* Header */}
        <div className="pl-header">
          <div className="pl-header-left">
            <h1 className="pl-title">Products</h1>
            <p className="pl-subtitle">Manage the master product catalog</p>
          </div>
          <button
            className="pl-create-btn"
            onClick={() => router.push("/masters/product/create")}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M8 1v14M1 8h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            Create Product
          </button>
        </div>

        {/* Table Card */}
        <div className="pl-card">
          {loading ? (
            <div className="pl-state">
              <div className="pl-spinner" />
              <span>Loading products…</span>
            </div>
          ) : error ? (
            <div className="pl-state pl-state--error">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.5" />
                <path d="M12 8v4M12 16h.01" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              <span>{error}</span>
              <button className="pl-retry-btn" onClick={fetchData}>Retry</button>
            </div>
          ) : products.length === 0 ? (
            <div className="pl-state">
              <svg width="40" height="40" viewBox="0 0 40 40" fill="none">
                <rect x="6" y="10" width="28" height="22" rx="3" stroke="#BBBBBB" strokeWidth="1.5" />
                <path d="M13 16h14M13 21h8" stroke="#BBBBBB" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              <span style={{ color: "var(--color-gray)" }}>No products yet.</span>
              <button
                className="pl-create-btn"
                onClick={() => router.push("/masters/product/create")}
              >
                Create your first product
              </button>
            </div>
          ) : (
            <table className="pl-table">
              <thead>
                <tr>
                  <th className="pl-th pl-th--num">#</th>
                  <th className="pl-th">Product</th>
                  <th className="pl-th">Type</th>
                  <th className="pl-th">Category</th>
                  <th className="pl-th">Currency</th>
                  <th className="pl-th">Status</th>
                  <th className="pl-th pl-th--right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((product, idx) => (
                  <tr key={product.id ?? idx} className="pl-tr">
                    <td className="pl-td pl-td--num">{idx + 1}</td>
                    <td className="pl-td">
                      <span className="pl-name-badge">{product.name}</span>
                      <div className="pl-slug">/{product.slug}</div>
                    </td>
                    <td className="pl-td">
                      <span className="pl-type-badge">{product.product_type}</span>
                    </td>
                    <td className="pl-td">
                      {getCategoryName(product.category_id) || <span className="pl-muted">—</span>}
                    </td>
                    <td className="pl-td">{product.currency || <span className="pl-muted">—</span>}</td>
                    <td className="pl-td">
                      <span className={`pl-status-badge ${product.is_active ? "pl-status-badge--active" : "pl-status-badge--inactive"}`}>
                        {product.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="pl-td pl-td--right">
                      <div className="pl-actions">
                        <button
                          className="pl-action-btn"
                          onClick={() => router.push(`/masters/product/edit/${product.id}`)}
                        >
                          Edit
                        </button>
                        <button
                          className="pl-action-btn pl-action-btn--options"
                          onClick={() => router.push(`/masters/product/${product.id}/options`)}
                        >
                          Options
                        </button>
                        <button
                          className="pl-action-btn pl-action-btn--variants"
                          onClick={() => router.push(`/masters/product/variants/${product.id}`)}
                        >
                          Variants
                        </button>
                        <button
                          className="pl-action-btn"
                          onClick={() => router.push(`/masters/product/view/${product.id}`)}
                        >
                          View
                        </button>
                        <button
                          className="pl-action-btn pl-action-btn--danger"
                          onClick={() => handleArchive(product)}
                          disabled={archivingId === product.id}
                        >
                          {archivingId === product.id ? "Archiving…" : "Archive"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <style>{`
          .pl-page {
            display: flex;
            flex-direction: column;
            gap: 1.5rem;
          }

          .pl-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            flex-wrap: wrap;
            gap: 1rem;
          }
          .pl-header-left { display: flex; flex-direction: column; gap: 2px; }
          .pl-title {
            font-size: 1.4rem;
            font-weight: 800;
            color: var(--color-midnight-blue);
            margin: 0;
            letter-spacing: -0.01em;
          }
          .pl-subtitle {
            font-size: 0.8125rem;
            color: var(--color-gray);
            margin: 0;
          }

          .pl-create-btn {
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
          .pl-create-btn:hover { background: #e09a00; }
          .pl-create-btn:active { transform: scale(0.97); }

          .pl-card {
            background: var(--color-white, #fffefa);
            border-radius: 14px;
            border: 1px solid rgba(17,18,18,0.07);
            overflow: hidden;
            box-shadow: 0 2px 12px rgba(0,0,0,0.05);
          }

          .pl-state {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 0.75rem;
            padding: 3.5rem 1rem;
            color: var(--color-gray);
            font-size: 0.875rem;
          }
          .pl-state--error { color: #dc2626; }

          .pl-spinner {
            width: 28px;
            height: 28px;
            border: 3px solid rgba(255,174,0,0.2);
            border-top-color: var(--color-orange);
            border-radius: 50%;
            animation: pl-spin 0.7s linear infinite;
          }
          @keyframes pl-spin { to { transform: rotate(360deg); } }

          .pl-retry-btn {
            padding: 0.4rem 1rem;
            border: 1.5px solid #dc2626;
            border-radius: 8px;
            background: none;
            color: #dc2626;
            font-size: 0.8125rem;
            font-weight: 600;
            cursor: pointer;
          }
          .pl-retry-btn:hover { background: #fef2f2; }

          .pl-table {
            width: 100%;
            border-collapse: collapse;
          }
          .pl-th {
            padding: 0.85rem 1.25rem;
            text-align: left;
            font-size: 0.72rem;
            font-weight: 700;
            letter-spacing: 0.1em;
            text-transform: uppercase;
            color: var(--color-gray);
            background: var(--color-linen, #f7f4e9);
            border-bottom: 1px solid rgba(17,18,18,0.07);
            white-space: nowrap;
          }
          .pl-th--num { width: 56px; }
          .pl-th--right { text-align: right; }

          .pl-tr {
            border-bottom: 1px solid rgba(17,18,18,0.05);
            transition: background 0.13s;
          }
          .pl-tr:last-child { border-bottom: none; }
          .pl-tr:hover { background: rgba(255,174,0,0.04); }

          .pl-td {
            padding: 0.9rem 1.25rem;
            font-size: 0.875rem;
            color: var(--color-dark-slate-gray);
            vertical-align: middle;
          }
          .pl-td--num {
            color: var(--color-silver);
            font-size: 0.8125rem;
          }
          .pl-td--right { text-align: right; }

          .pl-name-badge {
            display: inline-flex;
            align-items: center;
            gap: 0.45rem;
            font-weight: 600;
            color: var(--color-midnight-blue);
          }
          .pl-name-badge::before {
            content: '';
            display: inline-block;
            width: 7px;
            height: 7px;
            border-radius: 50%;
            background: var(--color-orange);
            flex-shrink: 0;
          }
          .pl-slug {
            margin: 3px 0 0 1.15rem;
            font-size: 0.75rem;
            color: var(--color-gray);
            font-family: ui-monospace, monospace;
          }

          .pl-type-badge {
            display: inline-flex;
            align-items: center;
            padding: 0.2rem 0.6rem;
            border-radius: 999px;
            background: var(--color-linen, #f7f4e9);
            color: var(--color-dark-slate-gray);
            font-size: 0.75rem;
            font-weight: 600;
            text-transform: capitalize;
          }
          .pl-muted { color: var(--color-silver); }

          .pl-status-badge {
            display: inline-flex;
            align-items: center;
            gap: 0.35rem;
            padding: 0.2rem 0.65rem;
            border-radius: 999px;
            font-size: 0.75rem;
            font-weight: 700;
          }
          .pl-status-badge::before {
            content: '';
            width: 6px;
            height: 6px;
            border-radius: 50%;
          }
          .pl-status-badge--active {
            background: #f0fdf4;
            color: #15803d;
          }
          .pl-status-badge--active::before { background: #22c55e; }
          .pl-status-badge--inactive {
            background: #f4f4f5;
            color: #71717a;
          }
          .pl-status-badge--inactive::before { background: #a1a1aa; }

          .pl-actions {
            display: inline-flex;
            gap: 0.5rem;
          }

          .pl-action-btn {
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
          .pl-action-btn:hover {
            background: var(--color-linen);
            border-color: var(--color-orange);
            color: var(--color-midnight-blue);
          }
          .pl-action-btn--options {
            border-color: rgba(255,174,0,0.35);
            color: #b45309;
            background: rgba(255,174,0,0.06);
          }
          .pl-action-btn--options:hover {
            background: rgba(255,174,0,0.15);
            border-color: var(--color-orange);
            color: var(--color-midnight-blue);
          }
          .pl-action-btn--variants {
            border-color: rgba(16,185,129,0.35);
            color: #065f46;
            background: rgba(16,185,129,0.06);
          }
          .pl-action-btn--variants:hover {
            background: rgba(16,185,129,0.15);
            border-color: var(--color-orange);
            color: var(--color-midnight-blue);
          }
          .pl-action-btn--danger {
            border-color: #fecaca;
            color: #dc2626;
          }
          .pl-action-btn--danger:hover {
            background: #fef2f2;
            border-color: #dc2626;
            color: #dc2626;
          }
          .pl-action-btn:disabled {
            opacity: 0.55;
            cursor: not-allowed;
          }
        `}</style>
      </div>
    </DashboardLayout>
  );
};

export default ProductList;