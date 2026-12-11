import { NextResponse } from 'next/server'
import { executeAdminGraphQL } from '@/lib/serverAdminClient'
import {
    GET_MY_WAREHOUSES_QUERY,
    GET_STORE_WAREHOUSES_QUERY,
    CREATE_WAREHOUSE_MUTATION,
    UPDATE_WAREHOUSE_MUTATION,
    DELETE_WAREHOUSE_MUTATION,
} from '@/lib/graphql/inventory'

export async function GET(request) {
    try {
        const { searchParams } = new URL(request.url)
        const storeId = searchParams.get('storeId') || undefined
        const deliveryPartnerId = searchParams.get('deliveryPartnerId') || undefined

        if (!storeId && !deliveryPartnerId) {
            return NextResponse.json(
                { success: false, message: 'Provide storeId or deliveryPartnerId to list warehouses' },
                { status: 400 }
            )
        }

        const query = storeId && !deliveryPartnerId ? GET_STORE_WAREHOUSES_QUERY : GET_MY_WAREHOUSES_QUERY
        const variables = storeId && !deliveryPartnerId
            ? { storeId }
            : {
                ...(deliveryPartnerId ? { deliveryPartnerId } : {}),
                ...(storeId ? { storeId } : {}),
            }

        const res = await executeAdminGraphQL(request, query, variables)
        if (!res.ok) {
            return NextResponse.json({ success: false, message: res.message }, { status: res.status })
        }

        const warehouses = (storeId && !deliveryPartnerId
            ? res.data?.storeWarehouses
            : res.data?.myWarehouses) || []

        return NextResponse.json({ success: true, warehouses })
    } catch (err) {
        console.error('API Error in GET /api/admin/warehouses:', err)
        return NextResponse.json({ success: false, message: err.message || 'Internal Server Error' }, { status: 500 })
    }
}

export async function POST(request) {
    try {
        const body = await request.json().catch(() => null)
        if (!body?.name || !body?.code || !body?.street || !body?.city || !body?.state || !body?.postalCode) {
            return NextResponse.json(
                { success: false, message: 'name, code, street, city, state, and postalCode are required' },
                { status: 400 }
            )
        }

        const input = {
            ...(body.storeId ? { storeId: body.storeId } : {}),
            ...(body.deliveryPartnerId ? { deliveryPartnerId: body.deliveryPartnerId } : {}),
            name: String(body.name).trim(),
            code: String(body.code).trim().toUpperCase(),
            street: String(body.street).trim(),
            city: String(body.city).trim(),
            state: String(body.state).trim(),
            postalCode: String(body.postalCode).trim(),
            isActive: body.isActive !== undefined ? Boolean(body.isActive) : true,
        }

        const res = await executeAdminGraphQL(request, CREATE_WAREHOUSE_MUTATION, { input })
        if (!res.ok) {
            return NextResponse.json({ success: false, message: res.message }, { status: res.status })
        }

        return NextResponse.json({ success: true, warehouse: res.data?.createWarehouse })
    } catch (err) {
        console.error('API Error in POST /api/admin/warehouses:', err)
        return NextResponse.json({ success: false, message: err.message || 'Internal Server Error' }, { status: 500 })
    }
}

export async function PATCH(request) {
    try {
        const body = await request.json().catch(() => null)
        if (!body?.id) {
            return NextResponse.json({ success: false, message: 'Warehouse id is required' }, { status: 400 })
        }

        const input = {
            id: body.id,
            ...(body.storeId ? { storeId: body.storeId } : {}),
            ...(body.deliveryPartnerId ? { deliveryPartnerId: body.deliveryPartnerId } : {}),
            ...(body.name !== undefined ? { name: String(body.name).trim() } : {}),
            ...(body.code !== undefined ? { code: String(body.code).trim().toUpperCase() } : {}),
            ...(body.street !== undefined ? { street: String(body.street).trim() } : {}),
            ...(body.city !== undefined ? { city: String(body.city).trim() } : {}),
            ...(body.state !== undefined ? { state: String(body.state).trim() } : {}),
            ...(body.postalCode !== undefined ? { postalCode: String(body.postalCode).trim() } : {}),
            ...(body.isActive !== undefined ? { isActive: Boolean(body.isActive) } : {}),
        }

        const res = await executeAdminGraphQL(request, UPDATE_WAREHOUSE_MUTATION, { input })
        if (!res.ok) {
            return NextResponse.json({ success: false, message: res.message }, { status: res.status })
        }

        return NextResponse.json({ success: true, warehouse: res.data?.updateWarehouse })
    } catch (err) {
        console.error('API Error in PATCH /api/admin/warehouses:', err)
        return NextResponse.json({ success: false, message: err.message || 'Internal Server Error' }, { status: 500 })
    }
}

export async function DELETE(request) {
    try {
        const { searchParams } = new URL(request.url)
        const id = searchParams.get('id')
        const storeId = searchParams.get('storeId') || undefined
        const deliveryPartnerId = searchParams.get('deliveryPartnerId') || undefined

        if (!id) {
            return NextResponse.json({ success: false, message: 'Warehouse id is required' }, { status: 400 })
        }

        const res = await executeAdminGraphQL(request, DELETE_WAREHOUSE_MUTATION, {
            id,
            ...(storeId ? { storeId } : {}),
            ...(deliveryPartnerId ? { deliveryPartnerId } : {}),
        })

        if (!res.ok) {
            return NextResponse.json({ success: false, message: res.message }, { status: res.status })
        }

        return NextResponse.json({ success: true, result: res.data?.deleteWarehouse })
    } catch (err) {
        console.error('API Error in DELETE /api/admin/warehouses:', err)
        return NextResponse.json({ success: false, message: err.message || 'Internal Server Error' }, { status: 500 })
    }
}
