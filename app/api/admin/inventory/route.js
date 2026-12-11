import { NextResponse } from 'next/server'
import { executeAdminGraphQL } from '@/lib/serverAdminClient'
import {
    GET_INVENTORY_QUERY,
    CREATE_INVENTORY_MUTATION,
    UPDATE_STOCK_MUTATION,
    RESTOCK_INVENTORY_MUTATION,
} from '@/lib/graphql/inventory'

export async function GET(request) {
    try {
        const { searchParams } = new URL(request.url)
        const productId = searchParams.get('productId') || undefined
        const variantId = searchParams.get('variantId') || undefined
        const inventoryId = searchParams.get('inventoryId') || undefined
        const warehouseId = searchParams.get('warehouseId') || undefined

        if (!productId && !inventoryId) {
            return NextResponse.json(
                { success: false, message: 'productId or inventoryId is required' },
                { status: 400 }
            )
        }

        const res = await executeAdminGraphQL(request, GET_INVENTORY_QUERY, {
            ...(productId ? { productId } : {}),
            ...(variantId ? { variantId } : {}),
            ...(inventoryId ? { inventoryId } : {}),
            ...(warehouseId ? { warehouseId } : {}),
        })

        if (!res.ok) {
            return NextResponse.json({ success: false, message: res.message }, { status: res.status })
        }

        return NextResponse.json({ success: true, inventory: res.data?.inventory || null })
    } catch (err) {
        console.error('API Error in GET /api/admin/inventory:', err)
        return NextResponse.json({ success: false, message: err.message || 'Internal Server Error' }, { status: 500 })
    }
}

export async function POST(request) {
    try {
        const body = await request.json().catch(() => null)
        const action = body?.action || 'create'

        if (action === 'restock') {
            if ((!body?.inventoryId && !body?.productId) || body?.quantity === undefined) {
                return NextResponse.json(
                    { success: false, message: 'inventoryId (or productId) and quantity are required for restock' },
                    { status: 400 }
                )
            }
            const input = {
                ...(body.inventoryId ? { inventoryId: body.inventoryId } : {}),
                ...(body.productId ? { productId: body.productId } : {}),
                ...(body.variantId ? { variantId: body.variantId } : {}),
                quantity: parseInt(body.quantity, 10),
                ...(body.notes ? { notes: String(body.notes).trim() } : {}),
                ...(body.referenceId ? { referenceId: String(body.referenceId).trim() } : {}),
            }

            const res = await executeAdminGraphQL(request, RESTOCK_INVENTORY_MUTATION, { input })
            if (!res.ok) {
                return NextResponse.json({ success: false, message: res.message }, { status: res.status })
            }

            return NextResponse.json({
                success: true,
                payload: res.data?.restockInventory,
                inventory: res.data?.restockInventory?.inventory || null,
            })
        }

        if (!body?.productId || body?.initialQuantity === undefined) {
            return NextResponse.json(
                { success: false, message: 'productId and initialQuantity are required' },
                { status: 400 }
            )
        }

        const input = {
            ...(body.warehouseId ? { warehouseId: body.warehouseId } : {}),
            productId: body.productId,
            ...(body.variantId ? { variantId: body.variantId } : {}),
            ...(body.sku ? { sku: String(body.sku).trim() } : {}),
            initialQuantity: parseInt(body.initialQuantity, 10),
            ...(body.lowStockThreshold !== undefined && body.lowStockThreshold !== ''
                ? { lowStockThreshold: parseInt(body.lowStockThreshold, 10) }
                : {}),
        }

        const res = await executeAdminGraphQL(request, CREATE_INVENTORY_MUTATION, { input })
        if (!res.ok) {
            return NextResponse.json({ success: false, message: res.message }, { status: res.status })
        }

        return NextResponse.json({ success: true, inventory: res.data?.createInventory })
    } catch (err) {
        console.error('API Error in POST /api/admin/inventory:', err)
        return NextResponse.json({ success: false, message: err.message || 'Internal Server Error' }, { status: 500 })
    }
}

export async function PATCH(request) {
    try {
        const body = await request.json().catch(() => null)
        if ((!body?.inventoryId && !body?.productId) || body?.quantity === undefined) {
            return NextResponse.json(
                { success: false, message: 'inventoryId (or productId) and quantity are required' },
                { status: 400 }
            )
        }

        const res = await executeAdminGraphQL(request, UPDATE_STOCK_MUTATION, {
            ...(body.inventoryId ? { inventoryId: body.inventoryId } : {}),
            ...(body.productId ? { productId: body.productId } : {}),
            ...(body.variantId ? { variantId: body.variantId } : {}),
            quantity: parseInt(body.quantity, 10),
        })

        if (!res.ok) {
            return NextResponse.json({ success: false, message: res.message }, { status: res.status })
        }

        return NextResponse.json({ success: true, stock: res.data?.updateStock })
    } catch (err) {
        console.error('API Error in PATCH /api/admin/inventory:', err)
        return NextResponse.json({ success: false, message: err.message || 'Internal Server Error' }, { status: 500 })
    }
}
