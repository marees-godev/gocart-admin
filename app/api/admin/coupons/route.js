import { NextResponse } from 'next/server'
import { executeAdminGraphQL } from '@/lib/serverAdminClient'
import {
    GET_STORE_COUPONS_QUERY,
    CREATE_COUPON_MUTATION,
    UPDATE_COUPON_MUTATION,
    DELETE_COUPON_MUTATION,
} from '@/lib/graphql/store'

export async function GET(request) {
    try {
        const { searchParams } = new URL(request.url)
        const storeId = searchParams.get('storeId')
        if (!storeId) {
            return NextResponse.json({ success: false, message: 'storeId query parameter is required' }, { status: 400 })
        }

        const activeOnly = searchParams.get('activeOnly') === 'true'
        const limit = parseInt(searchParams.get('limit') || '50', 10)
        const offset = parseInt(searchParams.get('offset') || '0', 10)

        const res = await executeAdminGraphQL(request, GET_STORE_COUPONS_QUERY, {
            storeId,
            activeOnly,
            limit,
            offset,
        })

        if (!res.ok) {
            return NextResponse.json({ success: false, message: res.message }, { status: res.status })
        }

        const coupons = res.data?.storeCoupons?.coupons || []
        const total = res.data?.storeCoupons?.total ?? coupons.length
        return NextResponse.json({ success: true, coupons, total })
    } catch (err) {
        console.error('API Error in GET /api/admin/coupons:', err)
        return NextResponse.json({ success: false, message: err.message || 'Internal Server Error' }, { status: 500 })
    }
}

export async function POST(request) {
    try {
        const body = await request.json().catch(() => null)
        if (!body?.storeId || !body?.code || !body?.discountType || body?.discountValue === undefined || !body?.expiresAt) {
            return NextResponse.json(
                { success: false, message: 'storeId, code, discountType, discountValue, and expiresAt are required' },
                { status: 400 }
            )
        }

        const input = {
            storeId: body.storeId,
            code: String(body.code).trim().toUpperCase(),
            discountType: body.discountType,
            discountValue: Number(body.discountValue),
            expiresAt: body.expiresAt,
            ...(body.description ? { description: String(body.description).trim() } : {}),
            ...(body.minOrderAmount !== undefined && body.minOrderAmount !== '' ? { minOrderAmount: Number(body.minOrderAmount) } : {}),
            ...(body.maxDiscountAmount !== undefined && body.maxDiscountAmount !== '' ? { maxDiscountAmount: Number(body.maxDiscountAmount) } : {}),
            ...(body.usageLimit !== undefined && body.usageLimit !== '' ? { usageLimit: parseInt(body.usageLimit, 10) } : {}),
            ...(body.startsAt ? { startsAt: body.startsAt } : {}),
            isActive: body.isActive !== undefined ? Boolean(body.isActive) : true,
        }

        const res = await executeAdminGraphQL(request, CREATE_COUPON_MUTATION, { input })
        if (!res.ok) {
            return NextResponse.json({ success: false, message: res.message }, { status: res.status })
        }

        return NextResponse.json({ success: true, coupon: res.data?.createCoupon })
    } catch (err) {
        console.error('API Error in POST /api/admin/coupons:', err)
        return NextResponse.json({ success: false, message: err.message || 'Internal Server Error' }, { status: 500 })
    }
}

export async function PATCH(request) {
    try {
        const body = await request.json().catch(() => null)
        if (!body?.id) {
            return NextResponse.json({ success: false, message: 'Coupon id is required' }, { status: 400 })
        }

        const input = {
            id: body.id,
            ...(body.storeId ? { storeId: body.storeId } : {}),
            ...(body.code !== undefined ? { code: String(body.code).trim().toUpperCase() } : {}),
            ...(body.description !== undefined ? { description: String(body.description).trim() } : {}),
            ...(body.discountType !== undefined ? { discountType: body.discountType } : {}),
            ...(body.discountValue !== undefined ? { discountValue: Number(body.discountValue) } : {}),
            ...(body.minOrderAmount !== undefined && body.minOrderAmount !== '' ? { minOrderAmount: Number(body.minOrderAmount) } : {}),
            ...(body.maxDiscountAmount !== undefined && body.maxDiscountAmount !== '' ? { maxDiscountAmount: Number(body.maxDiscountAmount) } : {}),
            ...(body.usageLimit !== undefined && body.usageLimit !== '' ? { usageLimit: parseInt(body.usageLimit, 10) } : {}),
            ...(body.startsAt ? { startsAt: body.startsAt } : {}),
            ...(body.expiresAt ? { expiresAt: body.expiresAt } : {}),
            ...(body.isActive !== undefined ? { isActive: Boolean(body.isActive) } : {}),
        }

        const res = await executeAdminGraphQL(request, UPDATE_COUPON_MUTATION, { input })
        if (!res.ok) {
            return NextResponse.json({ success: false, message: res.message }, { status: res.status })
        }

        return NextResponse.json({ success: true, coupon: res.data?.updateCoupon })
    } catch (err) {
        console.error('API Error in PATCH /api/admin/coupons:', err)
        return NextResponse.json({ success: false, message: err.message || 'Internal Server Error' }, { status: 500 })
    }
}

export async function DELETE(request) {
    try {
        const { searchParams } = new URL(request.url)
        const id = searchParams.get('id')
        const storeId = searchParams.get('storeId') || undefined

        if (!id) {
            return NextResponse.json({ success: false, message: 'Coupon id is required' }, { status: 400 })
        }

        const res = await executeAdminGraphQL(request, DELETE_COUPON_MUTATION, {
            id,
            ...(storeId ? { storeId } : {}),
        })

        if (!res.ok) {
            return NextResponse.json({ success: false, message: res.message }, { status: res.status })
        }

        return NextResponse.json({ success: true, result: res.data?.deleteCoupon })
    } catch (err) {
        console.error('API Error in DELETE /api/admin/coupons:', err)
        return NextResponse.json({ success: false, message: err.message || 'Internal Server Error' }, { status: 500 })
    }
}
