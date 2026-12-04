'use client'

import React, { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import {
    PackageCheck,
    RefreshCw,
    Search,
    XCircle,
    MapPin,
    Phone
} from 'lucide-react'
import Loading from '@/components/Loading'

function authHeaders() {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
    return {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
    }
}

const DELIVERY_STATUS_TABS = [
    'ALL',
    'CREATED',
    'PICKED_UP',
    'IN_TRANSIT',
    'OUT_FOR_DELIVERY',
    'DELIVERED',
    'FAILED',
    'CANCELLED',
]

export default function AdminDeliveries() {
    const [deliveries, setDeliveries] = useState([])
    const [total, setTotal] = useState(0)
    const [loading, setLoading] = useState(true)
    const [statusFilter, setStatusFilter] = useState('ALL')
    const [partnerFilter, setPartnerFilter] = useState('')
    const [appliedPartner, setAppliedPartner] = useState('')
    const [actingId, setActingId] = useState(null)

    const fetchDeliveries = async () => {
        try {
            const params = new URLSearchParams({ limit: '50' })
            if (statusFilter !== 'ALL') params.set('status', statusFilter)
            if (appliedPartner.trim()) params.set('deliveryPartnerId', appliedPartner.trim())

            const res = await fetch(`/api/admin/deliveries?${params.toString()}`, {
                headers: authHeaders(),
                cache: 'no-store',
            })
            const json = await res.json().catch(() => null)
            if (!res.ok || !json?.success) {
                throw new Error(json?.message || 'Failed to load deliveries')
            }
            setDeliveries(json.deliveries || [])
            setTotal(json.total ?? (json.deliveries || []).length)
        } catch (err) {
            toast.error(err.message || 'Failed to load deliveries')
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchDeliveries()
    }, [statusFilter, appliedPartner])

    const handleCancelDelivery = async (deliveryId) => {
        if (actingId) return
        const reason = window.prompt('Enter reason for cancelling delivery:', 'Cancelled by administrator')
        if (!reason || !reason.trim()) return

        setActingId(deliveryId)
        try {
            const res = await fetch('/api/admin/deliveries', {
                method: 'POST',
                headers: authHeaders(),
                body: JSON.stringify({ id: deliveryId, action: 'cancel', reason: reason.trim() }),
            })
            const json = await res.json().catch(() => null)
            if (!res.ok || !json?.success) {
                throw new Error(json?.message || 'Failed to cancel delivery')
            }
            setDeliveries((prev) =>
                prev.map((d) => (d.id === deliveryId ? { ...d, status: json.delivery?.status || 'CANCELLED' } : d))
            )
            toast.success('Delivery cancelled')
        } catch (err) {
            toast.error(err.message || 'Failed to cancel delivery')
        } finally {
            setActingId(null)
        }
    }

    if (loading) return <Loading />

    return (
        <div className="text-slate-600 mb-28 max-w-6xl space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl text-slate-500 flex items-center gap-2">
                        <PackageCheck className="text-indigo-600" size={24} />
                        Platform <span className="text-slate-800 font-medium">Deliveries ({total})</span>
                    </h1>
                    <p className="text-sm text-slate-400 mt-1">
                        Monitor shipments, tracking numbers, delivery partner assignments, and cancel stuck deliveries.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => { setLoading(true); fetchDeliveries() }}
                    className="self-start sm:self-auto p-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 transition flex items-center gap-2 text-xs font-semibold cursor-pointer"
                >
                    <RefreshCw size={14} /> Refresh
                </button>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <form
                    onSubmit={(e) => {
                        e.preventDefault()
                        setLoading(true)
                        setAppliedPartner(partnerFilter)
                    }}
                    className="relative max-w-md w-full flex gap-2"
                >
                    <div className="relative flex-1">
                        <input
                            type="text"
                            placeholder="Filter by Delivery Partner ID (optional)..."
                            value={partnerFilter}
                            onChange={(e) => setPartnerFilter(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-300 focus:border-slate-800 outline-none text-slate-800 text-sm bg-white"
                        />
                        <Search size={16} className="absolute left-3.5 top-2.5 text-slate-400" />
                    </div>
                    <button
                        type="submit"
                        className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold cursor-pointer"
                    >
                        Filter
                    </button>
                    {appliedPartner && (
                        <button
                            type="button"
                            onClick={() => {
                                setPartnerFilter('')
                                setAppliedPartner('')
                                setLoading(true)
                            }}
                            className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold cursor-pointer"
                        >
                            Clear
                        </button>
                    )}
                </form>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {DELIVERY_STATUS_TABS.map((st) => (
                    <button
                        key={st}
                        type="button"
                        onClick={() => { setLoading(true); setStatusFilter(st) }}
                        className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                            statusFilter === st
                                ? 'bg-slate-900 text-white shadow-xs'
                                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                    >
                        {st === 'ALL' ? 'All Deliveries' : st.replace(/_/g, ' ')}
                    </button>
                ))}
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm text-slate-600">
                        <thead className="bg-slate-50 text-slate-500 uppercase text-xs tracking-wider border-b border-slate-200">
                            <tr>
                                <th className="py-3.5 px-6">Delivery / Order</th>
                                <th className="py-3.5 px-6">Tracking &amp; Partner</th>
                                <th className="py-3.5 px-6">Destination</th>
                                <th className="py-3.5 px-6">Status</th>
                                <th className="py-3.5 px-6 text-right">Action</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {deliveries.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="py-10 text-center text-slate-400">
                                        No deliveries found.
                                    </td>
                                </tr>
                            ) : (
                                deliveries.map((d) => (
                                    <tr key={d.id} className="hover:bg-slate-50/80 transition">
                                        <td className="py-4 px-6">
                                            <p className="font-mono text-xs font-bold text-slate-800">#{d.id.slice(0, 8)}</p>
                                            <p className="text-xs text-slate-400 font-mono">Order: {d.orderId?.slice(0, 8)}</p>
                                        </td>
                                        <td className="py-4 px-6 text-xs">
                                            <p className="font-mono font-semibold text-slate-800">
                                                {d.trackingNumber || 'Pending Tracking'}
                                            </p>
                                            <p className="text-slate-400">Partner: {d.deliveryPartner}</p>
                                        </td>
                                        <td className="py-4 px-6 text-xs space-y-0.5 max-w-xs">
                                            {d.shippingAddress && (
                                                <p className="flex items-start gap-1 text-slate-600 truncate">
                                                    <MapPin size={12} className="shrink-0 mt-0.5 text-slate-400" />
                                                    <span className="truncate">{d.shippingAddress}</span>
                                                </p>
                                            )}
                                            {d.contactNumber && (
                                                <p className="flex items-center gap-1 text-slate-500">
                                                    <Phone size={12} className="text-slate-400" />
                                                    <span>{d.contactNumber}</span>
                                                </p>
                                            )}
                                        </td>
                                        <td className="py-4 px-6">
                                            <span
                                                className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                                                    d.status === 'DELIVERED'
                                                        ? 'bg-emerald-100 text-emerald-700'
                                                        : d.status === 'CANCELLED' || d.status === 'FAILED'
                                                        ? 'bg-rose-100 text-rose-700'
                                                        : 'bg-indigo-100 text-indigo-700'
                                                }`}
                                            >
                                                {d.status}
                                            </span>
                                        </td>
                                        <td className="py-4 px-6 text-right">
                                            {d.status !== 'DELIVERED' && d.status !== 'CANCELLED' && (
                                                <button
                                                    type="button"
                                                    disabled={actingId === d.id}
                                                    onClick={() => handleCancelDelivery(d.id)}
                                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition cursor-pointer"
                                                >
                                                    <XCircle size={13} /> Cancel
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    )
}
