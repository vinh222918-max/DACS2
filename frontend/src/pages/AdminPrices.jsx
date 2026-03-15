import { useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import './AdminPrices.css';

const AdminPrices = ({ maCumSan, tenCumSan, courts, onBack }) => {
  const [prices, setPrices]             = useState([]);
  const [loading, setLoading]           = useState(true);
  const [submitting, setSubmitting]     = useState(false);
  const [actionLoading, setActionLoading] = useState(null);
  const [selectedCourt, setSelectedCourt] = useState(courts?.[0]?.MaSan || null);
  const [showForm, setShowForm]         = useState(false);
  const [editingPrice, setEditingPrice] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);

  const [form, setForm] = useState({
    gioBatDau: '06:00',
    gioKetThuc: '07:00',
    giaTien: '',
  });

  const fetchPrices = useCallback(async () => {
    if (!selectedCourt) return;
    try {
      setLoading(true);
      const res = await api.get(`/owner/prices/${selectedCourt}`);
      if (res.success) setPrices(res.data ?? []);
    } catch (err) {
      console.error('Lỗi tải giá:', err);
    } finally {
      setLoading(false);
    }
  }, [selectedCourt]);

  useEffect(() => { fetchPrices(); }, [fetchPrices]);

  const handleOpenAdd = () => {
    setEditingPrice(null);
    setForm({ gioBatDau: '06:00', gioKetThuc: '07:00', giaTien: '' });
    setShowForm(true);
  };

  const handleOpenEdit = (price) => {
    setEditingPrice(price);
    setForm({
      gioBatDau:  formatTime(price.GioBatDau),
      gioKetThuc: formatTime(price.GioKetThuc),
      giaTien:    price.GiaTien,
    });
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (parseInt(form.giaTien) <= 0) return alert('Giá tiền phải lớn hơn 0');
    setSubmitting(true);
    try {
      if (editingPrice) {
        await api.put(`/owner/prices/${editingPrice.MaBangGia}`, {
          gioBatDau:  form.gioBatDau,
          gioKetThuc: form.gioKetThuc,
          giaTien:    parseInt(form.giaTien),
        });
      } else {
        await api.post('/owner/prices', {
          maSan:      selectedCourt,
          gioBatDau:  form.gioBatDau,
          gioKetThuc: form.gioKetThuc,
          giaTien:    parseInt(form.giaTien),
        });
      }
      setShowForm(false);
      fetchPrices();
    } catch (err) {
      alert(err?.response?.data?.message || 'Lỗi khi lưu giá');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (price) => {
    try {
      setActionLoading(price.MaBangGia);
      await api.delete(`/owner/prices/${price.MaBangGia}`);
      fetchPrices();
    } catch (err) {
      alert('Lỗi khi xóa khung giờ');
    } finally {
      setActionLoading(null);
      setConfirmDelete(null);
    }
  };

  const formatTime = (t) => {
    if (!t) return '—';
    if (String(t).includes('T')) return String(t).slice(11, 16);
    return String(t).slice(0, 5);
  };

  const formatMoney = (n) =>
    new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(n ?? 0);

  const selectedCourtName = courts?.find(c => c.MaSan === selectedCourt)?.TenSan || '';

  return (
    <div className="ap-wrap">
      {/* Header */}
      <div className="ap-header">
        <div className="ap-header-left">
          <button className="ap-btn-back" onClick={onBack}>
            <span className="material-symbols-outlined">arrow_back</span>
          </button>
          <div>
            <h2 className="ap-title">Quản lý giá khung giờ</h2>
            <p className="ap-sub">{tenCumSan}</p>
          </div>
        </div>
        <button className="ap-btn-add" onClick={handleOpenAdd}>
          <span className="material-symbols-outlined">add</span>
          Thêm khung giờ
        </button>
      </div>

      {/* Court selector */}
      <div className="ap-court-tabs">
        {courts?.map(c => (
          <button
            key={c.MaSan}
            className={`ap-court-tab ${selectedCourt === c.MaSan ? 'ap-court-active' : ''}`}
            onClick={() => setSelectedCourt(c.MaSan)}
          >
            <span className="material-symbols-outlined">sports_soccer</span>
            {c.TenSan}
            {c.TenMon && <span className="ap-court-sport">({c.TenMon})</span>}
          </button>
        ))}
      </div>

      {/* Price list */}
      <div className="ap-table-wrap">
        {loading ? (
          <div className="ap-loading">
            <div className="ap-spinner" />
            <span>Đang tải...</span>
          </div>
        ) : prices.length === 0 ? (
          <div className="ap-empty">
            <span className="material-symbols-outlined" style={{ fontSize: '3rem', color: '#cbd5e1' }}>payments</span>
            <p>Sân <strong>{selectedCourtName}</strong> chưa có khung giờ nào</p>
            <button className="ap-btn-add-empty" onClick={handleOpenAdd}>+ Thêm khung giờ đầu tiên</button>
          </div>
        ) : (
          <table className="ap-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Giờ bắt đầu</th>
                <th>Giờ kết thúc</th>
                <th>Thời lượng</th>
                <th>Giá tiền</th>
                <th style={{ textAlign: 'right' }}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {prices
                .sort((a, b) => formatTime(a.GioBatDau).localeCompare(formatTime(b.GioBatDau)))
                .map((p, index) => {
                  const start = formatTime(p.GioBatDau);
                  const end   = formatTime(p.GioKetThuc);
                  const [sh, sm] = start.split(':').map(Number);
                  const [eh, em] = end.split(':').map(Number);
                  const duration = (eh * 60 + em) - (sh * 60 + sm);
                  return (
                    <tr key={p.MaBangGia ?? `price-${index}`} className="ap-row">
                      <td className="ap-cell-id">{index + 1}</td>
                      <td>
                        <div className="ap-time-badge ap-time-start">
                          <span className="material-symbols-outlined">schedule</span>
                          {start}
                        </div>
                      </td>
                      <td>
                        <div className="ap-time-badge ap-time-end">
                          <span className="material-symbols-outlined">schedule</span>
                          {end}
                        </div>
                      </td>
                      <td className="ap-duration">
                        {duration > 0 ? `${duration} phút` : '—'}
                      </td>
                      <td>
                        <span className="ap-price">{formatMoney(p.GiaTien)}</span>
                      </td>
                      <td className="ap-actions">
                        <button
                          className="ap-btn-icon ap-btn-edit"
                          title="Chỉnh sửa"
                          onClick={() => handleOpenEdit(p)}
                        >
                          <span className="material-symbols-outlined">edit</span>
                        </button>
                        <button
                          className="ap-btn-icon ap-btn-delete"
                          title="Xóa"
                          onClick={() => setConfirmDelete(p)}
                          disabled={actionLoading === p.MaBangGia}
                        >
                          <span className="material-symbols-outlined">delete</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        )}
      </div>

      {/* Add/Edit Modal */}
      {showForm && (
        <div className="ap-modal-overlay" onClick={() => setShowForm(false)}>
          <div className="ap-modal" onClick={e => e.stopPropagation()}>
            <div className="ap-modal-head">
              <h3 className="ap-modal-title">
                {editingPrice ? 'Chỉnh sửa khung giờ' : 'Thêm khung giờ mới'}
              </h3>
              <button className="ap-modal-close" onClick={() => setShowForm(false)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <p className="ap-modal-sub">Sân: <strong>{selectedCourtName}</strong></p>

            <form onSubmit={handleSubmit} className="ap-form">
              <div className="ap-form-row">
                <div className="ap-form-group">
                  <label className="ap-label">Giờ bắt đầu *</label>
                  <input
                    type="time" required className="ap-input"
                    value={form.gioBatDau}
                    onChange={e => setForm(f => ({ ...f, gioBatDau: e.target.value }))}
                  />
                </div>
                <div className="ap-form-group">
                  <label className="ap-label">Giờ kết thúc *</label>
                  <input
                    type="time" required className="ap-input"
                    value={form.gioKetThuc}
                    onChange={e => setForm(f => ({ ...f, gioKetThuc: e.target.value }))}
                  />
                </div>
              </div>
              <div className="ap-form-group">
                <label className="ap-label">Giá tiền (VNĐ) *</label>
                <div className="ap-input-money-wrap">
                  <input
                    type="number" required min="1000" step="1000"
                    className="ap-input ap-input-money"
                    placeholder="Ví dụ: 150000"
                    value={form.giaTien}
                    onChange={e => setForm(f => ({ ...f, giaTien: e.target.value }))}
                  />
                  <span className="ap-money-unit">VNĐ</span>
                </div>
                {form.giaTien && (
                  <p className="ap-money-preview">
                    = {formatMoney(parseInt(form.giaTien) || 0)}
                  </p>
                )}
              </div>
              <div className="ap-modal-footer">
                <button type="button" className="ap-btn-cancel" onClick={() => setShowForm(false)}>Hủy</button>
                <button type="submit" className="ap-btn-save" disabled={submitting}>
                  {submitting ? 'Đang lưu...' : editingPrice ? 'Cập nhật' : 'Thêm khung giờ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirm Modal */}
      {confirmDelete && (
        <div className="ap-modal-overlay" onClick={() => setConfirmDelete(null)}>
          <div className="ap-modal ap-modal-sm" onClick={e => e.stopPropagation()}>
            <div className="ap-confirm-icon">
              <span className="material-symbols-outlined">delete_forever</span>
            </div>
            <h3 className="ap-modal-title" style={{ textAlign: 'center', marginTop: '0.75rem' }}>Xóa khung giờ?</h3>
            <p className="ap-confirm-body">
              Xóa khung giờ <strong>{formatTime(confirmDelete.GioBatDau)} - {formatTime(confirmDelete.GioKetThuc)}</strong> với giá <strong>{formatMoney(confirmDelete.GiaTien)}</strong>?
            </p>
            <div className="ap-modal-footer">
              <button className="ap-btn-cancel" onClick={() => setConfirmDelete(null)}>Hủy</button>
              <button
                className="ap-btn-danger"
                onClick={() => handleDelete(confirmDelete)}
                disabled={actionLoading === confirmDelete.MaBangGia}
              >
                {actionLoading === confirmDelete.MaBangGia ? 'Đang xóa...' : 'Xóa'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminPrices;