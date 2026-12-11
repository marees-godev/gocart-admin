import { GRAPHQL_ENDPOINT } from '@/lib/apiClient'

const ADMIN_KEY = process.env.ADMIN_KEY

export function buildAdminHeaders(request) {
    const authHeader = request?.headers?.get('authorization')
    return {
        'Content-Type': 'application/json',
        ...(ADMIN_KEY ? { 'X-Admin-Key': ADMIN_KEY } : {}),
        ...(authHeader ? { Authorization: authHeader } : {}),
    }
}

export async function executeAdminGraphQL(request, query, variables = {}, timeoutMs = 15000) {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs)

    try {
        const response = await fetch(GRAPHQL_ENDPOINT, {
            method: 'POST',
            headers: buildAdminHeaders(request),
            body: JSON.stringify({ query, variables }),
            cache: 'no-store',
            signal: controller.signal,
        })

        const result = await response.json().catch(() => null)
        if (!response.ok || result?.errors?.length) {
            const msg =
                result?.errors?.map((e) => e.message).join(', ') ||
                result?.message ||
                `Backend returned HTTP ${response.status}`
            return {
                ok: false,
                status: response.ok ? 400 : response.status,
                message: msg,
                data: result?.data || null,
            }
        }

        return {
            ok: true,
            status: 200,
            data: result?.data || null,
        }
    } finally {
        clearTimeout(timeoutId)
    }
}
