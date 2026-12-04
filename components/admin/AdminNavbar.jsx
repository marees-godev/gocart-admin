'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ShieldCheck, LogOut, ExternalLink, Bell, Send, CheckCheck, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useDispatch } from 'react-redux'
import { logout } from '@/lib/features/auth/authSlice'
import toast from 'react-hot-toast'

function authHeaders() {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
    return {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
    }
}

const AdminNavbar = () => {
    const router = useRouter()
    const dispatch = useDispatch()

    const [inboxOpen, setInboxOpen] = useState(false)
    const [notifications, setNotifications] = useState([])
    const [unreadCount, setUnreadCount] = useState(0)
    const [loadingInbox, setLoadingInbox] = useState(false)

    const fetchNotifications = async () => {
        setLoadingInbox(true)
        try {
            const res = await fetch('/api/admin/notifications?limit=15', {
                headers: authHeaders(),
                cache: 'no-store',
            })
            const json = await res.json().catch(() => null)
            if (res.ok && json?.success) {
                setNotifications(json.notifications || [])
                setUnreadCount(json.unreadCount ?? 0)
            }
        } catch {
            // ignore silently for navbar polling
        } finally {
            setLoadingInbox(false)
        }
    }

    useEffect(() => {
        fetchNotifications()
    }, [])

    const handleMarkRead = async (notificationId) => {
        try {
            const res = await fetch('/api/admin/notifications', {
                method: 'POST',
                headers: authHeaders(),
                body: JSON.stringify({ action: 'mark_read', notificationId, isRead: true }),
            })
            const json = await res.json().catch(() => null)
            if (res.ok && json?.success) {
                setNotifications((prev) =>
                    prev.map((n) => (n.id === notificationId ? { ...n, isRead: true } : n))
                )
                setUnreadCount((c) => Math.max(0, c - 1))
            }
        } catch (err) {
            toast.error(err.message || 'Failed to mark as read')
        }
    }

    const handleMarkAllRead = async () => {
        try {
            const res = await fetch('/api/admin/notifications', {
                method: 'POST',
                headers: authHeaders(),
                body: JSON.stringify({ action: 'mark_all_read' }),
            })
            const json = await res.json().catch(() => null)
            if (res.ok && json?.success) {
                setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })))
                setUnreadCount(0)
                toast.success('All notifications marked as read')
            }
        } catch (err) {
            toast.error(err.message || 'Failed to mark all read')
        }
    }

    const handleSendNotification = async () => {
        const userId = prompt('Target User ID to notify:')
        if (!userId) return
        const subject = prompt('Notification subject:')
        if (!subject) return
        const content = prompt('Notification message:')
        if (!content) return
        try {
            const res = await fetch('/api/admin/notifications', {
                method: 'POST',
                headers: authHeaders(),
                body: JSON.stringify({ action: 'send', userId, channel: 'IN_APP', subject, content }),
            })
            const json = await res.json().catch(() => null)
            if (!res.ok || !json?.success) {
                throw new Error(json?.message || 'Failed to send notification')
            }
            toast.success('Notification sent!')
        } catch (err) {
            toast.error(err.message || 'Failed to send notification')
        }
    }

    const handleLogout = () => {
        dispatch(logout())
        if (typeof window !== 'undefined') {
            localStorage.removeItem('adminKey')
            localStorage.removeItem('token')
            localStorage.removeItem('user')
            document.cookie = 'token=; Max-Age=0; path=/;'
            document.cookie = 'adminKey=; Max-Age=0; path=/;'
        }
        router.push('/login')
    }

    return (
        <header className="flex items-center justify-between px-6 lg:px-10 py-3.5 bg-white border-b border-slate-200 sticky top-0 z-30">
            <div className="flex items-center gap-3">
                <Link href="/" className="flex items-center gap-2 text-2xl font-bold text-slate-800">
                    <span className="text-indigo-600">go</span>cart<span className="text-indigo-600 text-3xl leading-none">.</span>
                    <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-700 ml-1">
                        Admin
                    </span>
                </Link>
            </div>

            <div className="flex items-center gap-3">
                <button
                    type="button"
                    onClick={handleSendNotification}
                    className="hidden sm:flex items-center gap-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded-lg border border-indigo-200 transition cursor-pointer"
                    title="Send in-app notification to a user"
                >
                    <Send size={13} /> Notify User
                </button>

                <div className="relative">
                    <button
                        type="button"
                        onClick={() => {
                            const next = !inboxOpen
                            setInboxOpen(next)
                            if (next) fetchNotifications()
                        }}
                        className="relative p-2 text-slate-500 hover:text-slate-800 rounded-lg hover:bg-slate-100 transition cursor-pointer"
                        title="Admin Notifications"
                    >
                        <Bell size={18} />
                        {unreadCount > 0 && (
                            <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center">
                                {unreadCount > 99 ? '99+' : unreadCount}
                            </span>
                        )}
                    </button>

                    {inboxOpen && (
                        <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl border border-slate-200 shadow-xl z-50 overflow-hidden">
                            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 bg-slate-50">
                                <span className="text-xs font-bold text-slate-800">Notifications ({unreadCount} unread)</span>
                                <div className="flex items-center gap-2">
                                    {unreadCount > 0 && (
                                        <button
                                            type="button"
                                            onClick={handleMarkAllRead}
                                            className="text-[11px] font-semibold text-indigo-600 hover:underline flex items-center gap-1 cursor-pointer"
                                        >
                                            <CheckCheck size={12} /> Mark all read
                                        </button>
                                    )}
                                    <button type="button" onClick={() => setInboxOpen(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                                        <X size={15} />
                                    </button>
                                </div>
                            </div>
                            <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                                {loadingInbox ? (
                                    <p className="text-xs text-slate-400 p-4 text-center">Loading...</p>
                                ) : notifications.length === 0 ? (
                                    <p className="text-xs text-slate-400 p-4 text-center">No notifications yet.</p>
                                ) : (
                                    notifications.map((n) => (
                                        <div
                                            key={n.id}
                                            onClick={() => !n.isRead && handleMarkRead(n.id)}
                                            className={`p-3.5 text-xs space-y-1 transition ${
                                                n.isRead ? 'bg-white text-slate-500' : 'bg-indigo-50/40 text-slate-800 cursor-pointer hover:bg-indigo-50/70'
                                            }`}
                                        >
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="font-bold truncate">{n.subject}</span>
                                                {!n.isRead && <span className="w-2 h-2 rounded-full bg-indigo-600 shrink-0" />}
                                            </div>
                                            <p className="text-[11px] line-clamp-2">{n.content}</p>
                                            <p className="text-[10px] text-slate-400">
                                                {n.channel} • {n.createdAt ? new Date(n.createdAt).toLocaleString() : ''}
                                            </p>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    )}
                </div>

                <a
                    href="http://localhost:3000"
                    target="_blank"
                    rel="noreferrer"
                    className="hidden sm:flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 px-3 py-1.5 rounded-lg border border-slate-200 transition"
                >
                    View Storefront <ExternalLink size={13} />
                </a>

                <div className="h-5 w-px bg-slate-200 hidden sm:block"></div>

                <div className="flex items-center gap-2.5">
                    <div className="flex items-center gap-2 text-xs font-medium text-slate-700 bg-slate-100 px-3 py-1.5 rounded-full">
                        <ShieldCheck size={14} className="text-indigo-600" />
                        <span>Administrator</span>
                    </div>

                    <button
                        onClick={handleLogout}
                        className="p-2 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition cursor-pointer"
                        title="Log out of admin session"
                    >
                        <LogOut size={16} />
                    </button>
                </div>
            </div>
        </header>
    )
}

export default AdminNavbar
