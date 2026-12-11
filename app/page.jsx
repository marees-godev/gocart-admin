'use client'

import Loading from "@/components/Loading"
import OrdersAreaChart from "@/components/OrdersAreaChart"
import { CircleDollarSignIcon, ShoppingBasketIcon, StoreIcon, TagsIcon, RefreshCw } from "lucide-react"
import { useEffect, useState } from "react"
import toast from "react-hot-toast"
import { graphqlRequest } from "@/lib/apiClient"
import { GET_ADMIN_DASHBOARD_QUERY } from "@/lib/graphql/dashboard"

function authHeaders() {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
    return token ? { Authorization: `Bearer ${token}` } : {}
}

export default function AdminDashboard() {
    const currency = process.env.NEXT_PUBLIC_CURRENCY_SYMBOL || '₹'

    const [loading, setLoading] = useState(true)
    const [refreshing, setRefreshing] = useState(false)
    const [selectedStoreId, setSelectedStoreId] = useState('ALL')
    const [storeAnalytics, setStoreAnalytics] = useState(null)
    const [loadingStoreAnalytics, setLoadingStoreAnalytics] = useState(false)

    const [dashboardData, setDashboardData] = useState({
        products: 0,
        revenue: '0.00',
        orders: 0,
        stores: 0,
        allOrders: [],
        ordersByStatus: [],
        topProducts: [],
        topCategories: [],
        rawStores: [],
        popularProducts: [],
    })

    const activeOrders = selectedStoreId !== 'ALL' && storeAnalytics ? storeAnalytics.totalOrders : dashboardData.orders
    const activeRevenue = selectedStoreId !== 'ALL' && storeAnalytics
        ? Number(storeAnalytics.totalRevenue || 0).toFixed(2)
        : dashboardData.revenue
    const activeProducts = selectedStoreId !== 'ALL' && storeAnalytics ? storeAnalytics.totalProducts : dashboardData.products
    const activeAllOrders = selectedStoreId !== 'ALL' && storeAnalytics
        ? (storeAnalytics.salesTrends || []).map((pt) => ({ createdAt: pt.date, total: pt.revenue, orders: pt.orders }))
        : dashboardData.allOrders
    const activeStatusCounts = selectedStoreId !== 'ALL' && storeAnalytics
        ? (storeAnalytics.ordersByStatus || [])
        : dashboardData.ordersByStatus
    const activeTopProducts = selectedStoreId !== 'ALL' && storeAnalytics
        ? (storeAnalytics.topProducts || [])
        : dashboardData.topProducts
    const activeTopCategories = selectedStoreId !== 'ALL' && storeAnalytics
        ? (storeAnalytics.topCategories || [])
        : dashboardData.topCategories

    const dashboardCardsData = [
        { title: selectedStoreId === 'ALL' ? 'Total Products' : 'Store Products', value: activeProducts, icon: ShoppingBasketIcon },
        { title: selectedStoreId === 'ALL' ? 'Platform Revenue' : 'Store Revenue', value: currency + activeRevenue, icon: CircleDollarSignIcon },
        { title: selectedStoreId === 'ALL' ? 'Total Orders' : 'Store Orders', value: activeOrders, icon: TagsIcon },
        { title: 'Total Stores', value: dashboardData.stores, icon: StoreIcon },
    ]

    const fetchDashboardData = async (isManualRefresh = false) => {
        if (isManualRefresh) {
            setRefreshing(true)
        } else {
            setLoading(true)
        }

        try {
            let beData = null
            let apiError = null

            try {
                const res = await fetch('/api/admin/dashboard', {
                    cache: 'no-store',
                    headers: authHeaders(),
                })
                const json = await res.json().catch(() => null)
                if (res.ok && json?.success && json?.data) {
                    beData = json.data
                } else if (json?.message) {
                    apiError = json.message
                }
            } catch (apiErr) {
                apiError = apiErr.message
            }

            if (!beData) {
                try {
                    const gqlData = await graphqlRequest(GET_ADMIN_DASHBOARD_QUERY, { limit: 100 })
                    if (gqlData) {
                        beData = {
                            products: gqlData.products?.total ?? gqlData.products?.products?.length ?? 0,
                            stores: gqlData.stores?.total ?? gqlData.stores?.stores?.length ?? 0,
                            orders: 0,
                            revenue: 0,
                            allOrders: [],
                            ordersByStatus: [],
                            topProducts: [],
                            topCategories: [],
                            rawStores: gqlData.stores?.stores || [],
                            popularProducts: gqlData.popularProducts?.products || [],
                        }
                    }
                } catch (gqlErr) {
                    apiError = gqlErr.message || apiError
                }
            }

            if (!beData) {
                throw new Error(apiError || 'Failed to load dashboard metrics from backend')
            }

            setDashboardData({
                products: Number(beData.products || 0),
                stores: Number(beData.stores || 0),
                orders: Number(beData.orders || 0),
                revenue: Number(beData.revenue || 0).toFixed(2),
                allOrders: Array.isArray(beData.allOrders) ? beData.allOrders : [],
                ordersByStatus: Array.isArray(beData.ordersByStatus) ? beData.ordersByStatus : [],
                topProducts: Array.isArray(beData.topProducts) ? beData.topProducts : [],
                topCategories: Array.isArray(beData.topCategories) ? beData.topCategories : [],
                rawStores: Array.isArray(beData.rawStores) ? beData.rawStores : [],
                popularProducts: Array.isArray(beData.popularProducts) ? beData.popularProducts : [],
            })
        } catch (error) {
            console.error('Error fetching admin dashboard data:', error)
            toast.error(error.message || 'Failed to fetch dashboard data')
        } finally {
            setLoading(false)
            setRefreshing(false)
        }
    }

    const handleStoreAnalyticsChange = async (storeId) => {
        setSelectedStoreId(storeId)
        if (storeId === 'ALL') {
            setStoreAnalytics(null)
            return
        }
        setLoadingStoreAnalytics(true)
        try {
            const res = await fetch(`/api/admin/analytics?storeId=${encodeURIComponent(storeId)}`, {
                cache: 'no-store',
                headers: authHeaders(),
            })
            const json = await res.json().catch(() => null)
            if (!res.ok || !json?.success) {
                throw new Error(json?.message || 'Failed to load store analytics')
            }
            setStoreAnalytics(json.analytics)
        } catch (err) {
            toast.error(err.message || 'Failed to load store analytics')
            setStoreAnalytics(null)
        } finally {
            setLoadingStoreAnalytics(false)
        }
    }

    useEffect(() => {
        fetchDashboardData()
    }, [])

    if (loading) return <Loading />

    return (
        <div className="text-slate-500 mb-20 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl">Admin <span className="text-slate-800 font-medium">Dashboard</span></h1>
                    <p className="text-xs text-slate-400 mt-1">Live marketplace overview, store analytics, and catalog insights</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <select
                        value={selectedStoreId}
                        onChange={(e) => handleStoreAnalyticsChange(e.target.value)}
                        className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-700 outline-none"
                    >
                        <option value="ALL">All Stores (Aggregated)</option>
                        {dashboardData.rawStores.map((st) => (
                            <option key={st.id} value={st.id}>{st.name}</option>
                        ))}
                    </select>
                    <button
                        onClick={() => {
                            fetchDashboardData(true)
                            if (selectedStoreId !== 'ALL') handleStoreAnalyticsChange(selectedStoreId)
                        }}
                        disabled={refreshing || loadingStoreAnalytics}
                        className="flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 hover:text-slate-800 transition shadow-xs disabled:opacity-60 cursor-pointer"
                        title="Refresh dashboard metrics"
                    >
                        <RefreshCw size={14} className={refreshing || loadingStoreAnalytics ? "animate-spin text-indigo-600" : ""} />
                        <span>{refreshing ? "Refreshing..." : "Refresh"}</span>
                    </button>
                </div>
            </div>

            {/* Cards */}
            <div className="flex flex-wrap gap-5">
                {dashboardCardsData.map((card, index) => (
                    <div key={index} className="flex items-center gap-10 border border-slate-200 p-3 px-6 rounded-lg bg-white shadow-xs hover:border-slate-300 transition">
                        <div className="flex flex-col gap-3 text-xs">
                            <p>{card.title}</p>
                            <b className="text-2xl font-medium text-slate-700">{card.value}</b>
                        </div>
                        <card.icon size={50} className="w-11 h-11 p-2.5 text-slate-400 bg-slate-100 rounded-full" />
                    </div>
                ))}
            </div>

            {/* Area Chart */}
            <OrdersAreaChart allOrders={activeAllOrders} />

            {/* Orders by Status & Top Categories / Products */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
                    <h2 className="text-sm font-bold text-slate-800 mb-3">Orders by Status</h2>
                    {activeStatusCounts.length === 0 ? (
                        <p className="text-xs text-slate-400">No order status breakdown available yet.</p>
                    ) : (
                        <div className="space-y-2">
                            {activeStatusCounts.map((item) => (
                                <div key={item.status} className="flex items-center justify-between text-xs p-2.5 rounded-lg bg-slate-50">
                                    <span className="font-semibold text-slate-700">{item.status}</span>
                                    <span className="font-bold text-indigo-600">{item.count}</span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
                    <h2 className="text-sm font-bold text-slate-800 mb-3">Top Selling Products</h2>
                    {activeTopProducts.length === 0 ? (
                        <p className="text-xs text-slate-400">No sales data yet.</p>
                    ) : (
                        <div className="space-y-2">
                            {activeTopProducts.map((p) => (
                                <div key={p.productId} className="flex items-center justify-between text-xs p-2.5 rounded-lg bg-slate-50">
                                    <div className="truncate pr-2">
                                        <p className="font-semibold text-slate-800 truncate">{p.productName}</p>
                                        <p className="text-[11px] text-slate-400">{p.totalQuantity} sold</p>
                                    </div>
                                    <span className="font-bold text-emerald-700 shrink-0">{currency}{Number(p.totalRevenue || 0).toFixed(2)}</span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
                    <h2 className="text-sm font-bold text-slate-800 mb-3">Top Categories</h2>
                    {activeTopCategories.length === 0 ? (
                        <p className="text-xs text-slate-400">No category sales data yet.</p>
                    ) : (
                        <div className="space-y-2">
                            {activeTopCategories.map((c) => (
                                <div key={c.categoryId} className="flex items-center justify-between text-xs p-2.5 rounded-lg bg-slate-50">
                                    <div className="truncate pr-2">
                                        <p className="font-semibold text-slate-800 truncate">{c.categoryName}</p>
                                        <p className="text-[11px] text-slate-400">{c.totalQuantity} units</p>
                                    </div>
                                    <span className="font-bold text-indigo-700 shrink-0">{currency}{Number(c.totalRevenue || 0).toFixed(2)}</span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Popular Products (30-day personalization trend) */}
            {dashboardData.popularProducts && dashboardData.popularProducts.length > 0 && (
                <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
                    <h2 className="text-sm font-bold text-slate-800 mb-3">
                        Popular Products (30-Day Activity Score)
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {dashboardData.popularProducts.map((item, idx) => (
                            <div key={item.productId || idx} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                                <span className="font-mono text-slate-700 truncate">#{idx + 1} • {item.productId}</span>
                                <span className="font-bold text-indigo-600 shrink-0 ml-2">Score: {Number(item.popularityScore || 0).toFixed(1)}</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    )
}
