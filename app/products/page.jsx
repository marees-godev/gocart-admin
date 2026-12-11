'use client'

import React, { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import {
    ShoppingBag,
    Search,
    Trash2,
    RefreshCw,
    Flag,
    AlertTriangle,
    Ban,
    EyeOff
} from 'lucide-react'
import Loading from '@/components/Loading'

function authHeaders() {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
    return {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
    }
}

const PRODUCT_STATUS_OPTIONS = [
    'PUBLISHED',
    'DRAFT',
    'PENDING_REVIEW',
    'UNPUBLISHED',
    'SUSPENDED',
    'IN_STOCK',
    'LOW_STOCK',
    'OUT_OF_STOCK',
    'DISCONTINUED',
]

const PRODUCT_FILTER_TABS = ['ALL', 'PUBLISHED', 'DRAFT', 'UNPUBLISHED', 'SUSPENDED', 'OUT_OF_STOCK']
const REPORT_STATUS_TABS = ['ALL', 'PENDING', 'REVIEWED', 'DISMISSED', 'ACTION_TAKEN']

export default function AdminProducts() {
    const [activeTab, setActiveTab] = useState('catalog') // 'catalog' | 'reports'

    // Catalog state
    const [products, setProducts] = useState([])
    const [loading, setLoading] = useState(true)
    const [searchQuery, setSearchQuery] = useState('')
    const [appliedSearch, setAppliedSearch] = useState('')
    const [statusFilter, setStatusFilter] = useState('ALL')
    const [actingId, setActingId] = useState(null)

    // Product reports state
    const [reports, setReports] = useState([])
    const [reportsLoading, setReportsLoading] = useState(false)
    const [reportStatusFilter, setReportStatusFilter] = useState('ALL')
    const [reportProductFilter, setReportProductFilter] = useState('')

    const fetchProducts = async (search = appliedSearch) => {
        try {
            const params = new URLSearchParams({ limit: '50' })
            if (statusFilter !== 'ALL') params.set('status', statusFilter)
            if (search.trim()) params.set('search', search.trim())
            const res = await fetch(`/api/admin/products?${params.toString()}`, {
                headers: authHeaders(),
                cache: 'no-store',
            })
            const json = await res.json().catch(() => null)
            if (!res.ok || !json?.success) {
                throw new Error(json?.message || 'Failed to load products')
            }
            setProducts(json.products || [])
        } catch (err) {
            toast.error(err.message || 'Failed to load products')
        } finally {
            setLoading(false)
        }
    }

    const fetchReports = async () => {
        setReportsLoading(true)
        try {
            const params = new URLSearchParams({ limit: '50' })
            if (reportStatusFilter !== 'ALL') params.set('status', reportStatusFilter)
            if (reportProductFilter.trim()) params.set('productId', reportProductFilter.trim())
            const res = await fetch(`/api/admin/product-reports?${params.toString()}`, {
                headers: authHeaders(),
                cache: 'no-store',
            })
            const json = await res.json().catch(() => null)
            if (!res.ok || !json?.success) {
                throw new Error(json?.message || 'Failed to load product reports')
            }
            setReports(json.reports || [])
        } catch (err) {
            toast.error(err.message || 'Failed to load product reports')
        } finally {
            setReportsLoading(false)
        }
    }

    useEffect(() => {
        if (typeof window !== 'undefined') {
            const tabParam = new URLSearchParams(window.location.search).get('tab')
            if (tabParam === 'reports') {
                setActiveTab('reports')
            }
        }
    }, [])

    useEffect(() => {
        fetchProducts(appliedSearch)
    }, [statusFilter, appliedSearch])

    useEffect(() => {
        fetchReports()
    }, [reportStatusFilter])

    const handleSearchSubmit = (e) => {
        e.preventDefault()
        setLoading(true)
        setAppliedSearch(searchQuery)
    }

    const handleStatusChange = async (id, nextStatus) => {
        if (actingId) return
        setActingId(id)
        try {
            const res = await fetch('/api/admin/products', {
                method: 'PATCH',
                headers: authHeaders(),
                body: JSON.stringify({ id, input: { status: nextStatus } }),
            })
            const json = await res.json().catch(() => null)
            if (!res.ok || !json?.success) {
                throw new Error(json?.message || 'Failed to update product status')
            }
            setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, status: nextStatus } : p)))
            toast.success(`Product status updated to ${nextStatus}`)
        } catch (err) {
            toast.error(err.message || 'Failed to update product')
        } finally {
            setActingId(null)
        }
    }

    const handleDelete = async (id, name) => {
        if (actingId) return
        if (!window.confirm(`Delete product "${name || id}"?`)) return
        setActingId(id)
        try {
            const res = await fetch(`/api/admin/products?id=${encodeURIComponent(id)}`, {
                method: 'DELETE',
                headers: authHeaders(),
            })
            const json = await res.json().catch(() => null)
            if (!res.ok || !json?.success) {
                throw new Error(json?.message || 'Failed to delete product')
            }
            setProducts((prev) => prev.filter((p) => p.id !== id))
            toast.success(`Product "${name || id}" deleted`)
        } catch (err) {
            toast.error(err.message || 'Failed to delete product')
        } finally {
            setActingId(null)
        }
    }

    const handleDeleteVariant = async (productId, variantId, variantName) => {
        if (actingId) return
        if (!window.confirm(`Delete variant "${variantName || variantId}"?`)) return
        setActingId(variantId)
        try {
            const res = await fetch(
                `/api/admin/products?id=${encodeURIComponent(productId)}&variantId=${encodeURIComponent(variantId)}`,
                {
                    method: 'DELETE',
                    headers: authHeaders(),
                }
            )
            const json = await res.json().catch(() => null)
            if (!res.ok || !json?.success) {
                throw new Error(json?.message || 'Failed to delete variant')
            }
            setProducts((prev) =>
                prev.map((p) =>
                    p.id === productId
                        ? { ...p, variants: (p.variants || []).filter((v) => v.id !== variantId) }
                        : p
                )
            )
            toast.success(json.message || 'Variant deleted')
        } catch (err) {
            toast.error(err.message || 'Failed to delete variant')
        } finally {
            setActingId(null)
        }
    }

    const filtered = products.filter((p) => {
        if (!searchQuery.trim() || appliedSearch === searchQuery) return true
        const q = searchQuery.toLowerCase()
        return (
            (p.name || '').toLowerCase().includes(q) ||
            (p.sku || '').toLowerCase().includes(q) ||
            (p.brand || '').toLowerCase().includes(q)
        )
    })

    if (loading && activeTab === 'catalog') return <Loading />

    return (
        <div className="text-slate-600 mb-28 max-w-6xl space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl text-slate-500 flex items-center gap-2">
                        <ShoppingBag className="text-indigo-600" size={24} />
                        Platform <span className="text-slate-800 font-medium">Products &amp; Reports</span>
                    </h1>
                    <p className="text-sm text-slate-400 mt-1">
                        Search catalog, moderate product status, and review customer/merchant product reports.
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
                        <button
                            type="button"
                            onClick={() => setActiveTab('catalog')}
                            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                                activeTab === 'catalog' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-50'
                            }`}
                        >
                            Catalog
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveTab('reports')}
                            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer ${
                                activeTab === 'reports' ? 'bg-rose-600 text-white' : 'text-slate-600 hover:bg-slate-50'
                            }`}
                        >
                            <Flag size={13} /> Product Reports {reports.length > 0 && (
                                <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${activeTab === 'reports' ? 'bg-white text-rose-600' : 'bg-rose-100 text-rose-700'}`}>
                                    {reports.length}
                                </span>
                            )}
                        </button>
                    </div>

                    <button
                        type="button"
                        onClick={() => {
                            if (activeTab === 'catalog') {
                                setLoading(true)
                                fetchProducts(appliedSearch)
                            } else {
                                fetchReports()
                            }
                        }}
                        className="p-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 transition flex items-center gap-2 text-xs font-semibold cursor-pointer"
                    >
                        <RefreshCw size={14} className={loading || reportsLoading ? 'animate-spin' : ''} /> Refresh
                    </button>
                </div>
            </div>

            {activeTab === 'catalog' ? (
                <>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <form onSubmit={handleSearchSubmit} className="relative max-w-md w-full flex gap-2">
                            <div className="relative flex-1">
                                <input
                                    type="text"
                                    placeholder="Search backend by name, brand, or SKU..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 focus:border-slate-800 outline-none text-slate-800 text-sm bg-white shadow-xs"
                                />
                                <Search size={17} className="absolute left-3.5 top-3 text-slate-400" />
                            </div>
                            <button
                                type="submit"
                                className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold transition cursor-pointer"
                            >
                                Search
                            </button>
                            {appliedSearch && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSearchQuery('')
                                        setAppliedSearch('')
                                        setLoading(true)
                                    }}
                                    className="px-3 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition cursor-pointer"
                                >
                                    Clear
                                </button>
                            )}
                        </form>

                        <div className="flex items-center gap-2 overflow-x-auto pb-1">
                            {PRODUCT_FILTER_TABS.map((st) => (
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
                                    {st === 'ALL' ? 'All Status' : st.replace(/_/g, ' ')}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm text-slate-600">
                                <thead className="bg-slate-50 text-slate-500 uppercase text-xs tracking-wider border-b border-slate-200">
                                    <tr>
                                        <th className="py-3.5 px-6">Product</th>
                                        <th className="py-3.5 px-6">SKU / Brand</th>
                                        <th className="py-3.5 px-6 text-center">Price</th>
                                        <th className="py-3.5 px-6">Status</th>
                                        <th className="py-3.5 px-6 text-right">Action</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {filtered.length === 0 ? (
                                        <tr>
                                            <td colSpan={5} className="py-10 text-center text-slate-400">
                                                No products found.
                                            </td>
                                        </tr>
                                    ) : (
                                        filtered.map((p) => (
                                            <tr key={p.id} className="hover:bg-slate-50/80 transition">
                                                <td className="py-4 px-6">
                                                    <div className="flex items-center gap-3">
                                                        {p.imageUrl && (
                                                            <img src={p.imageUrl} alt={p.name} className="w-10 h-10 rounded-lg object-cover border border-slate-200" />
                                                        )}
                                                        <div>
                                                            <p className="font-semibold text-slate-900">{p.name}</p>
                                                            <div className="flex items-center gap-2 text-xs text-slate-400 font-mono">
                                                                <span>Store: {p.storeId?.slice(0, 8)}</span>
                                                                {p.isExchangeEligible && (
                                                                    <span className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 font-sans font-semibold text-[10px]">
                                                                        Exchange Eligible
                                                                    </span>
                                                                )}
                                                            </div>
                                                            {Array.isArray(p.variants) && p.variants.length > 0 && (
                                                                <div className="flex flex-wrap gap-1 mt-1.5">
                                                                    {p.variants.map((v) => (
                                                                        <span
                                                                            key={v.id}
                                                                            className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-700"
                                                                        >
                                                                            {v.name} (Stock: {v.stock})
                                                                            <button
                                                                                type="button"
                                                                                disabled={actingId === v.id}
                                                                                onClick={() => handleDeleteVariant(p.id, v.id, v.name)}
                                                                                className="text-rose-500 hover:text-rose-700 font-bold ml-0.5 cursor-pointer"
                                                                                title="Delete variant"
                                                                            >
                                                                                ×
                                                                            </button>
                                                                        </span>
                                                                    ))}
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="py-4 px-6">
                                                    <p className="font-mono text-xs text-slate-600">{p.sku}</p>
                                                    {p.brand && <p className="text-xs text-slate-400">{p.brand}</p>}
                                                </td>
                                                <td className="py-4 px-6 text-center font-bold text-slate-900">
                                                    ${Number(p.price || 0).toFixed(2)}
                                                </td>
                                                <td className="py-4 px-6">
                                                    <select
                                                        value={p.status}
                                                        disabled={actingId === p.id}
                                                        onChange={(e) => handleStatusChange(p.id, e.target.value)}
                                                        className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 outline-none"
                                                    >
                                                        {!PRODUCT_STATUS_OPTIONS.includes(p.status) && (
                                                            <option value={p.status}>{p.status}</option>
                                                        )}
                                                        {PRODUCT_STATUS_OPTIONS.map((st) => (
                                                            <option key={st} value={st}>{st}</option>
                                                        ))}
                                                    </select>
                                                </td>
                                                <td className="py-4 px-6 text-right">
                                                    <button
                                                        type="button"
                                                        disabled={actingId === p.id}
                                                        onClick={() => handleDelete(p.id, p.name)}
                                                        className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition cursor-pointer"
                                                        title="Delete Product"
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
                </>
            ) : (
                <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <form
                            onSubmit={(e) => {
                                e.preventDefault()
                                fetchReports()
                            }}
                            className="flex gap-2 max-w-md w-full"
                        >
                            <input
                                type="text"
                                placeholder="Filter by Product UUID (optional)..."
                                value={reportProductFilter}
                                onChange={(e) => setReportProductFilter(e.target.value)}
                                className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 focus:border-slate-800 outline-none text-xs bg-white"
                            />
                            <button
                                type="submit"
                                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold cursor-pointer"
                            >
                                Filter
                            </button>
                        </form>

                        <div className="flex items-center gap-2 overflow-x-auto pb-1">
                            {REPORT_STATUS_TABS.map((st) => (
                                <button
                                    key={st}
                                    type="button"
                                    onClick={() => setReportStatusFilter(st)}
                                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                                        reportStatusFilter === st
                                            ? 'bg-rose-600 text-white shadow-xs'
                                            : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                                    }`}
                                >
                                    {st === 'ALL' ? 'All Reports' : st.replace(/_/g, ' ')}
                                </button>
                            ))}
                        </div>
                    </div>

                    {reportsLoading ? (
                        <Loading />
                    ) : reports.length === 0 ? (
                        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
                            <h2 className="text-lg font-bold text-slate-900">No Product Reports Found</h2>
                            <p className="text-sm text-slate-500 mt-1">
                                No product reports match the selected filters.
                            </p>
                        </div>
                    ) : (
                        <div className="flex flex-col gap-3">
                            {reports.map((rep) => {
                                const matchedProduct = products.find((p) => p.id === rep.productId)
                                return (
                                <div key={rep.id} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
                                    <div className="space-y-1.5">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
                                                <AlertTriangle size={12} /> {rep.reason.replace(/_/g, ' ')}
                                            </span>
                                            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
                                                {rep.status}
                                            </span>
                                            <span className="text-xs text-slate-400 font-mono">
                                                Report #{rep.id.slice(0, 8)}
                                            </span>
                                        </div>
                                        {matchedProduct && (
                                            <div className="flex items-center gap-2.5 pt-1">
                                                {matchedProduct.imageUrl && (
                                                    <img src={matchedProduct.imageUrl} alt={matchedProduct.name} className="w-8 h-8 rounded-lg object-cover border border-slate-200" />
                                                )}
                                                <div className="text-xs">
                                                    <span className="font-bold text-slate-900">{matchedProduct.name}</span>
                                                    <span className="text-slate-400 ml-2">({matchedProduct.status}) • ${Number(matchedProduct.price || 0).toFixed(2)}</span>
                                                </div>
                                            </div>
                                        )}
                                        <p className="text-sm text-slate-800">
                                            {rep.description || <span className="italic text-slate-400">No description provided</span>}
                                        </p>
                                        <p className="text-xs text-slate-400 font-mono">
                                            Product: {rep.productId} • Reporter: {rep.reporterId}
                                        </p>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                                        <button
                                            type="button"
                                            disabled={actingId === rep.productId}
                                            onClick={() => handleStatusChange(rep.productId, 'SUSPENDED')}
                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-semibold transition cursor-pointer"
                                        >
                                            <Ban size={13} /> Suspend Product
                                        </button>
                                        <button
                                            type="button"
                                            disabled={actingId === rep.productId}
                                            onClick={() => handleStatusChange(rep.productId, 'UNPUBLISHED')}
                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition cursor-pointer"
                                        >
                                            <EyeOff size={13} /> Unpublish
                                        </button>
                                        <button
                                            type="button"
                                            disabled={actingId === rep.productId}
                                            onClick={() => handleDelete(rep.productId, matchedProduct?.name || rep.productId.slice(0, 8))}
                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition cursor-pointer"
                                        >
                                            <Trash2 size={13} /> Delete Product
                                        </button>
                                    </div>
                                </div>
                                )
                            })}
                        </div>
                    )}
                </div>
            )}
        </div>
    )
}
