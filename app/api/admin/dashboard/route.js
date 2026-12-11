import { NextResponse } from 'next/server'
import { GRAPHQL_ENDPOINT } from '@/lib/apiClient'
import { GET_ADMIN_DASHBOARD_QUERY } from '@/lib/graphql/dashboard'
import { GET_STORE_ANALYTICS_QUERY } from '@/lib/graphql/store'

const ADMIN_KEY = process.env.ADMIN_KEY

export async function GET(request) {
    try {
        const authHeader = request.headers.get('authorization')

        const headers = {
            'Content-Type': 'application/json',
            ...(ADMIN_KEY ? { 'X-Admin-Key': ADMIN_KEY } : {}),
            ...(authHeader ? { Authorization: authHeader } : {}),
        }

        const controller = new AbortController()
        const timeoutId = setTimeout(() => controller.abort(), 12000)

        const response = await fetch(GRAPHQL_ENDPOINT, {
            method: 'POST',
            headers,
            body: JSON.stringify({
                query: GET_ADMIN_DASHBOARD_QUERY,
                variables: { limit: 100 }
            }),
            cache: 'no-store',
            signal: controller.signal
        }).catch((err) => {
            clearTimeout(timeoutId)
            throw err
        })
        clearTimeout(timeoutId)

        if (!response.ok) {
            return NextResponse.json({
                success: false,
                message: `Backend returned HTTP ${response.status}`,
                data: null
            }, { status: 200 })
        }

        const result = await response.json().catch(() => null)

        if (result?.errors && result.errors.length > 0 && !result.data) {
            return NextResponse.json({
                success: false,
                message: result.errors.map(e => e.message).join(', '),
                data: null
            }, { status: 200 })
        }

        const productsData = result?.data?.products
        const storesData = result?.data?.stores
        const popularProductsData = result?.data?.popularProducts

        const productsCount = (productsData?.total !== undefined && productsData?.total !== null)
            ? productsData.total
            : (Array.isArray(productsData?.products) ? productsData.products.length : 0)

        const rawStores = storesData?.stores || []
        const storesCount = (storesData?.total !== undefined && storesData?.total !== null)
            ? storesData.total
            : rawStores.length

        // Aggregate real storeAnalytics across up to 10 stores in parallel
        const targetStores = rawStores.slice(0, 10)
        const analyticsResults = await Promise.allSettled(
            targetStores.map(async (st) => {
                const aRes = await fetch(GRAPHQL_ENDPOINT, {
                    method: 'POST',
                    headers,
                    body: JSON.stringify({
                        query: GET_STORE_ANALYTICS_QUERY,
                        variables: { storeId: st.id },
                    }),
                    cache: 'no-store',
                })
                const aJson = await aRes.json().catch(() => null)
                if (!aRes.ok || aJson?.errors?.length || !aJson?.data?.storeAnalytics) return null
                return { storeId: st.id, storeName: st.name, analytics: aJson.data.storeAnalytics }
            })
        )

        const storeAnalyticsList = analyticsResults
            .filter((r) => r.status === 'fulfilled' && r.value)
            .map((r) => r.value)

        let totalOrders = 0
        let totalRevenue = 0
        const trendMap = new Map()
        const statusMap = new Map()
        const topProductsMap = new Map()
        const topCategoriesMap = new Map()

        for (const item of storeAnalyticsList) {
            const a = item.analytics
            totalOrders += Number(a.totalOrders || 0)
            totalRevenue += Number(a.totalRevenue || 0)

            for (const pt of a.salesTrends || []) {
                const prev = trendMap.get(pt.date) || { date: pt.date, orders: 0, revenue: 0 }
                prev.orders += Number(pt.orders || 0)
                prev.revenue += Number(pt.revenue || 0)
                trendMap.set(pt.date, prev)
            }
            for (const os of a.ordersByStatus || []) {
                statusMap.set(os.status, (statusMap.get(os.status) || 0) + Number(os.count || 0))
            }
            for (const tp of a.topProducts || []) {
                const prev = topProductsMap.get(tp.productId) || { ...tp, totalQuantity: 0, totalRevenue: 0 }
                prev.totalQuantity += Number(tp.totalQuantity || 0)
                prev.totalRevenue += Number(tp.totalRevenue || 0)
                topProductsMap.set(tp.productId, prev)
            }
            for (const tc of a.topCategories || []) {
                const prev = topCategoriesMap.get(tc.categoryId) || { ...tc, totalQuantity: 0, totalRevenue: 0 }
                prev.totalQuantity += Number(tc.totalQuantity || 0)
                prev.totalRevenue += Number(tc.totalRevenue || 0)
                topCategoriesMap.set(tc.categoryId, prev)
            }
        }

        const salesTrends = Array.from(trendMap.values()).sort((a, b) => a.date.localeCompare(b.date))
        const allOrders = salesTrends.map((pt) => ({
            createdAt: pt.date,
            total: pt.revenue,
            orders: pt.orders,
        }))

        return NextResponse.json({
            success: true,
            data: {
                products: productsCount,
                stores: storesCount,
                orders: totalOrders,
                revenue: Number(totalRevenue.toFixed(2)),
                allOrders,
                salesTrends,
                ordersByStatus: Array.from(statusMap.entries()).map(([status, count]) => ({ status, count })),
                topProducts: Array.from(topProductsMap.values()).sort((a, b) => b.totalRevenue - a.totalRevenue).slice(0, 8),
                topCategories: Array.from(topCategoriesMap.values()).sort((a, b) => b.totalRevenue - a.totalRevenue).slice(0, 8),
                rawProducts: productsData?.products || [],
                rawStores,
                popularProducts: popularProductsData?.products || [],
            }
        })
    } catch (err) {
        console.error('API Error in GET /api/admin/dashboard:', err)
        // Return 200 with null data so client falls back gracefully to default static values
        return NextResponse.json({
            success: false,
            message: err.message || 'Failed to fetch dashboard data from backend',
            data: null
        }, { status: 200 })
    }
}
