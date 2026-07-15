"use client";

import React, { useState, useEffect } from "react";
import { getOrderDetails } from "@/api/order";
import DashboardLayout from "@/app/components/DashboardLayout";

const STATUS_STEPS = ["draft", "confirmed", "completed"];

const OrderDetails = ({ orderId, onBack }) => {
    const [order, setOrder] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        fetchOrder();
    }, [orderId]);

    const fetchOrder = async () => {
        try {
            setLoading(true);
            setError(null);
            const res = await getOrderDetails(orderId);
            const data = res.data?.data || res.data || null;
            setOrder(data);
        } catch (err) {
            setError("Failed to load order details. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    const formatDate = (dateStr, opts) => {
        if (!dateStr) return "—";
        try {
            const d = new Date(dateStr);
            return d.toLocaleDateString("en-US", {
                year: "numeric",
                month: "short",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit",
                ...opts,
            });
        } catch {
            return dateStr;
        }
    };

    const formatCurrency = (amount, currency) => {
        const num = Number(amount);
        if (Number.isNaN(num)) return "—";
        try {
            return new Intl.NumberFormat("en-IN", {
                style: "currency",
                currency: currency || "INR",
                maximumFractionDigits: 0,
            }).format(num);
        } catch {
            return `${currency || ""} ${num}`;
        }
    };

    const formatAddress = (addr) => {
        if (!addr) return null;
        const parts = [
            addr.address_line1,
            addr.address_line2,
            addr.address_line3,
            addr.city,
            addr.state,
            addr.postal_code,
            addr.country,
        ].filter(Boolean);
        return parts.join(", ");
    };

    const isCancelled = order?.status === "cancelled";
    const currentStepIndex = STATUS_STEPS.indexOf(order?.status);

    return (
        <DashboardLayout>
            <div className="odt-page">
                {/* Header */}
                <div className="odt-header">
                    <button className="odt-back-btn" onClick={onBack}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M19 12H5M12 19l-7-7 7-7" />
                        </svg>
                        Back to Orders
                    </button>
                </div>

                {loading ? (
                    <div className="odt-card">
                        <div className="odt-state">
                            <div className="odt-spinner" />
                            <span>Loading order…</span>
                        </div>
                    </div>
                ) : error ? (
                    <div className="odt-card">
                        <div className="odt-state odt-state--error">
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                                <circle cx="12" cy="12" r="10" />
                                <path d="M12 8v4M12 16h.01" strokeLinecap="round" />
                            </svg>
                            <span>{error}</span>
                            <button className="odt-retry-btn" onClick={fetchOrder}>Retry</button>
                        </div>
                    </div>
                ) : !order ? (
                    <div className="odt-card">
                        <div className="odt-state">
                            <span style={{ color: "var(--color-gray)" }}>Order not found.</span>
                        </div>
                    </div>
                ) : (
                    <>
                        {/* Title row */}
                        <div className="odt-title-card">
                            <div className="odt-title-row">
                                <div>
                                    <div className="odt-order-no">{order.order_number}</div>
                                    <div className="odt-subtitle">
                                        {order.category?.name || "—"} · Created {formatDate(order.created_at)}
                                    </div>
                                </div>
                                <div className="odt-badges">
                                    <span className={`odt-status odt-status--${order.status}`}>{order.status}</span>
                                    <span className={`odt-status odt-status--${order.payment?.status || "unpaid"}`}>
                                        {order.payment?.status || "unpaid"}
                                    </span>
                                </div>
                            </div>

                            {/* Status timeline */}
                            {!isCancelled ? (
                                <div className="odt-timeline">
                                    {STATUS_STEPS.map((step, i) => (
                                        <React.Fragment key={step}>
                                            <div className={`odt-tl-step${i <= currentStepIndex ? " odt-tl-step--done" : ""}`}>
                                                <div className="odt-tl-dot" />
                                                <div className="odt-tl-label">
                                                    <span>{step}</span>
                                                    <span className="odt-tl-date">
                                                        {step === "draft" && formatDate(order.created_at)}
                                                        {step === "confirmed" && formatDate(order.confirmed_at)}
                                                        {step === "completed" && formatDate(order.completed_at)}
                                                    </span>
                                                </div>
                                            </div>
                                            {i < STATUS_STEPS.length - 1 && (
                                                <div className={`odt-tl-line${i < currentStepIndex ? " odt-tl-line--done" : ""}`} />
                                            )}
                                        </React.Fragment>
                                    ))}
                                </div>
                            ) : (
                                <div className="odt-cancelled-banner">
                                    Order cancelled on {formatDate(order.cancelled_at)}
                                </div>
                            )}
                        </div>

                        <div className="odt-grid">
                            {/* Customer */}
                            <div className="odt-card">
                                <h3 className="odt-card-title">Customer</h3>
                                <div className="odt-row">
                                    <span className="odt-label">Name</span>
                                    <span className="odt-value">
                                        {order.customer?.first_name} {order.customer?.last_name}
                                    </span>
                                </div>
                                <div className="odt-row">
                                    <span className="odt-label">Email</span>
                                    <span className="odt-value">{order.customer?.email || "—"}</span>
                                </div>
                                <div className="odt-row">
                                    <span className="odt-label">Phone</span>
                                    <span className="odt-value">{order.customer?.phone_no || "—"}</span>
                                </div>
                            </div>

                            {/* Event */}
                            <div className="odt-card">
                                <h3 className="odt-card-title">Event</h3>
                                <div className="odt-row">
                                    <span className="odt-label">Category</span>
                                    <span className="odt-value">{order.category?.name || "—"}</span>
                                </div>
                                <div className="odt-row">
                                    <span className="odt-label">Package</span>
                                    <span className="odt-value">{order.snapshot_event_package_name || "—"}</span>
                                </div>
                                <div className="odt-row">
                                    <span className="odt-label">Date</span>
                                    <span className="odt-value">{formatDate(order.event_date, { hour: undefined, minute: undefined })}</span>
                                </div>
                                <div className="odt-row">
                                    <span className="odt-label">Starts</span>
                                    <span className="odt-value">{formatDate(order.event_start_at)}</span>
                                </div>
                                <div className="odt-row">
                                    <span className="odt-label">Ends</span>
                                    <span className="odt-value">{formatDate(order.event_end_at)}</span>
                                </div>
                                {order.notes && (
                                    <div className="odt-row odt-row--stack">
                                        <span className="odt-label">Notes</span>
                                        <span className="odt-value odt-value--left">{order.notes}</span>
                                    </div>
                                )}
                            </div>

                            {/* Location */}
                            <div className="odt-card">
                                <h3 className="odt-card-title">Location</h3>
                                <div className="odt-row odt-row--stack">
                                    <span className="odt-label">Address</span>
                                    <span className="odt-value odt-value--left">
                                        {formatAddress(order.event_address) || order.location_label || "—"}
                                    </span>
                                </div>
                                {order.event_address?.timezone && (
                                    <div className="odt-row">
                                        <span className="odt-label">Timezone</span>
                                        <span className="odt-value">{order.event_address.timezone}</span>
                                    </div>
                                )}
                                {(order.event_lat && order.event_lng) && (
                                    <div className="odt-row">
                                        <span className="odt-label">Coordinates</span>
                                        <span className="odt-value">
                                            {order.event_lat.toFixed(4)}, {order.event_lng.toFixed(4)}
                                        </span>
                                    </div>
                                )}
                            </div>

                            {/* Payment */}
                            <div className="odt-card">
                                <h3 className="odt-card-title">Payment</h3>
                                <div className="odt-row">
                                    <span className="odt-label">Subtotal</span>
                                    <span className="odt-value">{formatCurrency(order.subtotal, order.currency)}</span>
                                </div>
                                <div className="odt-row">
                                    <span className="odt-label">Discount</span>
                                    <span className="odt-value">
                                        {Number(order.discount_amount) > 0
                                            ? `-${formatCurrency(order.discount_amount, order.currency)}`
                                            : "—"}
                                    </span>
                                </div>
                                <div className="odt-row">
                                    <span className="odt-label">Tax</span>
                                    <span className="odt-value">{formatCurrency(order.tax_amount, order.currency)}</span>
                                </div>
                                <div className="odt-row odt-row--total">
                                    <span className="odt-label">Total</span>
                                    <span className="odt-value">{formatCurrency(order.total_amount, order.currency)}</span>
                                </div>
                                {order.payment && (
                                    <>
                                        <div className="odt-divider" />
                                        <div className="odt-row">
                                            <span className="odt-label">Gateway ID</span>
                                            <span className="odt-value odt-value--mono">{order.payment.gateway_payment_id || "—"}</span>
                                        </div>
                                        <div className="odt-row">
                                            <span className="odt-label">Amount paid</span>
                                            <span className="odt-value">{formatCurrency(order.payment.amount, order.payment.currency)}</span>
                                        </div>
                                    </>
                                )}
                            </div>
                        </div>

                        {/* Service providers */}
                        <div className="odt-card odt-card--wide">
                            <h3 className="odt-card-title">Service Providers</h3>
                            {order.service_provider_items?.length ? (
                                <div className="odt-provider-list">
                                    {order.service_provider_items.map((p) => (
                                        <div className="odt-provider-item" key={p.id}>
                                            <img
                                                src={p.profile_picture?.url || "/default-avatar.png"}
                                                alt={p.snapshot_photographer_name}
                                                className="odt-provider-avatar"
                                            />
                                            <div className="odt-provider-info">
                                                <div className="odt-provider-name-row">
                                                    <span className="odt-provider-name">{p.snapshot_photographer_name}</span>
                                                    {p.is_verified_user && <span className="odt-verified-badge">✓ Verified</span>}
                                                </div>
                                                <div className="odt-provider-meta">
                                                    Booking {p.booking_number || "—"} · {p.duration_type}
                                                    {p.avg_rating != null && <> · ★ {p.avg_rating} ({p.review_count})</>}
                                                    {p.events_completed != null && <> · {p.events_completed} events completed</>}
                                                </div>
                                                {p.tax_snapshot?.length > 0 && (
                                                    <div className="odt-provider-tax">
                                                        {p.tax_snapshot.map((t, i) => (
                                                            <span key={i} className="odt-tax-chip">
                                                                {t.name} {t.rate}% ({formatCurrency(t.amount, order.currency)})
                                                            </span>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                            <div className="odt-provider-amounts">
                                                <div className="odt-provider-price">{formatCurrency(p.price, order.currency)}</div>
                                                <div className="odt-provider-total">Total {formatCurrency(p.total_amount, order.currency)}</div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="odt-empty">No providers assigned.</div>
                            )}
                        </div>

                        {/* Editing items */}
                        {order.editing_items?.length > 0 && (
                            <div className="odt-card odt-card--wide">
                                <h3 className="odt-card-title">Editing Items</h3>
                                <div className="odt-provider-list">
                                    {order.editing_items.map((item, i) => (
                                        <div className="odt-row" key={i}>
                                            <span className="odt-label">{item.name || item.snapshot_name || `Item ${i + 1}`}</span>
                                            <span className="odt-value">{formatCurrency(item.total_amount || item.price, order.currency)}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Product items */}
                        {order.product_items?.length > 0 && (
                            <div className="odt-card odt-card--wide">
                                <h3 className="odt-card-title">Product Items</h3>
                                <div className="odt-provider-list">
                                    {order.product_items.map((item, i) => (
                                        <div className="odt-row" key={i}>
                                            <span className="odt-label">{item.name || item.snapshot_name || `Item ${i + 1}`}</span>
                                            <span className="odt-value">{formatCurrency(item.total_amount || item.price, order.currency)}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </>
                )}

                <style>{`
                    .odt-page { display: flex; flex-direction: column; gap: 1.25rem; }

                    .odt-header { display: flex; }
                    .odt-back-btn { display: inline-flex; align-items: center; gap: 6px; padding: 0.5rem 0.9rem; border: 1.5px solid rgba(17,18,18,0.1); border-radius: 8px; background: none; font-size: 0.8125rem; font-weight: 700; color: var(--color-dark-slate-gray); cursor: pointer; transition: background 0.15s, border-color 0.15s, color 0.15s; }
                    .odt-back-btn:hover { background: var(--color-linen); border-color: var(--color-orange); color: var(--color-midnight-blue); }

                    .odt-title-card { background: var(--color-white, #fffefa); border-radius: 14px; border: 1px solid rgba(17,18,18,0.07); box-shadow: 0 2px 12px rgba(0,0,0,0.05); padding: 1.25rem 1.5rem; display: flex; flex-direction: column; gap: 1.25rem; }
                    .odt-title-row { display: flex; align-items: flex-start; justify-content: space-between; flex-wrap: wrap; gap: 0.75rem; }
                    .odt-order-no { font-family: monospace; font-size: 1.15rem; font-weight: 800; color: var(--color-midnight-blue); }
                    .odt-subtitle { font-size: 0.8125rem; color: var(--color-gray); margin-top: 2px; }
                    .odt-badges { display: flex; gap: 0.5rem; }

                    .odt-status { display: inline-flex; align-items: center; padding: 4px 11px; border-radius: 999px; font-size: 0.75rem; font-weight: 700; text-transform: capitalize; height: fit-content; }
                    .odt-status--draft { background: rgba(17,18,18,0.05); color: var(--color-silver); }
                    .odt-status--confirmed { background: #dcfce7; color: #166534; }
                    .odt-status--paid { background: #dcfce7; color: #166534; }
                    .odt-status--completed { background: #dcfce7; color: #166534; }
                    .odt-status--pending { background: #fff7e6; color: #b45309; }
                    .odt-status--unpaid { background: #fff7e6; color: #b45309; }
                    .odt-status--cancelled { background: #fee2e2; color: #991b1b; }
                    .odt-status--failed { background: #fee2e2; color: #991b1b; }

                    /* Timeline */
                    .odt-timeline { display: flex; align-items: flex-start; }
                    .odt-tl-step { display: flex; flex-direction: column; align-items: center; gap: 6px; min-width: 90px; }
                    .odt-tl-dot { width: 14px; height: 14px; border-radius: 50%; background: #e5e7eb; border: 2px solid #e5e7eb; }
                    .odt-tl-step--done .odt-tl-dot { background: var(--color-orange); border-color: var(--color-orange); }
                    .odt-tl-label { display: flex; flex-direction: column; align-items: center; font-size: 0.75rem; font-weight: 700; text-transform: capitalize; color: var(--color-silver); }
                    .odt-tl-step--done .odt-tl-label { color: var(--color-midnight-blue); }
                    .odt-tl-date { font-size: 0.7rem; font-weight: 500; color: var(--color-gray); text-transform: none; margin-top: 1px; }
                    .odt-tl-line { flex: 1; height: 2px; background: #e5e7eb; margin-top: 6px; }
                    .odt-tl-line--done { background: var(--color-orange); }

                    .odt-cancelled-banner { padding: 0.6rem 0.9rem; border-radius: 8px; background: #fee2e2; color: #991b1b; font-size: 0.8125rem; font-weight: 700; }

                    .odt-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 1.25rem; }

                    .odt-card { background: var(--color-white, #fffefa); border-radius: 14px; border: 1px solid rgba(17,18,18,0.07); box-shadow: 0 2px 12px rgba(0,0,0,0.05); padding: 1.25rem; }
                    .odt-card--wide { margin-top: -0.25rem; }
                    .odt-card-title { font-size: 0.8rem; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; color: var(--color-gray); margin: 0 0 0.9rem 0; }

                    .odt-row { display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: 0.5rem 0; border-bottom: 1px solid rgba(17,18,18,0.05); }
                    .odt-row:last-child { border-bottom: none; }
                    .odt-row--stack { flex-direction: column; align-items: flex-start; gap: 4px; }
                    .odt-row--total .odt-label,
                    .odt-row--total .odt-value { font-weight: 800; color: var(--color-midnight-blue); }

                    .odt-label { font-size: 0.8125rem; color: var(--color-gray); text-transform: capitalize; }
                    .odt-value { font-size: 0.875rem; color: var(--color-dark-slate-gray); font-weight: 600; text-align: right; }
                    .odt-value--left { text-align: left; font-weight: 500; }
                    .odt-value--mono { font-family: monospace; font-size: 0.78rem; }

                    .odt-divider { height: 1px; background: rgba(17,18,18,0.07); margin: 0.5rem 0; }
                    .odt-empty { font-size: 0.8125rem; color: var(--color-silver); padding: 0.4rem 0; }

                    /* Providers */
                    .odt-provider-list { display: flex; flex-direction: column; gap: 0.9rem; }
                    .odt-provider-item { display: flex; align-items: flex-start; gap: 0.9rem; padding: 0.9rem; border: 1px solid rgba(17,18,18,0.06); border-radius: 10px; }
                    .odt-provider-avatar { width: 48px; height: 48px; border-radius: 50%; object-fit: cover; border: 1px solid #e5e7eb; flex-shrink: 0; }
                    .odt-provider-info { flex: 1; min-width: 0; }
                    .odt-provider-name-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
                    .odt-provider-name { font-weight: 700; color: var(--color-midnight-blue); font-size: 0.9rem; }
                    .odt-verified-badge { font-size: 0.68rem; font-weight: 700; color: #166534; background: #dcfce7; padding: 2px 7px; border-radius: 999px; }
                    .odt-provider-meta { font-size: 0.78rem; color: var(--color-gray); margin-top: 3px; text-transform: capitalize; }
                    .odt-provider-tax { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 6px; }
                    .odt-tax-chip { font-size: 0.7rem; font-weight: 600; color: var(--color-dark-slate-gray); background: var(--color-linen); padding: 2px 8px; border-radius: 6px; }
                    .odt-provider-amounts { text-align: right; flex-shrink: 0; }
                    .odt-provider-price { font-weight: 700; color: var(--color-midnight-blue); font-size: 0.9rem; }
                    .odt-provider-total { font-size: 0.72rem; color: var(--color-gray); margin-top: 2px; }

                    .odt-state { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 0.75rem; padding: 4.5rem 1rem; color: var(--color-gray); font-size: 0.875rem; }
                    .odt-state--error { color: #dc2626; }
                    .odt-spinner { width: 28px; height: 28px; border: 3px solid rgba(255,174,0,0.2); border-top-color: var(--color-orange); border-radius: 50%; animation: odt-spin 0.7s linear infinite; }
                    @keyframes odt-spin { to { transform: rotate(360deg); } }

                    .odt-retry-btn { padding: 0.4rem 1rem; border: 1.5px solid #dc2626; border-radius: 8px; background: none; color: #dc2626; font-size: 0.8125rem; font-weight: 600; cursor: pointer; }
                    .odt-retry-btn:hover { background: #fef2f2; }
                `}</style>
            </div>
        </DashboardLayout>
    );
};

export default OrderDetails;