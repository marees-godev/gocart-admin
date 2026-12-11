import { NextResponse } from 'next/server'
import { GRAPHQL_ENDPOINT } from '@/lib/apiClient'
import {
    GET_NOTIFICATIONS_QUERY,
    UNREAD_NOTIFICATION_COUNT_QUERY,
    MARK_NOTIFICATION_AS_READ_MUTATION,
    MARK_ALL_NOTIFICATIONS_READ_MUTATION,
    SEND_NOTIFICATION_MUTATION,
    MY_NOTIFICATION_PREFERENCES_QUERY,
    UPDATE_NOTIFICATION_PREFERENCE_MUTATION,
} from '@/lib/graphql/notification'

const ADMIN_KEY = process.env.ADMIN_KEY

function buildHeaders(request) {
    const authHeader = request.headers.get('authorization')
    const hasRealJwt = Boolean(authHeader && !authHeader.endsWith('.admin_verified_sig'))
    return {
        'Content-Type': 'application/json',
        ...(!hasRealJwt && ADMIN_KEY ? { 'X-Admin-Key': ADMIN_KEY } : {}),
        ...(authHeader ? { Authorization: authHeader } : {}),
    }
}

export async function GET(request) {
    try {
        const { searchParams } = new URL(request.url)
        const mode = searchParams.get('mode') || 'list'
        const limit = parseInt(searchParams.get('limit') || '20', 10)
        const offset = parseInt(searchParams.get('offset') || '0', 10)
        const userId = searchParams.get('userId') || undefined

        let query = GET_NOTIFICATIONS_QUERY
        let variables = { limit, offset, ...(userId ? { userId } : {}) }

        if (mode === 'unread') {
            query = UNREAD_NOTIFICATION_COUNT_QUERY
            variables = {}
        } else if (mode === 'preferences') {
            query = MY_NOTIFICATION_PREFERENCES_QUERY
            variables = {}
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
            // Master-key sessions use synthetic userId "admin" (not a UUID); return empty list/prefs gracefully
            if (msg.toLowerCase().includes('valid user_id is required')) {
                if (mode === 'unread') return NextResponse.json({ success: true, unreadCount: 0 })
                if (mode === 'preferences') return NextResponse.json({ success: true, preferences: [] })
                return NextResponse.json({ success: true, notifications: [], total: 0, unreadCount: 0 })
            }
            return NextResponse.json({ success: false, message: msg }, { status: response.ok ? 400 : response.status })
        }

        if (mode === 'unread') {
            return NextResponse.json({ success: true, unreadCount: result?.data?.unreadNotificationCount ?? 0 })
        }
        if (mode === 'preferences') {
            return NextResponse.json({ success: true, preferences: result?.data?.myNotificationPreferences || [] })
        }

        return NextResponse.json({
            success: true,
            notifications: result?.data?.notifications?.notifications || [],
            total: result?.data?.notifications?.total ?? 0,
            unreadCount: result?.data?.notifications?.unreadCount ?? 0,
        })
    } catch (err) {
        console.error('API Error in GET /api/admin/notifications:', err)
        return NextResponse.json({ success: false, message: err.message || 'Internal Server Error' }, { status: 500 })
    }
}

export async function POST(request) {
    try {
        const body = await request.json().catch(() => null)
        const { action } = body || {}

        let query
        let variables
        let resultKey

        if (action === 'send') {
            const { userId, channel = 'IN_APP', subject, content, eventType, templateId } = body
            if (!userId || !subject || !content) {
                return NextResponse.json({ success: false, message: 'userId, subject, and content are required' }, { status: 400 })
            }
            query = SEND_NOTIFICATION_MUTATION
            variables = {
                input: {
                    userId,
                    channel,
                    subject,
                    content,
                    ...(eventType ? { eventType } : {}),
                    ...(templateId ? { templateId } : {}),
                },
            }
            resultKey = 'sendNotification'
        } else if (action === 'mark_read') {
            if (!body.notificationId) {
                return NextResponse.json({ success: false, message: 'notificationId is required' }, { status: 400 })
            }
            query = MARK_NOTIFICATION_AS_READ_MUTATION
            variables = { notificationId: body.notificationId, isRead: body.isRead !== undefined ? Boolean(body.isRead) : true }
            resultKey = 'markNotificationAsRead'
        } else if (action === 'mark_all_read') {
            query = MARK_ALL_NOTIFICATIONS_READ_MUTATION
            variables = {}
            resultKey = 'markAllNotificationsAsRead'
        } else if (action === 'update_preference') {
            const { channel, category, isEnabled } = body
            if (!channel || !category || isEnabled === undefined) {
                return NextResponse.json({ success: false, message: 'channel, category, and isEnabled are required' }, { status: 400 })
            }
            query = UPDATE_NOTIFICATION_PREFERENCE_MUTATION
            variables = { input: { channel, category, isEnabled: Boolean(isEnabled) } }
            resultKey = 'updateNotificationPreference'
        } else {
            return NextResponse.json({ success: false, message: 'Invalid notification action' }, { status: 400 })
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
            // Master-key sessions use synthetic userId "admin" (not a UUID); return empty list/prefs gracefully
            if (msg.toLowerCase().includes('valid user_id is required')) {
                if (mode === 'unread') return NextResponse.json({ success: true, unreadCount: 0 })
                if (mode === 'preferences') return NextResponse.json({ success: true, preferences: [] })
                return NextResponse.json({ success: true, notifications: [], total: 0, unreadCount: 0 })
            }
            return NextResponse.json({ success: false, message: msg }, { status: response.ok ? 400 : response.status })
        }

        return NextResponse.json({
            success: true,
            data: result?.data?.[resultKey],
        })
    } catch (err) {
        console.error('API Error in POST /api/admin/notifications:', err)
        return NextResponse.json({ success: false, message: err.message || 'Internal Server Error' }, { status: 500 })
    }
}
