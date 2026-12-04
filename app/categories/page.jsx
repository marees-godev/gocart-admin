'use client'

import React, { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import {
    Plus,
    Trash2,
    X,
    Layers,
    RefreshCw,
    Pencil
} from 'lucide-react'
import { categories as defaultCategories } from '@/assets/assets'

function authHeaders() {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
    return {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
    }
}

export default function AdminCategories() {
    const [categoriesList, setCategoriesList] = useState([])
    const [loading, setLoading] = useState(true)
    const [submitting, setSubmitting] = useState(false)
    const [modalOpen, setModalOpen] = useState(false)
    const [editingCategory, setEditingCategory] = useState(null)
    const [formName, setFormName] = useState('')
    const [formDescription, setFormDescription] = useState('')
    const [formParentId, setFormParentId] = useState('')
    const [formIsActive, setFormIsActive] = useState(true)

    const fetchCategories = async () => {
        try {
            const res = await fetch('/api/admin/categories?limit=100', {
                headers: authHeaders(),
                cache: 'no-store',
            })
            const json = await res.json().catch(() => null)
            if (res.ok && json?.success && Array.isArray(json.categories)) {
                setCategoriesList(json.categories)
            } else {
                throw new Error(json?.message || 'Failed to load categories')
            }
        } catch (err) {
            console.warn('Failed to fetch categories from backend, using fallback:', err)
            setCategoriesList(
                (defaultCategories || ['Headphones', 'Speakers', 'Watch', 'Earbuds', 'Mouse', 'Decoration']).map(
                    (cat, idx) => ({
                        id: String(idx + 1),
                        name: cat,
                        description: '',
                        isActive: true,
                    })
                )
            )
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchCategories()
    }, [])

    const openAddModal = () => {
        setEditingCategory(null)
        setFormName('')
        setFormDescription('')
        setFormParentId('')
        setFormIsActive(true)
        setModalOpen(true)
    }

    const openEditModal = (cat) => {
        setEditingCategory(cat)
        setFormName(cat.name || '')
        setFormDescription(cat.description || '')
        setFormParentId(cat.parentCategoryId || '')
        setFormIsActive(cat.isActive !== false)
        setModalOpen(true)
    }

    const handleSaveCategory = async (e) => {
        e.preventDefault()
        if (!formName.trim() || submitting) return
        setSubmitting(true)

        try {
            if (editingCategory) {
                const res = await fetch('/api/admin/categories', {
                    method: 'PATCH',
                    headers: authHeaders(),
                    body: JSON.stringify({
                        id: editingCategory.id,
                        name: formName.trim(),
                        description: formDescription.trim(),
                        parentCategoryId: formParentId || undefined,
                        isActive: formIsActive,
                    }),
                })
                const json = await res.json().catch(() => null)
                if (!res.ok || !json?.success || !json?.category) {
                    throw new Error(json?.message || 'Failed to update category')
                }
                setCategoriesList((prev) =>
                    prev.map((c) => (c.id === editingCategory.id ? json.category : c))
                )
                toast.success(`Category "${json.category.name}" updated`)
            } else {
                const res = await fetch('/api/admin/categories', {
                    method: 'POST',
                    headers: authHeaders(),
                    body: JSON.stringify({
                        name: formName.trim(),
                        description: formDescription.trim() || undefined,
                        parentCategoryId: formParentId || undefined,
                        isActive: formIsActive,
                    }),
                })
                const json = await res.json().catch(() => null)
                if (!res.ok || !json?.success || !json?.category) {
                    throw new Error(json?.message || 'Failed to create category')
                }
                setCategoriesList((prev) => [json.category, ...prev])
                toast.success(`Category "${json.category.name}" created`)
            }
            setModalOpen(false)
        } catch (err) {
            toast.error(err.message || 'Failed to save category')
        } finally {
            setSubmitting(false)
        }
    }

    const handleDelete = async (id, name) => {
        if (!window.confirm(`Delete category "${name}"?`)) return
        try {
            const res = await fetch(`/api/admin/categories?id=${encodeURIComponent(id)}`, {
                method: 'DELETE',
                headers: authHeaders(),
            })
            const json = await res.json().catch(() => null)
            if (!res.ok || !json?.success) {
                throw new Error(json?.message || 'Failed to delete category')
            }

            setCategoriesList((prev) => prev.filter((c) => c.id !== id))
            toast.success(`Category "${name}" deleted`)
        } catch (err) {
            toast.error(err.message || 'Failed to delete category')
        }
    }

    return (
        <div className="text-slate-600 mb-28 max-w-5xl space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl text-slate-500">
                        Product <span className="text-slate-800 font-medium">Categories</span>
                    </h1>
                    <p className="text-sm text-slate-400 mt-1">
                        Organize the marketplace catalog structure, departments, and category filters.
                    </p>
                </div>

                <div className="flex items-center gap-2.5">
                    <button
                        type="button"
                        onClick={() => { setLoading(true); fetchCategories() }}
                        className="p-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 transition flex items-center gap-2 text-xs font-semibold cursor-pointer"
                    >
                        <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
                    </button>
                    <button
                        type="button"
                        onClick={openAddModal}
                        className="inline-flex items-center gap-2 px-5 py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-xl text-sm font-medium shadow-sm transition cursor-pointer"
                    >
                        <Plus size={17} /> Add New Category
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
                {categoriesList.map((cat) => {
                    const parentCat = cat.parentCategoryId
                        ? categoriesList.find((c) => c.id === cat.parentCategoryId)
                        : null
                    return (
                        <div
                            key={cat.id}
                            className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex items-center justify-between hover:border-slate-300 transition gap-2"
                        >
                            <div className="flex items-center gap-3.5 min-w-0">
                                <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${cat.isActive === false ? 'bg-slate-100 text-slate-400' : 'bg-indigo-50 text-indigo-600'}`}>
                                    <Layers size={20} />
                                </div>
                                <div className="min-w-0">
                                    <div className="flex items-center gap-1.5">
                                        <h3 className="font-bold text-slate-800 text-sm truncate">{cat.name}</h3>
                                        {cat.isActive === false && (
                                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 font-semibold">Inactive</span>
                                        )}
                                    </div>
                                    <p className="text-xs text-slate-400 truncate">
                                        {parentCat ? `Parent: ${parentCat.name}` : (cat.description || (cat.isActive ? 'Active category' : 'Inactive'))}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                                <button
                                    type="button"
                                    onClick={() => openEditModal(cat)}
                                    className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition cursor-pointer"
                                    title="Edit Category"
                                >
                                    <Pencil size={15} />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleDelete(cat.id, cat.name)}
                                    className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition cursor-pointer"
                                    title="Delete Category"
                                >
                                    <Trash2 size={15} />
                                </button>
                            </div>
                        </div>
                    )
                })}
            </div>

            {modalOpen && (
                <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
                    <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl relative space-y-5">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                            <h3 className="font-bold text-slate-900">
                                {editingCategory ? `Edit "${editingCategory.name}"` : 'Add New Category'}
                            </h3>
                            <button
                                type="button"
                                onClick={() => setModalOpen(false)}
                                className="text-slate-400 hover:text-slate-700 cursor-pointer"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <form onSubmit={handleSaveCategory} className="space-y-4">
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                                    Category Name
                                </label>
                                <input
                                    type="text"
                                    required
                                    placeholder="e.g. Smart Home, Fashion..."
                                    value={formName}
                                    onChange={(e) => setFormName(e.target.value)}
                                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-slate-800 outline-none text-slate-800 text-sm"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                                    Parent Category (Optional)
                                </label>
                                <select
                                    value={formParentId}
                                    onChange={(e) => setFormParentId(e.target.value)}
                                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 focus:border-slate-800 outline-none text-slate-800 text-sm bg-white"
                                >
                                    <option value="">None (Root Category)</option>
                                    {categoriesList
                                        .filter((c) => !editingCategory || c.id !== editingCategory.id)
                                        .map((c) => (
                                            <option key={c.id} value={c.id}>{c.name}</option>
                                        ))}
                                </select>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                                    Description (Optional)
                                </label>
                                <input
                                    type="text"
                                    placeholder="Short category description..."
                                    value={formDescription}
                                    onChange={(e) => setFormDescription(e.target.value)}
                                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-slate-800 outline-none text-slate-800 text-sm"
                                />
                            </div>

                            <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-700 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={formIsActive}
                                    onChange={(e) => setFormIsActive(e.target.checked)}
                                    className="rounded border-slate-300 text-indigo-600"
                                />
                                Category is Active
                            </label>

                            <button
                                type="submit"
                                disabled={submitting}
                                className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-medium text-sm rounded-xl transition cursor-pointer"
                            >
                                {submitting ? 'Saving...' : editingCategory ? 'Update Category' : 'Save Category'}
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}
