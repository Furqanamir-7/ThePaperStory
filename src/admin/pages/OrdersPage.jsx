import React, { useState, useMemo, useEffect } from 'react';
import { useAdminData } from '../AdminDataContext';
import { useAdminToast } from '../AdminLayout';
import InvoiceModal from '../../components/InvoiceModal';

export default function OrdersPage() {
  const {
    orders,
    inquiries = [],
    ordersLoading,
    ordersError,
    refreshOrders,
    updateOrderStatus,
    addOrder,
    deleteOrder,
    updateInquiryStatus,
    deleteInquiry,
  } = useAdminData();
  const showToast = useAdminToast();

  const [activeTab, setActiveTab] = useState('orders');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [isInvoiceOpen, setIsInvoiceOpen] = useState(false);
  const [isSavingOrder, setIsSavingOrder] = useState(false);

  useEffect(() => {
    refreshOrders?.();
  }, [refreshOrders]);

  // Manual Order Creation Modal State
  const [isAddOrderOpen, setIsAddOrderOpen] = useState(false);
  const generateOrderNumber = () => {
    const d = new Date();
    const yy = String(d.getFullYear()).slice(-2);
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const rnd = Math.floor(1000 + Math.random() * 9000);
    return `TPS-${yy}${mm}-${rnd}`;
  };

  const initialNewOrderState = () => ({
    number: generateOrderNumber(),
    customerName: '',
    email: '',
    phone: '',
    shippingAddress: '',
    items: [{ productName: '', quantity: 1, unitPrice: '', lineTotal: '' }],
    subtotal: '',
    discount: '',
    deliveryCharges: '',
    total: '',
    paymentMethod: 'Bank Transfer',
    paymentStatus: 'Paid',
    status: 'Confirmed',
    courier: 'TCS Express',
    trackingNumber: '',
    notes: '',
  });

  const [newOrder, setNewOrder] = useState(initialNewOrderState);

  // Edit details inside order modal
  const [statusInput, setStatusInput] = useState('');
  const [courierInput, setCourierInput] = useState('');
  const [trackingInput, setTrackingInput] = useState('');

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const matchSearch =
        o.number.toLowerCase().includes(search.toLowerCase()) ||
        o.customerName.toLowerCase().includes(search.toLowerCase()) ||
        o.email.toLowerCase().includes(search.toLowerCase()) ||
        (o.phone && o.phone.includes(search));
      const matchStatus = statusFilter === 'all' || o.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [orders, search, statusFilter]);

  const openOrderDetail = (o) => {
    setSelectedOrder(o);
    setStatusInput(o.status || 'Pending');
    setCourierInput(o.courier || '');
    setTrackingInput(o.trackingNumber || '');
  };

  const handleStatusUpdate = async () => {
    if (!selectedOrder) return;
    setIsSavingOrder(true);
    const res = await updateOrderStatus(selectedOrder.id, statusInput, {
      courier: courierInput,
      trackingNumber: trackingInput,
    });
    setIsSavingOrder(false);
    if (res?.success && res.order) {
      setSelectedOrder(res.order);
      showToast(`Order status updated to ${statusInput}`);
    } else {
      showToast(res?.error || 'Could not update order in Supabase', 'error');
    }
  };

  const handleDelete = async (id, number) => {
    if (window.confirm(`Delete order ${number}?`)) {
      const res = await deleteOrder(id);
      if (res?.success) {
        setSelectedOrder(null);
        showToast('Order removed');
      } else {
        showToast(res?.error || 'Could not delete order', 'error');
      }
    }
  };

  // Add Item in New Order form
  const handleAddItem = () => {
    setNewOrder((prev) => ({
      ...prev,
      items: [...prev.items, { productName: '', quantity: 1, unitPrice: '', lineTotal: '' }],
    }));
  };

  const handleRemoveItem = (index) => {
    setNewOrder((prev) => {
      const updated = prev.items.filter((_, i) => i !== index);
      let sum = 0;
      let hasValidPrice = false;
      for (const item of updated) {
        const itemP = parseFloat(String(item.unitPrice).replace(/[^0-9.]/g, ''));
        const itemQ = parseInt(item.quantity, 10) || 1;
        if (!isNaN(itemP) && itemP > 0) {
          sum += itemP * itemQ;
          hasValidPrice = true;
        }
      }
      const discNum = parseFloat(String(prev.discount).replace(/[^0-9.]/g, '')) || 0;
      const deliveryNum = parseFloat(String(prev.deliveryCharges).replace(/[^0-9.]/g, '')) || 0;
      const finalTotalNum = hasValidPrice ? Math.max(0, sum - discNum + deliveryNum) : '';

      return {
        ...prev,
        items: updated,
        subtotal: hasValidPrice ? `PKR ${sum.toLocaleString()}` : '',
        total: hasValidPrice ? `PKR ${finalTotalNum.toLocaleString()}` : prev.total,
      };
    });
  };

  const handleItemChange = (index, field, value) => {
    setNewOrder((prev) => {
      const updated = [...prev.items];
      updated[index] = { ...updated[index], [field]: value };

      // Auto-compute lineTotal if numeric price and qty
      const qty = parseInt(updated[index].quantity, 10) || 1;
      const rawPrice = String(updated[index].unitPrice).replace(/[^0-9.]/g, '');
      const priceNum = parseFloat(rawPrice);
      if (!isNaN(priceNum) && priceNum > 0) {
        updated[index].lineTotal = `PKR ${(priceNum * qty).toLocaleString()}`;
      }

      // Auto-compute overall subtotal & total
      let sum = 0;
      let hasValidPrice = false;
      for (const item of updated) {
        const itemP = parseFloat(String(item.unitPrice).replace(/[^0-9.]/g, ''));
        const itemQ = parseInt(item.quantity, 10) || 1;
        if (!isNaN(itemP) && itemP > 0) {
          sum += itemP * itemQ;
          hasValidPrice = true;
        }
      }

      const discNum = parseFloat(String(prev.discount).replace(/[^0-9.]/g, '')) || 0;
      const deliveryNum = parseFloat(String(prev.deliveryCharges).replace(/[^0-9.]/g, '')) || 0;
      const finalTotalNum = hasValidPrice ? Math.max(0, sum - discNum + deliveryNum) : '';

      return {
        ...prev,
        items: updated,
        subtotal: hasValidPrice ? `PKR ${sum.toLocaleString()}` : prev.subtotal,
        total: hasValidPrice ? `PKR ${finalTotalNum.toLocaleString()}` : prev.total,
      };
    });
  };

  const handleDiscountChange = (val) => {
    setNewOrder((prev) => {
      let sum = 0;
      let hasValidPrice = false;
      for (const item of prev.items) {
        const itemP = parseFloat(String(item.unitPrice).replace(/[^0-9.]/g, ''));
        const itemQ = parseInt(item.quantity, 10) || 1;
        if (!isNaN(itemP) && itemP > 0) {
          sum += itemP * itemQ;
          hasValidPrice = true;
        }
      }

      if (!hasValidPrice && prev.subtotal) {
        const subP = parseFloat(String(prev.subtotal).replace(/[^0-9.]/g, ''));
        if (!isNaN(subP) && subP > 0) {
          sum = subP;
          hasValidPrice = true;
        }
      }

      const discNum = parseFloat(String(val).replace(/[^0-9.]/g, '')) || 0;
      const deliveryNum = parseFloat(String(prev.deliveryCharges).replace(/[^0-9.]/g, '')) || 0;
      const finalTotalNum = hasValidPrice ? Math.max(0, sum - discNum + deliveryNum) : '';

      return {
        ...prev,
        discount: val,
        total: hasValidPrice ? `PKR ${finalTotalNum.toLocaleString()}` : prev.total,
      };
    });
  };

  const handleDeliveryChange = (val) => {
    setNewOrder((prev) => {
      let sum = 0;
      let hasValidPrice = false;
      for (const item of prev.items) {
        const itemP = parseFloat(String(item.unitPrice).replace(/[^0-9.]/g, ''));
        const itemQ = parseInt(item.quantity, 10) || 1;
        if (!isNaN(itemP) && itemP > 0) {
          sum += itemP * itemQ;
          hasValidPrice = true;
        }
      }

      if (!hasValidPrice && prev.subtotal) {
        const subP = parseFloat(String(prev.subtotal).replace(/[^0-9.]/g, ''));
        if (!isNaN(subP) && subP > 0) {
          sum = subP;
          hasValidPrice = true;
        }
      }

      const discNum = parseFloat(String(prev.discount).replace(/[^0-9.]/g, '')) || 0;
      const deliveryNum = parseFloat(String(val).replace(/[^0-9.]/g, '')) || 0;
      const finalTotalNum = hasValidPrice ? Math.max(0, sum - discNum + deliveryNum) : '';

      return {
        ...prev,
        deliveryCharges: val,
        total: hasValidPrice ? `PKR ${finalTotalNum.toLocaleString()}` : prev.total,
      };
    });
  };

  const handleCreateOrderSubmit = async (e) => {
    e.preventDefault();
    if (!newOrder.customerName.trim()) {
      alert('Please enter a customer name.');
      return;
    }
    if (newOrder.phone.trim().length < 5) {
      alert('Please enter a valid customer phone or WhatsApp number (at least 5 characters).');
      return;
    }

    const cleanedItems = newOrder.items
      .filter((it) => it.productName.trim())
      .map((it) => ({
        productName: it.productName.trim(),
        quantity: parseInt(it.quantity, 10) || 1,
        unitPrice: it.unitPrice || 'Custom',
        lineTotal: it.lineTotal || (it.unitPrice ? `${it.unitPrice}` : 'Custom'),
      }));

    const finalOrder = {
      ...newOrder,
      items: cleanedItems.length ? cleanedItems : [{ productName: 'Custom Bespoke Stationery Order', quantity: 1, unitPrice: newOrder.total || 'Custom', lineTotal: newOrder.total || 'Custom' }],
      subtotal: newOrder.subtotal || newOrder.total,
      discount: newOrder.discount || '',
      deliveryCharges: newOrder.deliveryCharges || '',
      delivery: newOrder.deliveryCharges || '',
      total: newOrder.total.trim() ? (newOrder.total.startsWith('PKR') ? newOrder.total : `PKR ${newOrder.total}`) : 'PKR 0',
      createdAt: new Date().toISOString(),
    };

    setIsSavingOrder(true);
    const res = await addOrder(finalOrder);
    setIsSavingOrder(false);
    if (!res?.success || !res.order) {
      alert(res?.error || 'Could not save order to Supabase. Please check your connection and inputs.');
      return;
    }
    setIsAddOrderOpen(false);
    setNewOrder(initialNewOrderState());
    showToast(`Order ${res.order.number} saved to Supabase!`);
    setSelectedOrder(res.order);
    setIsInvoiceOpen(true);
  };

  const handleExportCSV = () => {
    const headers = ['Order Number', 'Date', 'Customer Name', 'Email', 'Phone', 'Total', 'Payment Method', 'Status'];
    const rows = filteredOrders.map((o) => [
      o.number,
      new Date(o.createdAt).toLocaleDateString(),
      `"${o.customerName}"`,
      o.email,
      `"${o.phone}"`,
      `"${o.total}"`,
      o.paymentMethod,
      o.status,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `thepaperstory-orders-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Orders exported to CSV');
  };

  const printInvoice = () => {
    window.print();
  };

  return (
    <div>
      {/* Top Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '24px', fontWeight: '700', color: 'var(--admin-ink)', fontFamily: 'serif' }}>
            Orders ({filteredOrders.length})
          </h1>
          <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--admin-muted)' }}>
            Track client purchases, record manual WhatsApp orders, manage courier dispatches and print packaging invoices.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => refreshOrders?.()}
            disabled={ordersLoading}
            className="admin-btn admin-btn-secondary"
          >
            {ordersLoading ? 'Refreshing...' : '↻ Refresh'}
          </button>
          <button
            onClick={() => {
              setNewOrder(initialNewOrderState());
              setIsAddOrderOpen(true);
            }}
            className="admin-btn admin-btn-primary"
            style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <span>➕</span> Add Manual Order
          </button>
          <button onClick={handleExportCSV} className="admin-btn admin-btn-secondary">
            📥 Export CSV
          </button>
        </div>
      </div>

      {ordersError && (
        <div role="alert" style={{ padding: '12px 16px', marginBottom: '16px', borderRadius: '10px', backgroundColor: '#FFEBEE', border: '1px solid #FFCDD2', color: '#B3261E', fontSize: '13px' }}>
          ⚠️ {ordersError}
        </div>
      )}

      {/* Orders vs Inquiries Tab Toggle */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
        <button
          type="button"
          onClick={() => setActiveTab('orders')}
          className={`admin-btn ${activeTab === 'orders' ? 'admin-btn-primary' : 'admin-btn-secondary'}`}
          style={{ padding: '7px 14px', fontSize: '13px' }}
        >
          📦 Orders ({orders.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('inquiries')}
          className={`admin-btn ${activeTab === 'inquiries' ? 'admin-btn-primary' : 'admin-btn-secondary'}`}
          style={{ padding: '7px 14px', fontSize: '13px' }}
        >
          💬 Inquiries ({inquiries.length})
        </button>
      </div>

      {activeTab === 'inquiries' ? (
        <div className="admin-card" style={{ padding: 0, overflow: 'hidden', marginBottom: '20px' }}>
          <div className="admin-table-container">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Inquiry #</th>
                  <th>Date</th>
                  <th>Customer</th>
                  <th>Product / Details</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {inquiries.length === 0 ? (
                  <tr>
                    <td colSpan="6" style={{ textAlign: 'center', padding: '32px', color: 'var(--admin-muted)' }}>
                      No customer inquiries recorded in Supabase yet.
                    </td>
                  </tr>
                ) : (
                  inquiries.map((inq) => (
                    <tr key={inq.id}>
                      <td style={{ fontWeight: '700', color: 'var(--admin-brand)' }}>{inq.inquiry_number}</td>
                      <td style={{ fontSize: '12px', color: 'var(--admin-muted)' }}>
                        {inq.created_at ? new Date(inq.created_at).toLocaleDateString() : '-'}
                      </td>
                      <td>
                        <div style={{ fontWeight: '600' }}>{inq.customer_name}</div>
                        <div style={{ fontSize: '12px', color: 'var(--admin-muted)' }}>{inq.customer_phone}</div>
                        {inq.customer_email && <div style={{ fontSize: '11px', color: 'var(--admin-muted)' }}>{inq.customer_email}</div>}
                      </td>
                      <td style={{ maxWidth: '300px' }}>
                        <div style={{ fontWeight: '600', fontSize: '13px' }}>{inq.product_name || inq.product_category || 'General Inquiry'}</div>
                        <div style={{ fontSize: '12px', color: 'var(--admin-muted)', whiteSpace: 'pre-wrap' }}>{inq.details || '-'}</div>
                      </td>
                      <td>
                        <select
                          className="admin-select"
                          style={{ padding: '4px 8px', fontSize: '12px' }}
                          value={inq.inquiry_status || 'new'}
                          onChange={async (e) => {
                            const res = await updateInquiryStatus?.(inq.id, e.target.value);
                            if (res?.success) showToast('Inquiry status updated');
                          }}
                        >
                          <option value="new">New</option>
                          <option value="contacted">Contacted</option>
                          <option value="quoted">Quoted</option>
                          <option value="closed">Closed</option>
                        </select>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          type="button"
                          onClick={async () => {
                            if (window.confirm(`Delete inquiry ${inq.inquiry_number}?`)) {
                              const res = await deleteInquiry?.(inq.id);
                              if (res?.success) showToast('Inquiry removed');
                            }
                          }}
                          className="admin-btn admin-btn-danger"
                          style={{ padding: '5px 10px', fontSize: '12px' }}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <>

          {/* Filter / Search Bar */}
          <div className="admin-card" style={{ padding: '16px 20px', marginBottom: '20px' }}>
            <div className="admin-filter-inputs" style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center' }}>
              <input
                type="text"
                placeholder="Search by order #, customer name, email, phone..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="admin-input"
                style={{ flex: '1 1 220px' }}
              />

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="admin-select"
                style={{ flex: '0 1 180px' }}
              >
                <option value="all">All Statuses</option>
                <option value="Pending">Pending</option>
                <option value="Confirmed">Confirmed</option>
                <option value="Processing">Processing</option>
                <option value="Shipped">Shipped</option>
                <option value="Delivered">Delivered</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>
          </div>

          {/* Mobile Orders Cards List (Mobile Only) */}
          <div className="admin-show-mobile" style={{ display: 'none' }}>
            {filteredOrders.length === 0 ? (
              <div className="admin-card" style={{ textAlign: 'center', padding: '24px', color: 'var(--admin-muted)' }}>
                No orders found matching your search.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {filteredOrders.map((o) => (
                  <div key={o.id} className="admin-card" style={{ padding: '14px', borderRadius: '12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                      <div>
                        <div style={{ fontWeight: '700', color: 'var(--admin-brand)', fontSize: '15px' }}>{o.number}</div>
                        <div style={{ fontSize: '11px', color: 'var(--admin-muted)' }}>{new Date(o.createdAt).toLocaleDateString()}</div>
                      </div>
                      <span
                        className={`admin-badge ${o.status === 'Delivered'
                          ? 'admin-badge-success'
                          : o.status === 'Processing'
                            ? 'admin-badge-warning'
                            : o.status === 'Cancelled'
                              ? 'admin-badge-danger'
                              : 'admin-badge-brand'
                          }`}
                      >
                        {o.status}
                      </span>
                    </div>

                    <div style={{ borderTop: '1px solid var(--admin-border)', borderBottom: '1px solid var(--admin-border)', padding: '10px 0', margin: '8px 0' }}>
                      <div style={{ fontWeight: '600', color: 'var(--admin-ink)', fontSize: '14px' }}>👤 {o.customerName}</div>
                      {o.phone && (
                        <div style={{ fontSize: '12px', color: 'var(--admin-muted)', marginTop: '2px' }}>
                          📞 {o.phone}
                        </div>
                      )}
                      <div style={{ marginTop: '6px', fontSize: '12px', color: 'var(--admin-ink)' }}>
                        📦 {o.items?.map((it) => `${it.productName} (x${it.quantity})`).join(', ') || 'Bespoke Order'}
                      </div>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '10px' }}>
                      <div style={{ fontWeight: '800', fontSize: '15px', color: 'var(--admin-ink)' }}>
                        {o.total}
                      </div>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button
                          onClick={() => {
                            setSelectedOrder(o);
                            setIsInvoiceOpen(true);
                          }}
                          className="admin-btn admin-btn-primary"
                          style={{ padding: '6px 12px', fontSize: '12px' }}
                        >
                          🧾 Invoice
                        </button>
                        <button
                          onClick={() => openOrderDetail(o)}
                          className="admin-btn admin-btn-secondary"
                          style={{ padding: '6px 12px', fontSize: '12px' }}
                        >
                          ✏️ Edit
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Orders Table (Desktop Only) */}
          <div className="admin-hide-mobile">
            <div className="admin-card" style={{ padding: 0, overflow: 'hidden' }}>
              <div className="admin-table-container">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Order #</th>
                      <th>Date</th>
                      <th>Customer</th>
                      <th>Items</th>
                      <th>Total</th>
                      <th>Payment</th>
                      <th>Status</th>
                      <th style={{ textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredOrders.length === 0 ? (
                      <tr>
                        <td colSpan="8" style={{ textAlign: 'center', padding: '36px', color: 'var(--admin-muted)' }}>
                          No orders found matching your search. Click <strong>Add Manual Order</strong> to record a new client order.
                        </td>
                      </tr>
                    ) : (
                      filteredOrders.map((o) => (
                        <tr key={o.id}>
                          <td style={{ fontWeight: '700', color: 'var(--admin-brand)' }}>{o.number}</td>
                          <td style={{ color: 'var(--admin-muted)', fontSize: '13px' }}>
                            {new Date(o.createdAt).toLocaleDateString()}
                          </td>
                          <td>
                            <div style={{ fontWeight: '600', color: 'var(--admin-ink)' }}>{o.customerName}</div>
                            <div style={{ fontSize: '12px', color: 'var(--admin-muted)' }}>{o.phone}</div>
                          </td>
                          <td>
                            {o.items?.map((it, idx) => (
                              <div key={idx} style={{ fontSize: '13px' }}>
                                {it.productName} (x{it.quantity})
                              </div>
                            ))}
                          </td>
                          <td style={{ fontWeight: '700', color: 'var(--admin-ink)' }}>{o.total}</td>
                          <td>
                            <span className="admin-badge admin-badge-brand">{o.paymentMethod}</span>
                          </td>
                          <td>
                            <span
                              className={`admin-badge ${o.status === 'Delivered'
                                ? 'admin-badge-success'
                                : o.status === 'Processing'
                                  ? 'admin-badge-warning'
                                  : o.status === 'Cancelled'
                                    ? 'admin-badge-danger'
                                    : 'admin-badge-brand'
                                }`}
                            >
                              {o.status}
                            </span>
                          </td>
                          <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                            <div style={{ display: 'inline-flex', gap: '6px' }}>
                              <button
                                onClick={() => {
                                  setSelectedOrder(o);
                                  setIsInvoiceOpen(true);
                                }}
                                className="admin-btn admin-btn-primary"
                                style={{ padding: '6px 10px', fontSize: '12px' }}
                                title="View & Download Invoice"
                              >
                                🧾 Invoice
                              </button>
                              <button
                                onClick={() => openOrderDetail(o)}
                                className="admin-btn admin-btn-secondary"
                                style={{ padding: '6px 10px', fontSize: '12px' }}
                              >
                                View Details
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Manual Order Creation Modal */}
      {isAddOrderOpen && (
        <div className="admin-modal-overlay">
          <div className="admin-modal" style={{ maxWidth: '720px', width: '95%' }}>
            <div className="admin-modal-header">
              <div>
                <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '700', color: 'var(--admin-ink)' }}>
                  Add Manual Order
                </h3>
                <div style={{ fontSize: '12px', color: 'var(--admin-muted)', marginTop: '2px' }}>
                  Record a client order taken via WhatsApp, phone, or in-person consultation.
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddOrderOpen(false)}
                style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer', color: 'var(--admin-muted)' }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateOrderSubmit}>
              <div className="admin-modal-body" style={{ maxHeight: '72vh', overflowY: 'auto', padding: '20px' }}>
                {/* Top Quick Details */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '14px', marginBottom: '18px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: 'var(--admin-ink)', marginBottom: '4px' }}>
                      Order Number
                    </label>
                    <input
                      type="text"
                      className="admin-input"
                      value={newOrder.number}
                      onChange={(e) => setNewOrder({ ...newOrder, number: e.target.value })}
                      required
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: 'var(--admin-ink)', marginBottom: '4px' }}>
                      Order Status
                    </label>
                    <select
                      className="admin-select"
                      value={newOrder.status}
                      onChange={(e) => setNewOrder({ ...newOrder, status: e.target.value })}
                    >
                      <option value="Pending">Pending</option>
                      <option value="Confirmed">Confirmed</option>
                      <option value="Processing">Processing</option>
                      <option value="Shipped">Shipped</option>
                      <option value="Delivered">Delivered</option>
                      <option value="Cancelled">Cancelled</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: 'var(--admin-ink)', marginBottom: '4px' }}>
                      Payment Status
                    </label>
                    <select
                      className="admin-select"
                      value={newOrder.paymentStatus}
                      onChange={(e) => setNewOrder({ ...newOrder, paymentStatus: e.target.value })}
                    >
                      <option value="Advance Paid">Advance Paid (50%)</option>
                      <option value="Paid">Fully Paid</option>
                      <option value="Unpaid">Unpaid / COD</option>
                    </select>
                  </div>
                </div>

                {/* Customer Information Card */}
                <div style={{ padding: '16px', backgroundColor: '#FAF7F2', borderRadius: '10px', border: '1px solid #E8E0D5', marginBottom: '20px' }}>
                  <h4 style={{ margin: '0 0 12px', fontSize: '13px', fontWeight: '700', color: 'var(--admin-brand)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Customer Details
                  </h4>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', marginBottom: '4px' }}>
                        Customer Name *
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Ayesha Khan"
                        className="admin-input"
                        value={newOrder.customerName}
                        onChange={(e) => setNewOrder({ ...newOrder, customerName: e.target.value })}
                        required
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', marginBottom: '4px' }}>
                        Phone / WhatsApp *
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. +92 300 1234567"
                        className="admin-input"
                        value={newOrder.phone}
                        onChange={(e) => setNewOrder({ ...newOrder, phone: e.target.value })}
                        required
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', marginBottom: '4px' }}>
                        Email (Optional)
                      </label>
                      <input
                        type="email"
                        placeholder="e.g. ayesha@gmail.com"
                        className="admin-input"
                        value={newOrder.email}
                        onChange={(e) => setNewOrder({ ...newOrder, email: e.target.value })}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', marginBottom: '4px' }}>
                        Delivery Address
                      </label>
                      <input
                        type="text"
                        placeholder="House / Street, Area, City"
                        className="admin-input"
                        value={newOrder.shippingAddress}
                        onChange={(e) => setNewOrder({ ...newOrder, shippingAddress: e.target.value })}
                      />
                    </div>
                  </div>
                </div>

                {/* Items Card */}
                <div style={{ marginBottom: '20px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                    <h4 style={{ margin: 0, fontSize: '14px', fontWeight: '700', color: 'var(--admin-ink)' }}>
                      Order Items
                    </h4>
                    <button
                      type="button"
                      onClick={handleAddItem}
                      className="admin-btn admin-btn-secondary"
                      style={{ padding: '4px 10px', fontSize: '12px' }}
                    >
                      + Add Item Row
                    </button>
                  </div>

                  <div style={{ border: '1px solid var(--admin-border)', borderRadius: '8px', overflow: 'hidden' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                      <thead>
                        <tr style={{ backgroundColor: '#F8F7F6', borderBottom: '1px solid var(--admin-border)' }}>
                          <th style={{ padding: '8px 10px', textAlign: 'left' }}>Item / Design</th>
                          <th style={{ padding: '8px 10px', width: '80px', textAlign: 'center' }}>Qty</th>
                          <th style={{ padding: '8px 10px', width: '120px', textAlign: 'left' }}>Unit Price</th>
                          <th style={{ padding: '8px 10px', width: '120px', textAlign: 'right' }}>Total</th>
                          <th style={{ padding: '8px 10px', width: '40px' }}></th>
                        </tr>
                      </thead>
                      <tbody>
                        {newOrder.items.map((it, idx) => (
                          <tr key={idx} style={{ borderBottom: '1px solid #eee' }}>
                            <td style={{ padding: '8px 10px' }}>
                              <input
                                type="text"
                                placeholder="e.g. Royal Mughal Botanical Suite (x200)"
                                className="admin-input"
                                value={it.productName}
                                onChange={(e) => handleItemChange(idx, 'productName', e.target.value)}
                                style={{ fontSize: '13px', padding: '6px 10px' }}
                              />
                            </td>
                            <td style={{ padding: '8px 10px' }}>
                              <input
                                type="number"
                                min="1"
                                className="admin-input"
                                value={it.quantity}
                                onChange={(e) => handleItemChange(idx, 'quantity', e.target.value)}
                                style={{ fontSize: '13px', textAlign: 'center', padding: '6px' }}
                              />
                            </td>
                            <td style={{ padding: '8px 10px' }}>
                              <input
                                type="text"
                                placeholder="450"
                                className="admin-input"
                                value={it.unitPrice}
                                onChange={(e) => handleItemChange(idx, 'unitPrice', e.target.value)}
                                style={{ fontSize: '13px', padding: '6px 10px' }}
                              />
                            </td>
                            <td style={{ padding: '8px 10px', textAlign: 'right', fontWeight: '600' }}>
                              {it.lineTotal || '-'}
                            </td>
                            <td style={{ padding: '8px 10px', textAlign: 'center' }}>
                              {newOrder.items.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => handleRemoveItem(idx)}
                                  style={{ background: 'none', border: 'none', color: '#c00', cursor: 'pointer', fontSize: '16px' }}
                                  title="Remove item"
                                >
                                  ✕
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Financials: Subtotal, Discount, Delivery Charges, Grand Total */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '14px', marginBottom: '14px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: 'var(--admin-ink)', marginBottom: '4px' }}>
                      Subtotal
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. PKR 45,000"
                      className="admin-input"
                      value={newOrder.subtotal}
                      onChange={(e) => {
                        const val = e.target.value;
                        const subNum = parseFloat(val.replace(/[^0-9.]/g, '')) || 0;
                        const discNum = parseFloat(String(newOrder.discount).replace(/[^0-9.]/g, '')) || 0;
                        const deliveryNum = parseFloat(String(newOrder.deliveryCharges).replace(/[^0-9.]/g, '')) || 0;
                        setNewOrder({
                          ...newOrder,
                          subtotal: val,
                          total: subNum ? `PKR ${(Math.max(0, subNum - discNum + deliveryNum)).toLocaleString()}` : newOrder.total,
                        });
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: '#B91C1C', marginBottom: '4px' }}>
                      Discount (PKR)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 5,000 or PKR 5,000"
                      className="admin-input"
                      value={newOrder.discount}
                      onChange={(e) => handleDiscountChange(e.target.value)}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: '#0369A1', marginBottom: '4px' }}>
                      Delivery Charges (PKR)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 500 or PKR 500"
                      className="admin-input"
                      value={newOrder.deliveryCharges}
                      onChange={(e) => handleDeliveryChange(e.target.value)}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: 'var(--admin-ink)', marginBottom: '4px' }}>
                      Grand Total (PKR) *
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. PKR 40,500"
                      className="admin-input"
                      style={{ fontWeight: '700', color: 'var(--admin-brand)', borderColor: 'var(--admin-brand)' }}
                      value={newOrder.total}
                      onChange={(e) => setNewOrder({ ...newOrder, total: e.target.value })}
                      required
                    />
                  </div>
                </div>

                {/* Payment & Courier Row */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '18px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: 'var(--admin-ink)', marginBottom: '4px' }}>
                      Payment Method
                    </label>
                    <select
                      className="admin-select"
                      value={newOrder.paymentMethod}
                      onChange={(e) => setNewOrder({ ...newOrder, paymentMethod: e.target.value })}
                    >
                      <option value="Bank Transfer">Bank Transfer (Meezan / HBL / Alfalah)</option>
                      <option value="JazzCash">JazzCash</option>
                      <option value="EasyPaisa">EasyPaisa</option>
                      <option value="Cash on Delivery">Cash on Delivery (COD)</option>
                      <option value="WhatsApp / Cash">WhatsApp / Direct Cash</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: 'var(--admin-ink)', marginBottom: '4px' }}>
                      Courier Partner
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. TCS Express / Leopard / Trax"
                      className="admin-input"
                      value={newOrder.courier}
                      onChange={(e) => setNewOrder({ ...newOrder, courier: e.target.value })}
                    />
                  </div>
                </div>

                {/* Notes & Tracking */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: 'var(--admin-ink)', marginBottom: '4px' }}>
                      Courier Tracking # (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. TCS-8921827"
                      className="admin-input"
                      value={newOrder.trackingNumber}
                      onChange={(e) => setNewOrder({ ...newOrder, trackingNumber: e.target.value })}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: 'var(--admin-ink)', marginBottom: '4px' }}>
                      Special Customization Notes
                    </label>
                    <input
                      type="text"
                      placeholder="Couple names, event date, wax seal color..."
                      className="admin-input"
                      value={newOrder.notes}
                      onChange={(e) => setNewOrder({ ...newOrder, notes: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              <div className="admin-modal-footer" style={{ justifyContent: 'flex-end', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => setIsAddOrderOpen(false)}
                  className="admin-btn admin-btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="admin-btn admin-btn-primary">
                  Save & Record Order
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Order Detail Modal */}
      {selectedOrder && (
        <div className="admin-modal-overlay">
          <div className="admin-modal" style={{ maxWidth: '680px' }}>
            <div className="admin-modal-header">
              <div>
                <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '700' }}>
                  Order Details — {selectedOrder.number}
                </h3>
                <div style={{ fontSize: '12px', color: 'var(--admin-muted)', marginTop: '2px' }}>
                  Placed on {new Date(selectedOrder.createdAt).toLocaleString()}
                </div>
              </div>
              <button onClick={() => setSelectedOrder(null)} style={{ background: 'none', border: 'none', fontSize: '18px', cursor: 'pointer' }}>✕</button>
            </div>

            <div className="admin-modal-body" style={{ maxHeight: '72vh', overflowY: 'auto' }}>
              {/* Customer and Shipping Section */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '20px' }}>
                <div style={{ padding: '14px', backgroundColor: '#FAFAF9', borderRadius: '10px', border: '1px solid var(--admin-border)' }}>
                  <h4 style={{ margin: '0 0 8px', fontSize: '13px', color: 'var(--admin-muted)', textTransform: 'uppercase' }}>Customer Info</h4>
                  <div style={{ fontWeight: '700', fontSize: '15px', color: 'var(--admin-ink)' }}>{selectedOrder.customerName}</div>
                  <div style={{ fontSize: '13px', color: 'var(--admin-muted)', marginTop: '4px' }}>📧 {selectedOrder.email}</div>
                  <div style={{ fontSize: '13px', color: 'var(--admin-muted)', marginTop: '2px' }}>📞 {selectedOrder.phone}</div>
                </div>

                <div style={{ padding: '14px', backgroundColor: '#FAFAF9', borderRadius: '10px', border: '1px solid var(--admin-border)' }}>
                  <h4 style={{ margin: '0 0 8px', fontSize: '13px', color: 'var(--admin-muted)', textTransform: 'uppercase' }}>Delivery Address</h4>
                  <div style={{ fontSize: '13px', color: 'var(--admin-ink)', lineHeight: '1.4' }}>
                    {selectedOrder.shippingAddress}
                  </div>
                  {selectedOrder.notes && (
                    <div style={{ marginTop: '8px', fontSize: '12px', color: 'var(--admin-brand)', fontStyle: 'italic' }}>
                      Note: "{selectedOrder.notes}"
                    </div>
                  )}
                </div>
              </div>

              {/* Order Items Table */}
              <h4 style={{ margin: '0 0 10px', fontSize: '14px', color: 'var(--admin-ink)' }}>Ordered Items</h4>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', marginBottom: '14px' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--admin-border)', textAlign: 'left', color: 'var(--admin-muted)' }}>
                    <th style={{ padding: '8px 0' }}>Item Name</th>
                    <th style={{ padding: '8px 0', textAlign: 'center' }}>Qty</th>
                    <th style={{ padding: '8px 0', textAlign: 'right' }}>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedOrder.items?.map((it, idx) => (
                    <tr key={idx} style={{ borderBottom: '1px solid #f0f0f0' }}>
                      <td style={{ padding: '10px 0', fontWeight: '500' }}>{it.productName}</td>
                      <td style={{ padding: '10px 0', textAlign: 'center' }}>{it.quantity}</td>
                      <td style={{ padding: '10px 0', textAlign: 'right', fontWeight: '700' }}>{it.lineTotal || selectedOrder.total}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Totals Summary */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '20px' }}>
                <div style={{ width: '260px', background: '#FAFAF9', padding: '12px', borderRadius: '8px', border: '1px solid var(--admin-border)', fontSize: '13px' }}>
                  {selectedOrder.subtotal && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                      <span style={{ color: 'var(--admin-muted)' }}>Subtotal:</span>
                      <span style={{ fontWeight: '600' }}>{selectedOrder.subtotal}</span>
                    </div>
                  )}
                  {selectedOrder.discount && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', color: '#B91C1C' }}>
                      <span>Discount:</span>
                      <span style={{ fontWeight: '600' }}>-{selectedOrder.discount.startsWith('PKR') ? selectedOrder.discount : `PKR ${selectedOrder.discount}`}</span>
                    </div>
                  )}
                  {(selectedOrder.deliveryCharges || selectedOrder.delivery) && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', color: '#0369A1' }}>
                      <span>Delivery Charges:</span>
                      <span style={{ fontWeight: '600' }}>
                        +{(selectedOrder.deliveryCharges || selectedOrder.delivery).startsWith('PKR')
                          ? (selectedOrder.deliveryCharges || selectedOrder.delivery)
                          : `PKR ${selectedOrder.deliveryCharges || selectedOrder.delivery}`}
                      </span>
                    </div>
                  )}
                  <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '6px', borderTop: '1px solid var(--admin-border)', fontWeight: '700', fontSize: '14px', color: 'var(--admin-primary)' }}>
                    <span>Grand Total:</span>
                    <span>{selectedOrder.total}</span>
                  </div>
                </div>
              </div>

              {/* Status & Courier update */}
              <div style={{ padding: '16px', backgroundColor: '#FAFAF9', borderRadius: '10px', border: '1px solid var(--admin-border)' }}>
                <h4 style={{ margin: '0 0 12px', fontSize: '13px', color: 'var(--admin-muted)', textTransform: 'uppercase' }}>
                  Update Fulfillment & Tracking
                </h4>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', marginBottom: '4px' }}>Status</label>
                    <select
                      className="admin-select"
                      value={statusInput}
                      onChange={(e) => setStatusInput(e.target.value)}
                    >
                      <option value="Pending">Pending</option>
                      <option value="Confirmed">Confirmed</option>
                      <option value="Processing">Processing</option>
                      <option value="Shipped">Shipped</option>
                      <option value="Delivered">Delivered</option>
                      <option value="Cancelled">Cancelled</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', marginBottom: '4px' }}>Courier Service</label>
                    <input
                      type="text"
                      className="admin-input"
                      placeholder="e.g. TCS / Leopard"
                      value={courierInput}
                      onChange={(e) => setCourierInput(e.target.value)}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', marginBottom: '4px' }}>Tracking Number</label>
                    <input
                      type="text"
                      className="admin-input"
                      placeholder="Tracking ID"
                      value={trackingInput}
                      onChange={(e) => setTrackingInput(e.target.value)}
                    />
                  </div>
                </div>

                <div style={{ marginTop: '12px', textAlign: 'right' }}>
                  <button onClick={handleStatusUpdate} className="admin-btn admin-btn-primary" style={{ padding: '6px 14px', fontSize: '13px' }}>
                    Save Status & Courier
                  </button>
                </div>
              </div>
            </div>

            <div className="admin-modal-footer" style={{ justifyContent: 'space-between' }}>
              <button onClick={() => handleDelete(selectedOrder.id, selectedOrder.number)} className="admin-btn admin-btn-danger" style={{ fontSize: '13px' }}>
                Delete Order
              </button>

              <div style={{ display: 'flex', gap: '10px' }}>
                <button
                  onClick={() => setIsInvoiceOpen(true)}
                  className="admin-btn admin-btn-primary"
                  style={{ fontSize: '13px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                >
                  🧾 View & Download Invoice
                </button>
                <button onClick={() => setSelectedOrder(null)} className="admin-btn admin-btn-secondary" style={{ fontSize: '13px' }}>
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Official Branded Invoice Modal */}
      {isInvoiceOpen && selectedOrder && (
        <InvoiceModal
          order={selectedOrder}
          onClose={() => setIsInvoiceOpen(false)}
        />
      )}
    </div>
  );
}
