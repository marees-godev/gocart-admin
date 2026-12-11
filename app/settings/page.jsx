'use client'

import React, { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import {
    Settings,
    Percent,
    DollarSign,
    Shield,
    Globe,
    Save,
    AlertTriangle,
    CreditCard,
    Bell,
    CheckCircle2
} from 'lucide-react'

function authHeaders() {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
    return {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
    }
}

const NOTIFICATION_CATEGORIES = ['ORDERS', 'DELIVERIES', 'RETURNS', 'ACCOUNT']
const NOTIFICATION_CHANNELS = ['IN_APP', 'EMAIL', 'PUSH']

export default function AdminPlatformSettings() {
    const [settings, setSettings] = useState({
        platformName: 'GoCart Multi-Vendor Marketplace',
        supportEmail: 'support@gocart.com',
        commissionRate: '8.5', // 8.5% platform fee
        currencySymbol: '$',
        currencyCode: 'USD',
        stripeEnabled: true,
        paypalEnabled: true,
        codEnabled: true,
        maintenanceMode: false,
        sellerApprovalRequired: true,
        minWithdrawalAmount: '50'
    })

    const [preferences, setPreferences] = useState([])
    const [prefsLoading, setPrefsLoading] = useState(true)
    const [updatingPref, setUpdatingPref] = useState(null)

    useEffect(() => {
        const loadPrefs = async () => {
            try {
                const res = await fetch('/api/admin/notifications?mode=preferences', {
                    headers: authHeaders(),
                    cache: 'no-store',
                })
                const json = await res.json().catch(() => null)
                if (res.ok && json?.success && Array.isArray(json.preferences)) {
                    setPreferences(json.preferences)
                }
            } catch {
                // ignore if not signed in with user JWT
            } finally {
                setPrefsLoading(false)
            }
        }
        loadPrefs()
    }, [])

    const isPrefEnabled = (channel, category) => {
        const found = preferences.find((p) => p.channel === channel && p.category === category)
        return found ? found.isEnabled : true
    }

    const handleTogglePref = async (channel, category) => {
        const key = `${channel}:${category}`
        if (updatingPref) return
        const nextVal = !isPrefEnabled(channel, category)
        setUpdatingPref(key)
        try {
            const res = await fetch('/api/admin/notifications', {
                method: 'POST',
                headers: authHeaders(),
                body: JSON.stringify({ action: 'update_preference', channel, category, isEnabled: nextVal }),
            })
            const json = await res.json().catch(() => null)
            if (!res.ok || !json?.success) {
                throw new Error(json?.message || 'Failed to update notification preference')
            }
            setPreferences((prev) => {
                const idx = prev.findIndex((p) => p.channel === channel && p.category === category)
                if (idx >= 0) {
                    const copy = [...prev]
                    copy[idx] = { channel, category, isEnabled: nextVal }
                    return copy
                }
                return [...prev, { channel, category, isEnabled: nextVal }]
            })
            toast.success(`${category} (${channel}) ${nextVal ? 'enabled' : 'disabled'}`)
        } catch (err) {
            toast.error(err.message || 'Failed to update preference')
        } finally {
            setUpdatingPref(null)
        }
    }

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target
        setSettings((prev) => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value
        }))
    }

    useEffect(() => {
        if (typeof window !== 'undefined') {
            try {
                const saved = localStorage.getItem('gocart_admin_ui_settings')
                if (saved) {
                    setSettings((prev) => ({ ...prev, ...JSON.parse(saved) }))
                }
            } catch {
                // ignore malformed storage
            }
        }
    }, [])

    const handleSubmit = (e) => {
        e.preventDefault()
        if (typeof window !== 'undefined') {
            localStorage.setItem('gocart_admin_ui_settings', JSON.stringify(settings))
        }
        toast.success('Local admin preferences saved (notification preferences sync directly with backend)')
    }

    return (
        <div className="text-slate-600 mb-28 max-w-5xl space-y-8">
            
            {/* Page Header */}
            <div>
                <h1 className="text-2xl text-slate-500">
                    Platform <span className="text-slate-800 font-medium">Settings</span>
                </h1>
                <p className="text-sm text-slate-400 mt-1">
                    Configure global marketplace economics, commission structures, and platform operations.
                </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
                
                {/* 1. Marketplace Economics & Fees */}
                <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-5">
                    <div className="border-b border-slate-100 pb-3">
                        <h3 className="font-bold text-slate-800 text-base">Marketplace Commission & Currency</h3>
                        <p className="text-xs text-slate-400">Manage transaction fees deducted from merchant payouts.</p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                                Platform Commission Fee (%)
                            </label>
                            <div className="relative">
                                <input
                                    type="number"
                                    step="0.1"
                                    name="commissionRate"
                                    value={settings.commissionRate}
                                    onChange={handleChange}
                                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 focus:border-slate-800 outline-none text-slate-800 text-sm"
                                />
                                <Percent size={16} className="absolute left-3.5 top-3 text-slate-400" />
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                                Currency Symbol
                            </label>
                            <div className="relative">
                                <input
                                    type="text"
                                    name="currencySymbol"
                                    value={settings.currencySymbol}
                                    onChange={handleChange}
                                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 focus:border-slate-800 outline-none text-slate-800 text-sm"
                                />
                                <DollarSign size={16} className="absolute left-3.5 top-3 text-slate-400" />
                            </div>
                        </div>
                    </div>
                </div>

                {/* 2. Merchant Onboarding Policies */}
                <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-5">
                    <div className="border-b border-slate-100 pb-3">
                        <h3 className="font-bold text-slate-800 text-base">Merchant & Store Approval Policies</h3>
                        <p className="text-xs text-slate-400">Control seller onboarding requirements.</p>
                    </div>

                    <div className="flex items-center justify-between p-4 rounded-xl border border-slate-100 bg-slate-50/50">
                        <div>
                            <h4 className="text-sm font-semibold text-slate-800">Manual Admin Store Approval</h4>
                            <p className="text-xs text-slate-500">Require an administrator to review and verify new stores before they go live.</p>
                        </div>
                        <button
                            type="button"
                            onClick={() => setSettings((prev) => ({ ...prev, sellerApprovalRequired: !prev.sellerApprovalRequired }))}
                            className={`w-12 h-6 flex items-center rounded-full p-1 cursor-pointer transition-colors ${
                                settings.sellerApprovalRequired ? 'bg-green-600' : 'bg-slate-300'
                            }`}
                        >
                            <div
                                className={`bg-white w-4 h-4 rounded-full shadow transform transition-transform ${
                                    settings.sellerApprovalRequired ? 'translate-x-6' : 'translate-x-0'
                                }`}
                            />
                        </button>
                    </div>
                </div>

                {/* 3. Global Maintenance Mode */}
                <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-5">
                    <div className="border-b border-slate-100 pb-3">
                        <h3 className="font-bold text-slate-800 text-base flex items-center gap-2">
                            <AlertTriangle size={18} className="text-amber-500" /> Maintenance & System Control
                        </h3>
                        <p className="text-xs text-slate-400">Emergency mode for platform-wide updates.</p>
                    </div>

                    <div className="flex items-center justify-between p-4 rounded-xl border border-amber-200 bg-amber-50/30">
                        <div>
                            <h4 className="text-sm font-semibold text-slate-800">Platform Maintenance Mode</h4>
                            <p className="text-xs text-slate-500">Temporarily show maintenance screen to all non-admin visitors.</p>
                        </div>
                        <button
                            type="button"
                            onClick={() => setSettings((prev) => ({ ...prev, maintenanceMode: !prev.maintenanceMode }))}
                            className={`w-12 h-6 flex items-center rounded-full p-1 cursor-pointer transition-colors ${
                                settings.maintenanceMode ? 'bg-amber-600' : 'bg-slate-300'
                            }`}
                        >
                            <div
                                className={`bg-white w-4 h-4 rounded-full shadow transform transition-transform ${
                                    settings.maintenanceMode ? 'translate-x-6' : 'translate-x-0'
                                }`}
                            />
                        </button>
                    </div>
                </div>

                {/* 4. Category-Based Notification Preferences */}
                <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-5">
                    <div className="border-b border-slate-100 pb-3">
                        <h3 className="font-bold text-slate-800 text-base flex items-center gap-2">
                            <Bell size={18} className="text-indigo-600" /> Admin Notification Preferences
                        </h3>
                        <p className="text-xs text-slate-400">
                            Configure category-based alert channels for your administrator account.
                        </p>
                    </div>

                    {prefsLoading ? (
                        <p className="text-xs text-slate-400">Loading preferences...</p>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs">
                                <thead>
                                    <tr className="border-b border-slate-100 text-slate-500 uppercase">
                                        <th className="py-2 pr-4">Category</th>
                                        {NOTIFICATION_CHANNELS.map((ch) => (
                                            <th key={ch} className="py-2 px-4 text-center">{ch.replace('_', ' ')}</th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {NOTIFICATION_CATEGORIES.map((cat) => (
                                        <tr key={cat}>
                                            <td className="py-3 pr-4 font-semibold text-slate-700">{cat}</td>
                                            {NOTIFICATION_CHANNELS.map((ch) => {
                                                const enabled = isPrefEnabled(ch, cat)
                                                const key = `${ch}:${cat}`
                                                return (
                                                    <td key={ch} className="py-3 px-4 text-center">
                                                        <button
                                                            type="button"
                                                            disabled={updatingPref === key}
                                                            onClick={() => handleTogglePref(ch, cat)}
                                                            className={`px-3 py-1 rounded-full text-[11px] font-semibold transition cursor-pointer ${
                                                                enabled
                                                                    ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'
                                                                    : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                                                            }`}
                                                        >
                                                            {enabled ? 'Enabled' : 'Muted'}
                                                        </button>
                                                    </td>
                                                )
                                            })}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>

                {/* Save Button */}
                <div className="flex justify-end">
                    <button
                        type="submit"
                        className="inline-flex items-center gap-2 px-8 py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-sm font-medium shadow-md transition"
                    >
                        <Save size={16} /> Save Platform Settings
                    </button>
                </div>
            </form>
        </div>
    )
}
