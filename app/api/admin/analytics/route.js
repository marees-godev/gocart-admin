import { NextResponse } from 'next/server'
import { executeAdminGraphQL } from '@/lib/serverAdminClient'
import { GET_STORE_ANALYTICS_QUERY } from '@/lib/graphql/store'

export async function GET(request) {
    try {
        const { searchParams } = new URL(request.url)
        const storeId = searchParams.get('storeId')
        const startDate = searchParams.get('startDate') || undefined
        const endDate = searchParams.get('endDate') || undefined

        if (!storeId) {
            return NextResponse.json({ success: false, message: 'storeId is required' }, { status: 400 })
        }

        const res = await executeAdminGraphQL(request, GET_STORE_ANALYTICS_QUERY, {
            storeId,
            ...(startDate ? { startDate } : {}),
            ...(endDate ? { endDate } : {}),
        })

        if (!res.ok) {
            return NextResponse.json({ success: false, message: res.message }, { status: res.status })
        }

        return NextResponse.json({ success: true, analytics: res.data?.storeAnalytics || null })
    } catch (err) {
        console.error('API Error in GET /api/admin/analytics:', err)
        return NextResponse.json({ success: false, message: err.message || 'Internal Server Error' }, { status: 500 })
    }
}
