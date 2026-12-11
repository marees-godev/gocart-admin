import { NextResponse } from 'next/server'
import { GRAPHQL_ENDPOINT } from '@/lib/apiClient'
import {
    GET_ORDER_BY_ID_QUERY,
    GET_ORDERS_BY_USER_QUERY,
    GET_STORE_ORDERS_QUERY,
    UPDATE_ORDER_STATUS_MUTATION,
    CONFIRM_ORDER_MUTATION,
} from '@/lib/graphql/order'

const ADMIN_KEY = process.env.ADMIN_KEY

function buildHeaders(request) {
    const authHeader = request.headers.get('authorization')
    return {
        'Content-Type': 'application/json',
        ...(ADMIN_KEY ? { 'X-Admin-Key': ADMIN_KEY } : {}),
        ...(authHeader ? { Authorization: authHeader } : {}),
    }
}

export async function GET(request) {
    try {
        const { searchParams } = new URL(request.url)
        const orderId = searchParams.get('orderId')
        const userId = searchParams.get('userId')
        const storeId = searchParams.get('storeId')
        const status = searchParams.get('status') || undefined
        const limit = parseInt(searchParams.get('limit') || '50', 10)
        const offset = parseInt(searchParams.get('offset') || '0', 10)

        if (!orderId && !userId && !storeId) {
            return NextResponse.json(
                { success: false, message: 'Provide userId, storeId, or orderId query parameter' },
                { status: 400 }
            )
        }

        let query = GET_ORDERS_BY_USER_QUERY
        let variables = { userId, limit, offset }
        if (orderId) {
            query = GET_ORDER_BY_ID_QUERY
            variables = { id: orderId }
        } else if (storeId) {
            query = GET_STORE_ORDERS_QUERY
            variables = { storeId, ...(status ? { status } : {}), limit, offset }
        }

        const response = await fetch(GRAPHQL_ENDPOINT, {
            method: 'POST',
            headers: buildHeaders(request),
            body: JSON.stringify({ query, variables }),
            cache: 'no-store',
        })

        const result = await response.json().catch(() => null)
        if (!response.ok || result?.errors?.length) {
            const msg = result?.errors?.map((e) => e.message).join(', ') || `Backend returned HTTP ${response.status}`
            return NextResponse.json({ success: false, message: msg }, { status: response.ok ? 400 : response.status })
        }

        if (orderId) {
            const ord = result?.data?.order
            return NextResponse.json({
                success: true,
                orders: ord ? [ord] : [],
                total: ord ? 1 : 0,
            })
        }

        if (storeId) {
            const orders = result?.data?.storeOrders?.orders || []
            const total = result?.data?.storeOrders?.total ?? orders.length
            return NextResponse.json({ success: true, orders, total })
        }

        const orders = result?.data?.orders?.orders || []
        const total = result?.data?.orders?.total ?? orders.length
        return NextResponse.json({ success: true, orders, total })
    } catch (err) {
        console.error('API Error in GET /api/admin/orders:', err)
        return NextResponse.json({ success: false, message: err.message || 'Internal Server Error' }, { status: 500 })
    }
}

export async function PATCH(request) {
    try {
        const body = await request.json().catch(() => null)
        if (!body?.id || (!body?.status && body?.action !== 'confirm')) {
            return NextResponse.json({ success: false, message: 'Order id and status (or confirm action) are required' }, { status: 400 })
        }

        const isConfirm = body.action === 'confirm'
        const query = isConfirm ? CONFIRM_ORDER_MUTATION : UPDATE_ORDER_STATUS_MUTATION
        const variables = isConfirm ? { id: body.id } : { id: body.id, status: body.status }
        const resultKey = isConfirm ? 'confirmOrder' : 'updateOrderStatus'

        const response = await fetch(GRAPHQL_ENDPOINT, {
            method: 'POST',
            headers: buildHeaders(request),
            body: JSON.stringify({ query, variables }),
            cache: 'no-store',
        })

        const result = await response.json().catch(() => null)
        if (!response.ok || result?.errors?.length) {
            const msg = result?.errors?.map((e) => e.message).join(', ') || `Backend returned HTTP ${response.status}`
            return NextResponse.json({ success: false, message: msg }, { status: response.ok ? 400 : response.status })
        }

        return NextResponse.json({
            success: true,
            order: result?.data?.[resultKey],
        })
    } catch (err) {
        console.error('API Error in PATCH /api/admin/orders:', err)
        return NextResponse.json({ success: false, message: err.message || 'Internal Server Error' }, { status: 500 })
    }
}
