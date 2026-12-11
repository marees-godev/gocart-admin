'use client'

import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { TicketPercent, Plus, Trash2, RefreshCw, Edit3, ToggleLeft, ToggleRight, X } from 'lucide-react'
import Loading from '@/components/Loading'

function authHeaders() {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
    return {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
    }
}

const DEFAULT_FORM = {
    code: '',
    description: '',
    discountType: 'PERCENTAGE',
    discountValue: '',
    minOrderAmount: '',
    maxDiscountAmount: '',
    usageLimit: '',
    startsAt: '',
    expiresAt: '',
    isActive: true,
}

function toDateInputValue(iso) {
    if (!iso) return ''
    try {
        return new Date(iso).toISOString().slice(0, 10)
    } catch {
        return ''
    }
}

export default function AdminCoupons() {
    const [stores, setStores] = useState([])
    const [selectedStoreId, setSelectedStoreId] = useState('')
    const [activeOnly, setActiveOnly] = useState(false)
    const [coupons, setCoupons] = useState([])
    const [loadingStores, setLoadingStores] = useState(true)
    const [loadingCoupons, setLoadingCoupons] = useState(false)
    const [submitting, setSubmitting] = useState(false)
    const [editingId, setEditingId] = useState(null)
    const [form, setForm] = useState(DEFAULT_FORM)

    const fetchStores = async () => {
        setLoadingStores(true)
        try {
            const res = await fetch('/api/admin/stores/pending?status=ALL&limit=100', {
                headers: authHeaders(),
                cache: 'no-store',
            })
            const data = await res.json().catch(() => null)
            if (!res.ok || !data?.success) {
                throw new Error(data?.message || 'Failed to load stores')
            }
            const list = data.stores || []
            setStores(list)
            if (list.length > 0 && !selectedStoreId) {
                setSelectedStoreId(list[0].id)
            }
        } catch (err) {
            toast.error(err.message || 'Failed to load stores')
        } finally {
            setLoadingStores(false)
        }
    }

    const fetchCoupons = async (storeId = selectedStoreId, onlyActive = activeOnly) => {
        if (!storeId) {
            setCoupons([])
            return
        }
        setLoadingCoupons(true)
        try {
            const res = await fetch(
                `/api/admin/coupons?storeId=${encodeURIComponent(storeId)}&activeOnly=${onlyActive}&limit=100`,
                { headers: authHeaders(), cache: 'no-store' }
            )
            const data = await res.json().catch(() => null)
            if (!res.ok || !data?.success) {
                throw new Error(data?.message || 'Failed to load coupons')
            }
            setCoupons(data.coupons || [])
        } catch (err) {
            toast.error(err.message || 'Failed to load coupons')
            setCoupons([])
        } finally {
            setLoadingCoupons(false)
        }
    }

    useEffect(() => {
        fetchStores()
    }, [])

    useEffect(() => {
        if (selectedStoreId) {
            fetchCoupons(selectedStoreId, activeOnly)
        }
    }, [selectedStoreId, activeOnly])

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target
        setForm((prev) => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value,
        }))
    }

    const resetForm = () => {
        setEditingId(null)
        setForm(DEFAULT_FORM)
    }

    const startEdit = (coupon) => {
        setEditingId(coupon.id)
        setForm({
            code: coupon.code || '',
            description: coupon.description || '',
            discountType: coupon.discountType || 'PERCENTAGE',
            discountValue: coupon.discountValue ?? '',
            minOrderAmount: coupon.minOrderAmount ?? '',
            maxDiscountAmount: coupon.maxDiscountAmount ?? '',
            usageLimit: coupon.usageLimit ?? '',
            startsAt: toDateInputValue(coupon.startsAt),
            expiresAt: toDateInputValue(coupon.expiresAt),
            isActive: Boolean(coupon.isActive),
        })
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        if (!selectedStoreId) {
            toast.error('Please select a store first')
            return
        }
        if (!form.code.trim() || !form.discountValue || !form.expiresAt) {
            toast.error('Code, discount value, and expiry date are required')
            return
        }

        setSubmitting(true)
        try {
            const payload = {
                ...(editingId ? { id: editingId } : {}),
                storeId: selectedStoreId,
                code: form.code.trim().toUpperCase(),
                description: form.description.trim(),
                discountType: form.discountType,
                discountValue: Number(form.discountValue),
                minOrderAmount: form.minOrderAmount !== '' ? Number(form.minOrderAmount) : 0,
                maxDiscountAmount: form.maxDiscountAmount !== '' ? Number(form.maxDiscountAmount) : undefined,
                usageLimit: form.usageLimit !== '' ? parseInt(form.usageLimit, 10) : undefined,
                startsAt: form.startsAt ? new Date(`${form.startsAt}T00:00:00Z`).toISOString() : undefined,
                expiresAt: new Date(`${form.expiresAt}T23:59:59Z`).toISOString(),
                isActive: form.isActive,
            }

            const res = await fetch('/api/admin/coupons', {
                method: editingId ? 'PATCH' : 'POST',
                headers: authHeaders(),
                body: JSON.stringify(payload),
            })
            const data = await res.json().catch(() => null)
            if (!res.ok || !data?.success) {
                throw new Error(data?.message || `Failed to ${editingId ? 'update' : 'create'} coupon`)
            }

            toast.success(editingId ? 'Coupon updated' : 'Coupon created')
            resetForm()
            fetchCoupons(selectedStoreId, activeOnly)
        } catch (err) {
            toast.error(err.message || 'Operation failed')
        } finally {
            setSubmitting(false)
        }
    }

    const handleToggleActive = async (coupon) => {
        try {
            const res = await fetch('/api/admin/coupons', {
                method: 'PATCH',
                headers: authHeaders(),
                body: JSON.stringify({
                    id: coupon.id,
                    storeId: coupon.storeId || selectedStoreId,
                    isActive: !coupon.isActive,
                }),
            })
            const data = await res.json().catch(() => null)
            if (!res.ok || !data?.success) {
                throw new Error(data?.message || 'Failed to update coupon status')
            }
            toast.success(`Coupon ${!coupon.isActive ? 'activated' : 'deactivated'}`)
            fetchCoupons(selectedStoreId, activeOnly)
        } catch (err) {
            toast.error(err.message || 'Failed to update coupon')
        }
    }

    const handleDelete = async (coupon) => {
        if (!confirm(`Delete coupon "${coupon.code}"?`)) return
        try {
            const res = await fetch(
                `/api/admin/coupons?id=${encodeURIComponent(coupon.id)}&storeId=${encodeURIComponent(coupon.storeId || selectedStoreId)}`,
                { method: 'DELETE', headers: authHeaders() }
            )
            const data = await res.json().catch(() => null)
            if (!res.ok || !data?.success) {
                throw new Error(data?.message || 'Failed to delete coupon')
            }
            toast.success(data?.result?.message || 'Coupon deleted')
            fetchCoupons(selectedStoreId, activeOnly)
        } catch (err) {
            toast.error(err.message || 'Failed to delete coupon')
        }
    }

    if (loadingStores) return <Loading />

    return (
        <div className="text-slate-600 mb-28 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                        <TicketPercent className="text-indigo-600" size={24} />
                        Store Coupons Management
                    </h1>
                    <p className="text-xs text-slate-500 mt-1">
                        Create, update, toggle, and delete promotional coupons for any merchant store.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                    <select
                        value={selectedStoreId}
                        onChange={(e) => {
                            setSelectedStoreId(e.target.value)
                            resetForm()
                        }}
                        className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-700 outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                        {stores.length === 0 && <option value="">No stores available</option>}
                        {stores.map((s) => (
                            <option key={s.id} value={s.id}>
                                {s.name} ({s.approvalStatus || 'ACTIVE'})
                            </option>
                        ))}
                    </select>

                    <label className="flex items-center gap-2 text-xs font-medium text-slate-600 bg-white border border-slate-200 px-3 py-2 rounded-lg cursor-pointer">
                        <input
                            type="checkbox"
                            checked={activeOnly}
                            onChange={(e) => setActiveOnly(e.target.checked)}
                            className="accent-indigo-600"
                        />
                        Active Only
                    </label>

                    <button
                        type="button"
                        onClick={() => fetchCoupons(selectedStoreId, activeOnly)}
                        className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
                    >
                        <RefreshCw size={14} className={loadingCoupons ? 'animate-spin' : ''} />
                        Refresh
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Create / Edit Coupon Form */}
                <form
                    onSubmit={handleSubmit}
                    className="bg-white border border-slate-200 rounded-xl p-5 space-y-3.5 h-fit shadow-xs"
                >
                    <div className="flex items-center justify-between">
                        <h2 className="text-base font-bold text-slate-800 flex items-center gap-1.5">
                            <Plus size={16} className="text-indigo-600" />
                            {editingId ? 'Edit Coupon' : 'Create Coupon'}
                        </h2>
                        {editingId && (
                            <button
                                type="button"
                                onClick={resetForm}
                                className="text-xs text-slate-400 hover:text-slate-700 flex items-center gap-1 cursor-pointer"
                            >
                                <X size={13} /> Cancel
                            </button>
                        )}
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="text-[11px] font-semibold text-slate-500 uppercase">Code *</label>
                            <input
                                type="text"
                                name="code"
                                placeholder="SAVE20"
                                value={form.code}
                                onChange={handleChange}
                                required
                                className="w-full mt-1 px-3 py-2 text-sm border border-slate-200 rounded-lg uppercase outline-none focus:ring-2 focus:ring-indigo-500"
                            />
                        </div>
                        <div>
                            <label className="text-[11px] font-semibold text-slate-500 uppercase">Discount Type *</label>
                            <select
                                name="discountType"
                                value={form.discountType}
                                onChange={handleChange}
                                className="w-full mt-1 px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white outline-none focus:ring-2 focus:ring-indigo-500"
                            >
                                <option value="PERCENTAGE">PERCENTAGE (%)</option>
                                <option value="FIXED_AMOUNT">FIXED_AMOUNT (₹)</option>
                            </select>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="text-[11px] font-semibold text-slate-500 uppercase">
                                Value {form.discountType === 'PERCENTAGE' ? '(%)' : '(₹)'} *
                            </label>
                            <input
                                type="number"
                                step="0.01"
                                min="0.01"
                                max={form.discountType === 'PERCENTAGE' ? '100' : undefined}
                                name="discountValue"
                                placeholder="20"
                                value={form.discountValue}
                                onChange={handleChange}
                                required
                                className="w-full mt-1 px-3 py-2 text-sm border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500"
                            />
                        </div>
                        <div>
                            <label className="text-[11px] font-semibold text-slate-500 uppercase">Min Order (₹)</label>
                            <input
                                type="number"
                                step="0.01"
                                min="0"
                                name="minOrderAmount"
                                placeholder="499"
                                value={form.minOrderAmount}
                                onChange={handleChange}
                                className="w-full mt-1 px-3 py-2 text-sm border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="text-[11px] font-semibold text-slate-500 uppercase">Max Discount (₹)</label>
                            <input
                                type="number"
                                step="0.01"
                                min="0"
                                name="maxDiscountAmount"
                                placeholder="Optional"
                                value={form.maxDiscountAmount}
                                onChange={handleChange}
                                className="w-full mt-1 px-3 py-2 text-sm border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500"
                            />
                        </div>
                        <div>
                            <label className="text-[11px] font-semibold text-slate-500 uppercase">Usage Limit</label>
                            <input
                                type="number"
                                min="1"
                                name="usageLimit"
                                placeholder="Unlimited"
                                value={form.usageLimit}
                                onChange={handleChange}
                                className="w-full mt-1 px-3 py-2 text-sm border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="text-[11px] font-semibold text-slate-500 uppercase">Description</label>
                        <input
                            type="text"
                            name="description"
                            placeholder="20% off on orders above ₹499"
                            value={form.description}
                            onChange={handleChange}
                            className="w-full mt-1 px-3 py-2 text-sm border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="text-[11px] font-semibold text-slate-500 uppercase">Starts At</label>
                            <input
                                type="date"
                                name="startsAt"
                                value={form.startsAt}
                                onChange={handleChange}
                                className="w-full mt-1 px-3 py-2 text-sm border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500"
                            />
                        </div>
                        <div>
                            <label className="text-[11px] font-semibold text-slate-500 uppercase">Expires At *</label>
                            <input
                                type="date"
                                name="expiresAt"
                                value={form.expiresAt}
                                onChange={handleChange}
                                required
                                className="w-full mt-1 px-3 py-2 text-sm border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500"
                            />
                        </div>
                    </div>

                    <label className="flex items-center gap-2 text-sm text-slate-700 pt-1 cursor-pointer">
                        <input
                            type="checkbox"
                            name="isActive"
                            checked={form.isActive}
                            onChange={handleChange}
                            className="accent-indigo-600"
                        />
                        Coupon is Active
                    </label>

                    <button
                        type="submit"
                        disabled={submitting || !selectedStoreId}
                        className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-semibold rounded-lg transition cursor-pointer"
                    >
                        {submitting ? 'Saving...' : editingId ? 'Update Coupon' : 'Create Coupon'}
                    </button>
                </form>

                {/* Coupons List Table */}
                <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
                    <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                        <h2 className="text-base font-bold text-slate-800">
                            Store Coupons ({coupons.length})
                        </h2>
                        <span className="text-xs text-slate-400">
                            {stores.find((s) => s.id === selectedStoreId)?.name || ''}
                        </span>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="min-w-full text-sm">
                            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                                <tr>
                                    <th className="py-3 px-4 text-left">Code</th>
                                    <th className="py-3 px-4 text-left">Discount</th>
                                    <th className="py-3 px-4 text-left">Usage</th>
                                    <th className="py-3 px-4 text-left">Expires</th>
                                    <th className="py-3 px-4 text-left">Status</th>
                                    <th className="py-3 px-4 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {loadingCoupons ? (
                                    <tr>
                                        <td colSpan={6} className="py-10 text-center text-slate-400">
                                            Loading coupons...
                                        </td>
                                    </tr>
                                ) : coupons.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="py-10 text-center text-slate-400">
                                            No coupons found for this store.
                                        </td>
                                    </tr>
                                ) : (
                                    coupons.map((coupon) => (
                                        <tr key={coupon.id} className="hover:bg-slate-50/70">
                                            <td className="py-3 px-4">
                                                <p className="font-bold text-slate-800">{coupon.code}</p>
                                                <p className="text-xs text-slate-400 line-clamp-1">{coupon.description || '—'}</p>
                                            </td>
                                            <td className="py-3 px-4 text-slate-700 font-medium">
                                                {coupon.discountType === 'PERCENTAGE'
                                                    ? `${coupon.discountValue}%`
                                                    : `₹${coupon.discountValue}`}
                                                {coupon.minOrderAmount > 0 && (
                                                    <span className="block text-[11px] text-slate-400">
                                                        Min ₹{coupon.minOrderAmount}
                                                    </span>
                                                )}
                                            </td>
                                            <td className="py-3 px-4 text-slate-600">
                                                {coupon.usedCount ?? 0}
                                                {coupon.usageLimit ? ` / ${coupon.usageLimit}` : ' / ∞'}
                                            </td>
                                            <td className="py-3 px-4 text-xs text-slate-600">
                                                {coupon.expiresAt ? new Date(coupon.expiresAt).toLocaleDateString() : '—'}
                                            </td>
                                            <td className="py-3 px-4">
                                                <button
                                                    type="button"
                                                    onClick={() => handleToggleActive(coupon)}
                                                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                                                        coupon.isActive
                                                            ? 'bg-emerald-50 text-emerald-700'
                                                            : 'bg-slate-100 text-slate-500'
                                                    }`}
                                                >
                                                    {coupon.isActive ? <ToggleRight size={14} /> : <ToggleLeft size={14} />}
                                                    {coupon.isActive ? 'Active' : 'Inactive'}
                                                </button>
                                            </td>
                                            <td className="py-3 px-4 text-right space-x-2">
                                                <button
                                                    type="button"
                                                    onClick={() => startEdit(coupon)}
                                                    className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded-md transition cursor-pointer"
                                                    title="Edit coupon"
                                                >
                                                    <Edit3 size={15} />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleDelete(coupon)}
                                                    className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-md transition cursor-pointer"
                                                    title="Delete coupon"
                                                >
                                                    <Trash2 size={15} />
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    )
}
