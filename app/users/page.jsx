'use client'

import React, { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import {
    Users,
    Search,
    Shield,
    Store,
    CheckCircle2,
    Ban,
    RefreshCw,
    MessageSquare,
    X,
    UserCheck
} from 'lucide-react'

const fallbackUsers = [
    {
        id: 'usr_1',
        name: 'Alex Morgan',
        email: 'alex.morgan@example.com',
        role: 'USER',
        ordersCount: 12,
        spent: '$1,240.50',
        status: 'ACTIVE',
        joinedAt: '2024-01-15'
    },
    {
        id: 'usr_2',
        name: 'Sarah Jenkins',
        email: 'sarah.j@happyshop.com',
        role: 'SELLER',
        storeName: 'Happy Shop',
        ordersCount: 142,
        spent: '$18,920.00',
        status: 'ACTIVE',
        joinedAt: '2023-11-20'
    },
    {
        id: 'usr_3',
        name: 'David Miller',
        email: 'david.m@example.com',
        role: 'USER',
        ordersCount: 3,
        spent: '$210.00',
        status: 'BANNED',
        joinedAt: '2024-05-10'
    },
    {
        id: 'usr_4',
        name: 'GoCart Administrator',
        email: 'admin@gocart.com',
        role: 'ADMIN',
        ordersCount: 0,
        spent: '$0.00',
        status: 'ACTIVE',
        joinedAt: '2023-01-01'
    }
]

function mapMerchantToRow(m) {
    const fullName = [m.firstName, m.lastName].filter(Boolean).join(' ').trim()
    const status = m.status === 'APPROVED' ? 'ACTIVE' : m.status === 'SUSPENDED' ? 'BANNED' : (m.status || 'PENDING')
    return {
        id: m.id,
        name: fullName || m.businessName || 'Merchant',
        email: m.businessEmail || '-',
        role: 'SELLER',
        storeName: m.businessName || '-',
        ordersCount: 0,
        spent: '-',
        status,
        rawStatus: m.status,
        joinedAt: m.createdAt ? String(m.createdAt).slice(0, 10) : '-',
        isBackend: true,
    }
}

export default function AdminUsers() {
    const [searchQuery, setSearchQuery] = useState('')
    const [selectedRole, setSelectedRole] = useState('ALL')
    const [selectedStatus, setSelectedStatus] = useState('ALL')
    const [lifecycleFilter, setLifecycleFilter] = useState('ALL')
    const [reactivatedOnly, setReactivatedOnly] = useState(false)
    const [usersList, setUsersList] = useState([])
    const [loading, setLoading] = useState(true)
    const [updatingId, setUpdatingId] = useState(null)

    // User lookup by ID
    const [lookupUserId, setLookupUserId] = useState('')
    const [lookupUserResult, setLookupUserResult] = useState(null)
    const [lookupAddresses, setLookupAddresses] = useState([])
    const [lookingUpUser, setLookingUpUser] = useState(false)

    // Merchant Appeals modal
    const [appealsModal, setAppealsModal] = useState({ open: false, merchant: null, appeals: [], loading: false })

    const fetchMerchants = async () => {
        try {
            const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
            const params = new URLSearchParams({ limit: '50' })
            if (lifecycleFilter !== 'ALL') params.set('lifecycleStatus', lifecycleFilter)
            if (reactivatedOnly) params.set('reactivatedOnly', 'true')
            const res = await fetch(`/api/admin/users?${params.toString()}`, {
                cache: 'no-store',
                headers: token ? { Authorization: `Bearer ${token}` } : {},
            })
            const json = await res.json().catch(() => null)
            if (res.ok && json?.success && Array.isArray(json.merchants)) {
                const mapped = json.merchants.map(mapMerchantToRow)
                setUsersList(mapped)
            } else {
                throw new Error(json?.message || 'Failed to load merchants')
            }
        } catch (err) {
            toast.error(err.message || 'Failed to load merchants')
            setUsersList([])
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchMerchants()
    }, [lifecycleFilter, reactivatedOnly])

    const handleUserLookup = async (e) => {
        e.preventDefault()
        if (!lookupUserId.trim()) return
        setLookingUpUser(true)
        setLookupUserResult(null)
        setLookupAddresses([])
        try {
            const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
            const res = await fetch(`/api/admin/users?userId=${encodeURIComponent(lookupUserId.trim())}`, {
                cache: 'no-store',
                headers: token ? { Authorization: `Bearer ${token}` } : {},
            })
            const json = await res.json().catch(() => null)
            if (!res.ok || !json?.success || !json?.user) {
                throw new Error(json?.message || 'User not found')
            }
            setLookupUserResult(json.user)
            setLookupAddresses(Array.isArray(json.addresses) ? json.addresses : [])
            toast.success('User profile loaded')
        } catch (err) {
            toast.error(err.message || 'User lookup failed')
        } finally {
            setLookingUpUser(false)
        }
    }

    const openMerchantAppeals = async (user) => {
        setAppealsModal({ open: true, merchant: user, appeals: [], loading: true })
        try {
            const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
            const res = await fetch(`/api/admin/users?appealsFor=${encodeURIComponent(user.id)}`, {
                cache: 'no-store',
                headers: token ? { Authorization: `Bearer ${token}` } : {},
            })
            const json = await res.json().catch(() => null)
            if (!res.ok || !json?.success) throw new Error(json?.message || 'Failed to load appeals')
            setAppealsModal({ open: true, merchant: user, appeals: json.appeals || [], loading: false })
        } catch (err) {
            toast.error(err.message || 'Failed to load merchant appeals')
            setAppealsModal({ open: true, merchant: user, appeals: [], loading: false })
        }
    }

    const filteredUsers = usersList.filter((user) => {
        const matchesSearch =
            (user.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
            (user.email || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
            (user.storeName || '').toLowerCase().includes(searchQuery.toLowerCase())
        const matchesRole = selectedRole === 'ALL' || user.role === selectedRole
        const matchesStatus = selectedStatus === 'ALL' || (user.rawStatus || user.status) === selectedStatus
        return matchesSearch && matchesRole && matchesStatus
    })

    const updateMerchantStatus = async (user, nextBackendStatus, rejectionReason = '') => {
        if (updatingId) return
        setUpdatingId(user.id)
        try {
            const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
            const res = await fetch('/api/admin/users', {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    ...(token ? { Authorization: `Bearer ${token}` } : {}),
                },
                body: JSON.stringify({
                    id: user.id,
                    status: nextBackendStatus,
                    ...(rejectionReason ? { rejectionReason } : {}),
                }),
            })
            const json = await res.json().catch(() => null)
            if (!res.ok || !json?.success) {
                throw new Error(json?.message || 'Failed to update merchant status')
            }

            const mappedStatus = nextBackendStatus === 'APPROVED' ? 'ACTIVE' : nextBackendStatus === 'SUSPENDED' ? 'BANNED' : nextBackendStatus
            setUsersList((prev) =>
                prev.map((u) =>
                    u.id === user.id
                        ? { ...u, status: mappedStatus, rawStatus: nextBackendStatus }
                        : u
                )
            )
            toast.success(`Merchant "${user.name}" updated to ${nextBackendStatus}`)
        } catch (err) {
            toast.error(err.message || 'Failed to update status')
        } finally {
            setUpdatingId(null)
        }
    }

    const toggleUserStatus = async (user) => {
        if (updatingId) return
        const nextIsActive = user.status !== 'ACTIVE'

        if (!user.isBackend) {
            setUsersList((prev) =>
                prev.map((u) =>
                    u.id === user.id
                        ? { ...u, status: nextIsActive ? 'ACTIVE' : 'BANNED' }
                        : u
                )
            )
            return
        }

        const nextBackendStatus = nextIsActive ? 'APPROVED' : 'SUSPENDED'
        setUpdatingId(user.id)

        try {
            const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
            const res = await fetch('/api/admin/users', {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    ...(token ? { Authorization: `Bearer ${token}` } : {}),
                },
                body: JSON.stringify({
                    id: user.id,
                    status: nextBackendStatus,
                    ...(nextBackendStatus === 'SUSPENDED' ? { rejectionReason: 'Suspended by administrator' } : {}),
                }),
            })
            const json = await res.json().catch(() => null)
            if (!res.ok || !json?.success) {
                throw new Error(json?.message || 'Failed to update merchant status')
            }

            setUsersList((prev) =>
                prev.map((u) =>
                    u.id === user.id
                        ? { ...u, status: nextIsActive ? 'ACTIVE' : 'BANNED', rawStatus: nextBackendStatus }
                        : u
                )
            )
            toast.success(`Merchant "${user.name}" ${nextIsActive ? 'reactivated' : 'suspended'}`)
        } catch (err) {
            toast.error(err.message || 'Failed to update status')
        } finally {
            setUpdatingId(null)
        }
    }

    return (
        <div className="text-slate-600 mb-28 max-w-6xl space-y-8">
            {/* Page Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl text-slate-500">
                        Platform <span className="text-slate-800 font-medium">Users & Merchants</span>
                    </h1>
                    <p className="text-sm text-slate-400 mt-1">
                        Manage buyer accounts, merchant permissions, and platform administrators.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => { setLoading(true); fetchMerchants() }}
                    className="self-start sm:self-auto p-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 transition flex items-center gap-2 text-xs font-semibold cursor-pointer"
                >
                    <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
                </button>
            </div>

            {/* User ID Lookup */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
                <form onSubmit={handleUserLookup} className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
                    <div className="relative flex-1">
                        <input
                            type="text"
                            value={lookupUserId}
                            onChange={(e) => setLookupUserId(e.target.value)}
                            placeholder="Lookup any customer/user by User UUID..."
                            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-300 focus:border-slate-800 outline-none text-sm text-slate-800"
                        />
                        <UserCheck size={16} className="absolute left-3.5 top-2.5 text-slate-400" />
                    </div>
                    <button
                        type="submit"
                        disabled={lookingUpUser}
                        className="px-4 py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white rounded-xl text-xs font-semibold transition cursor-pointer"
                    >
                        {lookingUpUser ? 'Looking up...' : 'Lookup User'}
                    </button>
                </form>
                {lookupUserResult && (
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <p className="font-bold text-slate-900">
                                    {[lookupUserResult.firstName, lookupUserResult.lastName].filter(Boolean).join(' ') || lookupUserResult.username || lookupUserResult.email}
                                </p>
                                <p className="text-slate-500">
                                    Email: {lookupUserResult.email} • Phone: {lookupUserResult.phone || '-'} • Role: <strong>{lookupUserResult.role}</strong> • Status: <strong>{lookupUserResult.status}</strong>
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => { setLookupUserResult(null); setLookupAddresses([]) }}
                                className="text-slate-400 hover:text-slate-700 cursor-pointer"
                            >
                                <X size={16} />
                            </button>
                        </div>
                        {lookupAddresses.length > 0 && (
                            <div className="pt-2 border-t border-slate-200/80">
                                <p className="font-semibold text-slate-700 mb-1.5">Saved Addresses ({lookupAddresses.length})</p>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    {lookupAddresses.map((addr) => (
                                        <div key={addr.id} className="p-2.5 rounded-lg bg-white border border-slate-200 text-[11px] text-slate-600">
                                            <p className="font-semibold text-slate-800">
                                                {addr.fullName || 'Recipient'} {addr.label ? `(${addr.label})` : ''} {addr.isDefault && <span className="text-indigo-600">• Default</span>}
                                            </p>
                                            <p>{addr.addressLine}, {addr.city}, {addr.state} - {addr.postalCode}</p>
                                            <p className="text-slate-400">{addr.country} • {addr.phoneNumber}</p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Filters & Search Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="relative max-w-md w-full">
                    <input
                        type="text"
                        placeholder="Search by name, store, or email..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 focus:border-slate-800 outline-none text-slate-800 text-sm bg-white shadow-xs"
                    />
                    <Search size={17} className="absolute left-3.5 top-3 text-slate-400" />
                </div>

                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                    {['ALL', 'USER', 'SELLER', 'ADMIN'].map((role) => (
                        <button
                            key={role}
                            type="button"
                            onClick={() => setSelectedRole(role)}
                            className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                                selectedRole === role
                                    ? 'bg-slate-900 text-white shadow-xs'
                                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                            }`}
                        >
                            {role === 'ALL' ? 'All Roles' : role === 'USER' ? 'Buyers' : role === 'SELLER' ? 'Merchants' : 'Admins'}
                        </button>
                    ))}
                </div>
            </div>

            {/* Status & Lifecycle Filter Pills */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                    {['ALL', 'PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED'].map((st) => (
                        <button
                            key={st}
                            type="button"
                            onClick={() => setSelectedStatus(st)}
                            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                                selectedStatus === st
                                    ? 'bg-indigo-600 text-white shadow-xs'
                                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                            }`}
                        >
                            {st === 'ALL' ? 'All Statuses' : st}
                        </button>
                    ))}
                </div>

                <div className="flex items-center gap-2 text-xs">
                    <select
                        value={lifecycleFilter}
                        onChange={(e) => { setLoading(true); setLifecycleFilter(e.target.value) }}
                        className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white font-semibold text-slate-700 outline-none"
                    >
                        <option value="ALL">All Lifecycles</option>
                        <option value="ACTIVE">ACTIVE</option>
                        <option value="INACTIVE">INACTIVE</option>
                        <option value="PENDING_REVIEW">PENDING_REVIEW</option>
                        <option value="SUSPENDED">SUSPENDED</option>
                        <option value="TERMINATED">TERMINATED</option>
                    </select>
                    <label className="flex items-center gap-1.5 font-semibold text-slate-600 cursor-pointer bg-white border border-slate-200 px-3 py-1.5 rounded-xl">
                        <input
                            type="checkbox"
                            checked={reactivatedOnly}
                            onChange={(e) => { setLoading(true); setReactivatedOnly(e.target.checked) }}
                            className="rounded border-slate-300 text-indigo-600"
                        />
                        Reactivated Only
                    </label>
                </div>
            </div>

            {/* Users Table */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm text-slate-600">
                        <thead className="bg-slate-50 text-slate-500 uppercase text-xs tracking-wider border-b border-slate-200">
                            <tr>
                                <th className="py-3.5 px-6">User / Account</th>
                                <th className="py-3.5 px-6">System Role</th>
                                <th className="py-3.5 px-6 text-center">Orders / Store</th>
                                <th className="py-3.5 px-6">Account Status</th>
                                <th className="py-3.5 px-6">Join Date</th>
                                <th className="py-3.5 px-6 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {filteredUsers.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="py-10 text-center text-slate-400">
                                        No users found matching the filter criteria.
                                    </td>
                                </tr>
                            ) : (
                                filteredUsers.map((user) => (
                                    <tr key={user.id} className="hover:bg-slate-50/80 transition">
                                        <td className="py-4 px-6">
                                            <div className="flex items-center gap-3">
                                                <div className="w-9 h-9 rounded-full bg-slate-900 text-white font-bold text-xs flex items-center justify-center shrink-0">
                                                    {user.name.slice(0, 2).toUpperCase()}
                                                </div>
                                                <div>
                                                    <p className="font-semibold text-slate-900">{user.name}</p>
                                                    <p className="text-xs text-slate-400">{user.email}</p>
                                                </div>
                                            </div>
                                        </td>

                                        <td className="py-4 px-6">
                                            {user.role === 'ADMIN' && (
                                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-purple-100 text-purple-700 border border-purple-200">
                                                    <Shield size={12} /> Admin
                                                </span>
                                            )}
                                            {user.role === 'SELLER' && (
                                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700 border border-emerald-200">
                                                    <Store size={12} /> Merchant
                                                </span>
                                            )}
                                            {user.role === 'USER' && (
                                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                                                    <Users size={12} /> Customer
                                                </span>
                                            )}
                                        </td>

                                        <td className="py-4 px-6 text-center">
                                            {user.role === 'SELLER' ? (
                                                <span className="font-medium text-slate-800 text-xs">
                                                    {user.storeName}
                                                </span>
                                            ) : (
                                                <span className="text-xs text-slate-500">
                                                    {user.ordersCount} orders ({user.spent})
                                                </span>
                                            )}
                                        </td>

                                        <td className="py-4 px-6">
                                            <span
                                                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                                    user.status === 'ACTIVE'
                                                        ? 'bg-green-50 text-green-700 border border-green-200'
                                                        : 'bg-red-50 text-red-700 border border-red-200'
                                                }`}
                                            >
                                                {user.status === 'ACTIVE' ? (
                                                    <CheckCircle2 size={12} />
                                                ) : (
                                                    <Ban size={12} />
                                                )}
                                                {user.status}
                                            </span>
                                        </td>

                                        <td className="py-4 px-6 text-xs text-slate-400">
                                            {user.joinedAt}
                                        </td>

                                        <td className="py-4 px-6 text-right">
                                            {user.role !== 'ADMIN' && (
                                                <div className="inline-flex items-center gap-2">
                                                    {user.isBackend && (user.rawStatus === 'PENDING' || user.rawStatus === 'REJECTED') && (
                                                        <button
                                                            type="button"
                                                            disabled={updatingId === user.id}
                                                            onClick={() => updateMerchantStatus(user, 'APPROVED')}
                                                            className="px-3 py-1.5 rounded-lg text-xs font-medium bg-emerald-600 text-white hover:bg-emerald-700 transition disabled:opacity-50"
                                                        >
                                                            Approve
                                                        </button>
                                                    )}
                                                    {user.isBackend && user.rawStatus === 'PENDING' && (
                                                        <button
                                                            type="button"
                                                            disabled={updatingId === user.id}
                                                            onClick={() => {
                                                                const reason = window.prompt(`Reject merchant "${user.name}"? Enter reason:`, 'Incomplete KYC / business details')
                                                                if (reason && reason.trim()) {
                                                                    updateMerchantStatus(user, 'REJECTED', reason.trim())
                                                                }
                                                            }}
                                                            className="px-3 py-1.5 rounded-lg text-xs font-medium bg-red-50 text-red-600 hover:bg-red-100 transition disabled:opacity-50"
                                                        >
                                                            Reject
                                                        </button>
                                                    )}
                                                    {user.isBackend && (
                                                        <button
                                                            type="button"
                                                            onClick={() => openMerchantAppeals(user)}
                                                            className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition inline-flex items-center gap-1 cursor-pointer"
                                                        >
                                                            <MessageSquare size={12} /> Appeals
                                                        </button>
                                                    )}
                                                    {(!user.isBackend || user.rawStatus === 'APPROVED' || user.rawStatus === 'SUSPENDED') && (
                                                        <button
                                                            type="button"
                                                            disabled={updatingId === user.id}
                                                            onClick={() => toggleUserStatus(user)}
                                                            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition disabled:opacity-50 ${
                                                                user.status === 'ACTIVE'
                                                                    ? 'bg-red-50 text-red-600 hover:bg-red-100'
                                                                    : 'bg-green-50 text-green-700 hover:bg-green-100'
                                                            }`}
                                                        >
                                                            {user.status === 'ACTIVE' ? 'Suspend' : 'Reactivate'}
                                                        </button>
                                                    )}
                                                </div>
                                            )}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {appealsModal.open && (
                <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
                    <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 max-h-[85vh] overflow-y-auto">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                            <h3 className="font-bold text-slate-900">Merchant Appeals: {appealsModal.merchant?.name}</h3>
                            <button type="button" onClick={() => setAppealsModal({ open: false, merchant: null, appeals: [], loading: false })} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                                <X size={18} />
                            </button>
                        </div>
                        {appealsModal.loading ? (
                            <p className="text-xs text-slate-400 py-4 text-center">Loading appeals...</p>
                        ) : appealsModal.appeals.length === 0 ? (
                            <p className="text-xs text-slate-400 py-4 text-center">No appeals submitted by this merchant.</p>
                        ) : (
                            <div className="space-y-3">
                                {appealsModal.appeals.map((a) => (
                                    <div key={a.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                                        <div className="flex items-center justify-between">
                                            <span className="font-bold text-indigo-700">{a.status}</span>
                                            <span className="text-slate-400">{a.createdAt ? new Date(a.createdAt).toLocaleDateString() : ''}</span>
                                        </div>
                                        <p className="text-slate-800">{a.reason}</p>
                                        {a.adminComment && <p className="text-slate-500">Admin Note: {a.adminComment}</p>}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    )
}
