"use client";

import React, { useState, useEffect } from "react";
import { getOrders } from "@/api/order";
import DashboardLayout from "@/app/components/DashboardLayout";
import OrderDetails from "./orderDetails/page";

const PAGE_SIZE = 10;

const OrdersList = () => {
    const [records, setRecords] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [search, setSearch] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [selectedOrderId, setSelectedOrderId] = useState(null);

    useEffect(() => {
        fetchOrders();
    }, []);

    // Reset to page 1 on search change
    useEffect(() => {
        setCurrentPage(1);
    }, [search]);

    const fetchOrders = async () => {
        try {
            setLoading(true);
            setError(null);
            const res = await getOrders();
            const list = res.data?.data?.records || res.data?.records || res.data?.data || res.data || [];
            setRecords(Array.isArray(list) ? list : []);
        } catch (err) {
            setError("Failed to load orders. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    const formatDate = (dateStr) => {
        if (!dateStr) return "N/A";
        try {
            const d = new Date(dateStr);
            return d.toLocaleDateString("en-US", {
                year: "numeric",
                month: "short",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit",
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

    const filteredRecords = records.filter((order) => {
        const orderNo = (order.order_number || "").toLowerCase();
        const customerName = `${order.customer?.first_name || ""} ${order.customer?.last_name || ""}`.toLowerCase();
        const email = (order.customer?.email || "").toLowerCase();
        const phone = (order.customer?.phone_no || "").toLowerCase();
        const location = (order.location_label || "").toLowerCase();
        const q = search.toLowerCase();
        return (
            orderNo.includes(q) ||
            customerName.includes(q) ||
            email.includes(q) ||
            phone.includes(q) ||
            location.includes(q)
        );
    });

    const totalPages = Math.ceil(filteredRecords.length / PAGE_SIZE);
    const paginatedRecords = filteredRecords.slice(
        (currentPage - 1) * PAGE_SIZE,
        currentPage * PAGE_SIZE
    );

    const goToPage = (page) => {
        if (page < 1 || page > totalPages) return;
        setCurrentPage(page);
    };

    // Page range for pagination buttons (show up to 5 page numbers)
    const getPageNumbers = () => {
        const delta = 2;
        const range = [];
        const left = Math.max(2, currentPage - delta);
        const right = Math.min(totalPages - 1, currentPage + delta);

        range.push(1);
        if (left > 2) range.push("...");
        for (let i = left; i <= right; i++) range.push(i);
        if (right < totalPages - 1) range.push("...");
        if (totalPages > 1) range.push(totalPages);
        return range;
    };

    if (selectedOrderId !== null) {
        return <OrderDetails orderId={selectedOrderId} onBack={() => setSelectedOrderId(null)} />;
    }

    return (
        <DashboardLayout>
            <div className="ord-page">
                {/* Header */}
                <div className="ord-header">
                    <div className="ord-header-left">
                        <h1 className="ord-title">Orders</h1>
                        <p className="ord-subtitle">View and track all customer bookings</p>
                    </div>
                </div>

                {/* Controls */}
                <div className="ord-controls">
                    <div className="ord-search-wrap">
                        <svg className="ord-search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <circle cx="11" cy="11" r="8"></circle>
                            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                        </svg>
                        <input
                            type="text"
                            placeholder="Search order #, customer, location…"
                            className="ord-search-input"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>
                    {!loading && !error && (
                        <span className="ord-count-label">
                            {filteredRecords.length} order{filteredRecords.length !== 1 ? "s" : ""}
                        </span>
                    )}
                </div>

                {/* Table Card */}
                <div className="ord-card">
                    {loading ? (
                        <div className="ord-state">
                            <div className="ord-spinner" />
                            <span>Loading orders…</span>
                        </div>
                    ) : error ? (
                        <div className="ord-state ord-state--error">
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                                <circle cx="12" cy="12" r="10" />
                                <path d="M12 8v4M12 16h.01" strokeLinecap="round" />
                            </svg>
                            <span>{error}</span>
                            <button className="ord-retry-btn" onClick={fetchOrders}>Retry</button>
                        </div>
                    ) : paginatedRecords.length === 0 ? (
                        <div className="ord-state">
                            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: "var(--color-silver)" }}>
                                <path d="M3 3h18v4H3zM3 9h18v12H3zM8 13h8" />
                            </svg>
                            <span style={{ color: "var(--color-gray)" }}>No orders found.</span>
                        </div>
                    ) : (
                        <>
                            <div className="ord-table-wrap">
                                <table className="ord-table">
                                    <thead>
                                        <tr>
                                            <th className="ord-th">Action</th>
                                            <th className="ord-th">#</th>
                                            <th className="ord-th">Order Number</th>
                                            <th className="ord-th">Customer</th>
                                            <th className="ord-th">Event</th>
                                            <th className="ord-th">Location</th>
                                            <th className="ord-th">Providers</th>
                                            <th className="ord-th">Duration</th>
                                            <th className="ord-th">Amount</th>
                                            <th className="ord-th">Status</th>
                                            <th className="ord-th">Payment</th>
                                            <th className="ord-th">Created</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {paginatedRecords.map((order, idx) => (
                                            <tr key={order.id} className="ord-tr">
                                                <td className="ord-td">
                                                    <button
                                                        className="ord-view-btn"
                                                        onClick={() => setSelectedOrderId(order.id)}
                                                    >
                                                        View
                                                    </button>
                                                </td>
                                                <td className="ord-td ord-td--num">
                                                    {(currentPage - 1) * PAGE_SIZE + idx + 1}
                                                </td>
                                                <td className="ord-td">
                                                    <div className="ord-order-no">{order.order_number}</div>
                                                </td>
                                                <td className="ord-td">
                                                    <div className="ord-name">
                                                        {order.customer?.first_name} {order.customer?.last_name}
                                                    </div>
                                                    <div className="ord-subtext">{order.customer?.email}</div>
                                                </td>
                                                <td className="ord-td">
                                                    <div className="ord-name">{order.event_name || order.category_name}</div>
                                                    <div className="ord-subtext">{formatDate(order.event_date)}</div>
                                                </td>
                                                <td className="ord-td ord-td--wrap">{order.location_label || "—"}</td>
                                                <td className="ord-td ord-td--wrap">
                                                    {order.providers?.length
                                                        ? order.providers.map((p, i) => (
                                                            <div key={i} className="ord-provider">
                                                                {p.snapshot_photographer_name}
                                                                <span className="ord-provider-skill"> · {p.skill}</span>
                                                            </div>
                                                        ))
                                                        : "—"}
                                                </td>
                                                <td className="ord-td">
                                                    {order.duration_value} {order.duration_type}
                                                </td>
                                                <td className="ord-td">
                                                    <div className="ord-amount">{formatCurrency(order.total_amount, order.currency)}</div>
                                                    {Number(order.discount_amount) > 0 && (
                                                        <div className="ord-subtext">
                                                            -{formatCurrency(order.discount_amount, order.currency)} off
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="ord-td">
                                                    <span className={`ord-status ord-status--${order.status}`}>
                                                        {order.status}
                                                    </span>
                                                </td>
                                                <td className="ord-td">
                                                    <span className={`ord-status ord-status--${order.payment?.status || "unpaid"}`}>
                                                        {order.payment?.status || "unpaid"}
                                                    </span>
                                                </td>
                                                <td className="ord-td">{formatDate(order.created_at)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            {/* Pagination */}
                            {totalPages > 1 && (
                                <div className="ord-pagination">
                                    <span className="ord-page-info">
                                        Page {currentPage} of {totalPages}
                                    </span>
                                    <div className="ord-page-btns">
                                        <button
                                            className="ord-page-btn ord-page-btn--nav"
                                            onClick={() => goToPage(currentPage - 1)}
                                            disabled={currentPage === 1}
                                            aria-label="Previous page"
                                        >
                                            ‹
                                        </button>
                                        {getPageNumbers().map((p, i) =>
                                            p === "..." ? (
                                                <span key={`ellipsis-${i}`} className="ord-page-ellipsis">…</span>
                                            ) : (
                                                <button
                                                    key={p}
                                                    className={`ord-page-btn${currentPage === p ? " ord-page-btn--active" : ""}`}
                                                    onClick={() => goToPage(p)}
                                                >
                                                    {p}
                                                </button>
                                            )
                                        )}
                                        <button
                                            className="ord-page-btn ord-page-btn--nav"
                                            onClick={() => goToPage(currentPage + 1)}
                                            disabled={currentPage === totalPages}
                                            aria-label="Next page"
                                        >
                                            ›
                                        </button>
                                    </div>
                                </div>
                            )}
                        </>
                    )}
                </div>

                <style>{`
                    .ord-page { display: flex; flex-direction: column; gap: 1.5rem; }
                    .ord-view-btn { padding: 0.3rem 0.85rem; border: 1.5px solid rgba(17,18,18,0.1); border-radius: 8px; background: none; font-size: 0.8125rem; font-weight: 700; color: var(--color-dark-slate-gray); cursor: pointer; transition: background 0.15s, border-color 0.15s, color 0.15s; }
.ord-view-btn:hover { background: var(--color-linen); border-color: var(--color-orange); color: var(--color-midnight-blue); }

                    .ord-header { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 1rem; }
                    .ord-header-left { display: flex; flex-direction: column; gap: 2px; }
                    .ord-title { font-size: 1.4rem; font-weight: 800; color: var(--color-midnight-blue); margin: 0; letter-spacing: -0.01em; }
                    .ord-subtitle { font-size: 0.8125rem; color: var(--color-gray); margin: 0; }

                    .ord-controls { display: flex; justify-content: space-between; align-items: center; gap: 1rem; flex-wrap: wrap; }
                    .ord-count-label { font-size: 0.8125rem; font-weight: 600; color: var(--color-gray); white-space: nowrap; }

                    .ord-search-wrap { position: relative; flex: 1; max-width: 360px; min-width: 240px; }
                    .ord-search-input { width: 100%; height: 42px; padding: 0 1rem 0 2.5rem; border: 1.5px solid #e5e7eb; border-radius: 10px; font-size: 0.875rem; color: var(--color-midnight-blue); background: var(--color-ivory, #fffef5); outline: none; transition: border-color 0.18s, box-shadow 0.18s; box-sizing: border-box; }
                    .ord-search-input:focus { border-color: var(--color-orange); box-shadow: 0 0 0 3px rgba(255,174,0,0.15); background: #ffffff; }
                    .ord-search-icon { position: absolute; left: 0.9rem; top: 50%; transform: translateY(-50%); color: var(--color-silver); pointer-events: none; }

                    .ord-card { background: var(--color-white, #fffefa); border-radius: 14px; border: 1px solid rgba(17,18,18,0.07); overflow: hidden; box-shadow: 0 2px 12px rgba(0,0,0,0.05); }

                    .ord-table-wrap { overflow-x: auto; }

                    .ord-state { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 0.75rem; padding: 4.5rem 1rem; color: var(--color-gray); font-size: 0.875rem; }
                    .ord-state--error { color: #dc2626; }
                    .ord-spinner { width: 28px; height: 28px; border: 3px solid rgba(255,174,0,0.2); border-top-color: var(--color-orange); border-radius: 50%; animation: ord-spin 0.7s linear infinite; }
                    @keyframes ord-spin { to { transform: rotate(360deg); } }

                    .ord-retry-btn { padding: 0.4rem 1rem; border: 1.5px solid #dc2626; border-radius: 8px; background: none; color: #dc2626; font-size: 0.8125rem; font-weight: 600; cursor: pointer; }
                    .ord-retry-btn:hover { background: #fef2f2; }

                    .ord-table { width: 100%; border-collapse: collapse; }
                    .ord-th { padding: 0.85rem 1.1rem; text-align: left; font-size: 0.72rem; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: var(--color-gray); background: var(--color-linen, #f7f4e9); border-bottom: 1px solid rgba(17,18,18,0.07); white-space: nowrap; }

                    .ord-tr { border-bottom: 1px solid rgba(17,18,18,0.05); transition: background 0.12s; }
                    .ord-tr:last-child { border-bottom: none; }
                    .ord-tr:hover { background: rgba(255,174,0,0.04); }

                    .ord-td { padding: 0.85rem 1.1rem; font-size: 0.875rem; color: var(--color-dark-slate-gray); vertical-align: middle; white-space: nowrap; }
                    .ord-td--wrap { white-space: normal; min-width: 160px; }
                    .ord-td--num { color: var(--color-silver); font-size: 0.8rem; font-weight: 600; }

                    .ord-order-no { font-family: monospace; font-size: 0.8125rem; font-weight: 700; color: var(--color-midnight-blue); }
                    .ord-name { font-weight: 700; color: var(--color-midnight-blue); }
                    .ord-subtext { font-size: 0.75rem; color: var(--color-gray); margin-top: 2px; }
                    .ord-amount { font-weight: 700; color: var(--color-midnight-blue); }

                    .ord-provider { font-size: 0.8125rem; }
                    .ord-provider-skill { color: var(--color-gray); text-transform: capitalize; }

                    .ord-status { display: inline-flex; align-items: center; padding: 3px 9px; border-radius: 999px; font-size: 0.72rem; font-weight: 700; text-transform: capitalize; }
                    .ord-status--draft { background: rgba(17,18,18,0.05); color: var(--color-silver); }
                    .ord-status--confirmed { background: #dcfce7; color: #166534; }
                    .ord-status--paid { background: #dcfce7; color: #166534; }
                    .ord-status--completed { background: #dcfce7; color: #166534; }
                    .ord-status--pending { background: #fff7e6; color: #b45309; }
                    .ord-status--unpaid { background: #fff7e6; color: #b45309; }
                    .ord-status--cancelled { background: #fee2e2; color: #991b1b; }
                    .ord-status--failed { background: #fee2e2; color: #991b1b; }

                    /* Pagination */
                    .ord-pagination { display: flex; align-items: center; justify-content: space-between; padding: 1rem 1.25rem; border-top: 1px solid rgba(17,18,18,0.06); flex-wrap: wrap; gap: 0.75rem; }
                    .ord-page-info { font-size: 0.8125rem; color: var(--color-gray); font-weight: 500; }
                    .ord-page-btns { display: flex; align-items: center; gap: 0.3rem; }
                    .ord-page-btn { min-width: 34px; height: 34px; padding: 0 0.5rem; border: 1.5px solid #e5e7eb; border-radius: 8px; background: #fff; font-size: 0.8125rem; font-weight: 600; color: var(--color-dark-slate-gray); cursor: pointer; transition: background 0.15s, border-color 0.15s, color 0.15s; display: inline-flex; align-items: center; justify-content: center; }
                    .ord-page-btn:hover:not(:disabled) { background: var(--color-linen); border-color: var(--color-orange); color: var(--color-midnight-blue); }
                    .ord-page-btn:disabled { opacity: 0.4; cursor: not-allowed; }
                    .ord-page-btn--active { background: var(--color-orange); border-color: var(--color-orange); color: var(--color-midnight-blue); }
                    .ord-page-btn--nav { font-size: 1.1rem; }
                    .ord-page-ellipsis { padding: 0 0.25rem; color: var(--color-silver); font-size: 0.875rem; }
                `}</style>
            </div>
        </DashboardLayout>
    );
};

export default OrdersList;