'use client';

import React, { useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Image from 'next/image';

/* ─── Nav config ────────────────────────────────────────────── */
const NAV_SECTIONS = [
  {
    sectionLabel: 'Overview',
    items: [
      {
        id: 'dashboard',
        label: 'Dashboard',
        href: '/',
        icon: (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="3" width="7" height="9" rx="1" />
            <rect x="14" y="3" width="7" height="5" rx="1" />
            <rect x="14" y="12" width="7" height="9" rx="1" />
            <rect x="3" y="16" width="7" height="5" rx="1" />
          </svg>
        ),
      },
    ],
  },

  {
    sectionLabel: 'Configuration',
    items: [
      {
        id: 'masters',
        label: 'Masters',
        icon: (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <rect x="2" y="3" width="7" height="7" rx="1.5" />
            <rect x="15" y="3" width="7" height="7" rx="1.5" />
            <rect x="2" y="14" width="7" height="7" rx="1.5" />
            <rect x="15" y="14" width="7" height="7" rx="1.5" />
          </svg>
        ),
        children: [
          {
            id: 'users',
            label: 'Users List',
            href: '/masters/user-list',
            icon: (
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 00-3-3.87" />
                <path d="M16 3.13a4 4 0 010 7.75" />
              </svg>
            ),
          },
          {
            id: 'users-kyc',
            label: 'User Kyc Verification',
            href: '/masters/users',
            icon: (
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 00-3-3.87" />
                <path d="M16 3.13a4 4 0 010 7.75" />
              </svg>
            ),
          },
          {
            id: 'bank-details',
            label: 'Bank Details',
            href: '/masters/bank',
            icon: (
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                <path d="M4 10h16" />
                <path d="M4 16h16" />
              </svg>
            ),
          },
          {
            id: 'event-package',
            label: 'Event Package',
            href: '/masters/event-package',
            icon: (
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z" />
              </svg>
            ),
          },
          {
            id: 'master-event-category',
            label: 'Master Event Category',
            href: '/masters/event-category',
            icon: (
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 19a2 2 0 01-2 2H4a2 2 0 01-2-2V5a2 2 0 012-2h5l2 3h9a2 2 0 012 2z" />
              </svg>
            ),
          },
          {
            id: 'commission',
            label: 'Commission',
            href: '/masters/commission',
            icon: (
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="12" y1="1" x2="12" y2="23" />
                <path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
              </svg>
            ),
          },
          {
            id: 'photographer-commission',
            label: 'Photographer Commission',
            href: '/masters/photographer-commission',
            icon: (
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="12" y1="1" x2="12" y2="23" />
                <path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
              </svg>
            ),
          },
          {
            id: 'editing-package',
            label: 'Editing Package',
            href: '/masters/editing-package',
            icon: (
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="3" width="7" height="9" rx="1.5" />
                <path d="M22 19a2 2 0 01-2 2H4a2 2 0 01-2-2V5a2 2 0 012-2h5l2 3h9a2 2 0 012 2z" />
              </svg>

            ),
          },
          {
            id: 'product-category',
            label: 'Master Product Category',
            href: '/masters/product-category',
            icon: (
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M15 21l4-4-4-4" />
                <path d="M12 9l-4 4 4 4" />
              </svg>

            ),
          },
          {
            id: 'master-product',
            label: 'Master Product',
            href: '/masters/product',
            icon: (
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M15 21l4-4-4-4" />
                <path d="M12 9l-4 4 4 4" />
              </svg>

            ),
          },
          {
            id: 'orders',
            label: 'Orders',
            href: '/masters/orders',
            icon: (
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M15 21l4-4-4-4" />
                <path d="M12 9l-4 4 4 4" />
              </svg>

            ),
          },

        ],
      },

    ],
  },
];

/* ─── Sidebar ───────────────────────────────────────────────── */
const Sidebar = ({ collapsed, onToggle }) => {
  const pathname = usePathname();
  const router = useRouter();
  const [openGroups, setOpenGroups] = useState({ masters: true, photographers: false, bookings: false });

  const toggleGroup = (id) => {
    if (collapsed) return;
    setOpenGroups((p) => ({ ...p, [id]: !p[id] }));
  };

  const isChildActive = (item) =>
  item.children?.some(
    (c) =>
      pathname === c.href ||
      pathname.startsWith(`${c.href}/`)
  );
  return (
    <aside className={`sb${collapsed ? ' sb--collapsed' : ''}`}>

      {/* ── Logo bar ── */}
      <div className="sb-logo-bar">
        {/* <div className="sb-logo-mark">
          <Image src="/logo.png" alt="Logo" width={32} height={32} />
        </div> */}
        {!collapsed && (
          <div className="sb-logo-text">
            <span className="sb-logo-name">FilmFlare</span>
            <span className="sb-logo-sub">Admin Panel</span>
          </div>
        )}
      </div>

      {/* ── Nav ── */}
      <nav className="sb-nav">
        {NAV_SECTIONS.map((section, si) => (
          <div key={si} className="sb-section">
            {/* {!collapsed && (
              <p className="sb-section-label">{section.sectionLabel}</p>
            )} */}

            {section.items.map((item) => {
              const hasChildren = !!item.children;
              const open = openGroups[item.id];
             const active = hasChildren
  ? isChildActive(item)
  : (
      pathname === item.href ||
      pathname.startsWith(`${item.href}/`)
    );

              return (
                <div key={item.id} className="sb-group">
                  {/* Group trigger / Direct link */}
                  <button
                    className={`sb-trigger${active ? ' sb-trigger--active' : ''}`}
                    onClick={() => {
                      if (hasChildren) {
                        toggleGroup(item.id);
                      } else {
                        router.push(item.href);
                      }
                    }}
                    title={collapsed ? item.label : undefined}
                  >
                    {active && <span className="sb-trigger-bar" />}
                    <span className={`sb-trigger-icon${active ? ' sb-trigger-icon--active' : ''}`}>
                      {item.icon}
                    </span>
                    {!collapsed && (
                      <>
                        <span className="sb-trigger-label">{item.label}</span>
                        {hasChildren && (
                          <span className={`sb-trigger-chevron${open ? ' sb-trigger-chevron--open' : ''}`}>
                            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                              <polyline points="6 9 12 15 18 9" />
                            </svg>
                          </span>
                        )}
                      </>
                    )}
                  </button>

                  {/* Children */}
                  {!collapsed && open && hasChildren && (
                    <div className="sb-children">
                      {/* Vertical rail */}
                      <span className="sb-rail" />
                      <div className="sb-children-list">
                        {item.children.map((child) => {
                          const ca =
                            pathname === child.href ||
                            pathname.startsWith(`${child.href}/`);
                          return (
                            <button
                              key={child.id}
                              className={`sb-child${ca ? ' sb-child--active' : ''}`}
                              onClick={() => router.push(child.href)}
                            >
                              <span className="sb-child-dot">{ca && <span className="sb-child-dot-inner" />}</span>
                              <span className={`sb-child-icon${ca ? ' sb-child-icon--active' : ''}`}>
                                {child.icon}
                              </span>
                              <span className="sb-child-label">{child.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </nav>

      {/* ── User card + collapse ── */}
      <div className="sb-footer">
        {!collapsed ? (
          <div className="sb-user">
            {/* <div className="sb-user-avatar">SA</div> */}
            <div className="sb-user-info">
              <span className="sb-user-name">Super Admin</span>
              <span className="sb-user-role">Administrator</span>
            </div>
            <button className="sb-collapse-btn" onClick={onToggle} aria-label="Collapse sidebar">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </button>
          </div>
        ) : (
          <button className="sb-collapse-btn sb-collapse-btn--solo" onClick={onToggle} aria-label="Expand sidebar">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </button>
        )}
      </div>
    </aside>
  );
};

export default Sidebar;