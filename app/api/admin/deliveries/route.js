import { NextResponse } from 'next/server'
import { GRAPHQL_ENDPOINT } from '@/lib/apiClient'
import {
    GET_DELIVERIES_QUERY,
    GET_DELIVERY_BY_ORDER_QUERY,
    CANCEL_DELIVERY_MUTATION,
} from '@/lib/graphql/delivery'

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
        const status = searchParams.get('status') || undefined
        const deliveryPartnerId = searchParams.get('deliveryPartnerId') || undefined
        const limit = parseInt(searchParams.get('limit') || '50', 10)
        const offset = parseInt(searchParams.get('offset') || '0', 10)

        if (orderId) {
            const response = await fetch(GRAPHQL_ENDPOINT, {
                method: 'POST',
                headers: buildHeaders(request),
                body: JSON.stringify({
                    query: GET_DELIVERY_BY_ORDER_QUERY,
                    variables: { orderId },
                }),
                cache: 'no-store',
            })

            const result = await response.json().catch(() => null)
            if (!response.ok || result?.errors?.length) {
                const msg = result?.errors?.map((e) => e.message).join(', ') || `Backend returned HTTP ${response.status}`
                return NextResponse.json({ success: false, message: msg }, { status: response.ok ? 400 : response.status })
            }

            return NextResponse.json({
                success: true,
                delivery: result?.data?.deliveryByOrder || null,
            })
        }

        const response = await fetch(GRAPHQL_ENDPOINT, {
            method: 'POST',
            headers: buildHeaders(request),
            body: JSON.stringify({
                query: GET_DELIVERIES_QUERY,
                variables: {
                    limit,
                    offset,
                    ...(status ? { status } : {}),
                    ...(deliveryPartnerId ? { deliveryPartnerId } : {}),
                },
            }),
            cache: 'no-store',
        })

        const result = await response.json().catch(() => null)
        if (!response.ok || result?.errors?.length) {
            const msg = result?.errors?.map((e) => e.message).join(', ') || `Backend returned HTTP ${response.status}`
            return NextResponse.json({ success: false, message: msg }, { status: response.ok ? 400 : response.status })
        }

        const deliveries = result?.data?.deliveries?.deliveries || []
        const total = result?.data?.deliveries?.total ?? deliveries.length

        return NextResponse.json({ success: true, deliveries, total })
    } catch (err) {
        console.error('API Error in GET /api/admin/deliveries:', err)
        return NextResponse.json({ success: false, message: err.message || 'Internal Server Error' }, { status: 500 })
    }
}

export async function POST(request) {
    try {
        const body = await request.json().catch(() => null)
        const { id, action, reason } = body || {}

        if (!id || action !== 'cancel') {
            return NextResponse.json({ success: false, message: 'id and action=cancel are required' }, { status: 400 })
        }

        const response = await fetch(GRAPHQL_ENDPOINT, {
            method: 'POST',
            headers: buildHeaders(request),
            body: JSON.stringify({
                query: CANCEL_DELIVERY_MUTATION,
                variables: { id, ...(reason ? { reason } : {}) },
            }),
            cache: 'no-store',
        })

        const result = await response.json().catch(() => null)
        if (!response.ok || result?.errors?.length) {
            const msg = result?.errors?.map((e) => e.message).join(', ') || `Backend returned HTTP ${response.status}`
            return NextResponse.json({ success: false, message: msg }, { status: response.ok ? 400 : response.status })
        }

        return NextResponse.json({
            success: true,
            delivery: result?.data?.cancelDelivery,
        })
    } catch (err) {
        console.error('API Error in POST /api/admin/deliveries:', err)
        return NextResponse.json({ success: false, message: err.message || 'Internal Server Error' }, { status: 500 })
    }
}
