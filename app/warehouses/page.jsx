'use client'

import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { Warehouse, Boxes, Plus, Trash2, Edit3, RefreshCw, Search, PackagePlus, X } from 'lucide-react'
import Loading from '@/components/Loading'

function authHeaders() {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
    return {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
    }
}

const EMPTY_WH = {
    name: '',
    code: '',
    street: '',
    city: '',
    state: '',
    postalCode: '',
    isActive: true,
}

export default function AdminWarehousesPage() {
    const [tab, setTab] = useState('warehouses') // 'warehouses' | 'inventory'
    const [stores, setStores] = useState([])
    const [loadingStores, setLoadingStores] = useState(true)

    // Warehouses state
    const [scopeType, setScopeType] = useState('store') // 'store' | 'partner'
    const [selectedStoreId, setSelectedStoreId] = useState('')
    const [partnerId, setPartnerId] = useState('')
    const [warehouses, setWarehouses] = useState([])
    const [loadingWh, setLoadingWh] = useState(false)
    const [editingWhId, setEditingWhId] = useState(null)
    const [whForm, setWhForm] = useState(EMPTY_WH)
    const [savingWh, setSavingWh] = useState(false)

    // Inventory state
    const [invLookup, setInvLookup] = useState({ productId: '', variantId: '', inventoryId: '', warehouseId: '' })
    const [inventoryItem, setInventoryItem] = useState(null)
    const [loadingInv, setLoadingInv] = useState(false)
    const [stockQty, setStockQty] = useState('')
    const [restockForm, setRestockForm] = useState({ quantity: '', notes: '', referenceId: '' })
    const [createInvForm, setCreateInvForm] = useState({
        productId: '',
        variantId: '',
        warehouseId: '',
        sku: '',
        initialQuantity: '10',
        lowStockThreshold: '5',
    })

    const fetchStores = async () => {
        setLoadingStores(true)
        try {
            const res = await fetch('/api/admin/stores/pending?status=ALL&limit=100', {
                headers: authHeaders(),
                cache: 'no-store',
            })
            const data = await res.json().catch(() => null)
            if (res.ok && data?.success) {
                const list = data.stores || []
                setStores(list)
                if (list.length > 0) setSelectedStoreId(list[0].id)
            }
        } catch (err) {
            toast.error(err.message || 'Failed to load stores')
        } finally {
            setLoadingStores(false)
        }
    }

    const fetchWarehouses = async () => {
        const params = new URLSearchParams()
        if (scopeType === 'store' && selectedStoreId) {
            params.set('storeId', selectedStoreId)
        } else if (scopeType === 'partner' && partnerId.trim()) {
            params.set('deliveryPartnerId', partnerId.trim())
        } else {
            setWarehouses([])
            return
        }

        setLoadingWh(true)
        try {
            const res = await fetch(`/api/admin/warehouses?${params.toString()}`, {
                headers: authHeaders(),
                cache: 'no-store',
            })
            const data = await res.json().catch(() => null)
            if (!res.ok || !data?.success) {
                throw new Error(data?.message || 'Failed to load warehouses')
            }
            setWarehouses(data.warehouses || [])
        } catch (err) {
            toast.error(err.message || 'Failed to load warehouses')
            setWarehouses([])
        } finally {
            setLoadingWh(false)
        }
    }

    useEffect(() => {
        fetchStores()
    }, [])

    useEffect(() => {
        if (scopeType === 'store' && selectedStoreId) {
            fetchWarehouses()
        }
    }, [scopeType, selectedStoreId])

    const handleSaveWarehouse = async (e) => {
        e.preventDefault()
        if (scopeType === 'store' && !selectedStoreId) {
            toast.error('Select a store first')
            return
        }
        if (scopeType === 'partner' && !partnerId.trim()) {
            toast.error('Enter a Delivery Partner ID first')
            return
        }

        setSavingWh(true)
        try {
            const payload = {
                ...(editingWhId ? { id: editingWhId } : {}),
                ...(scopeType === 'store' ? { storeId: selectedStoreId } : { deliveryPartnerId: partnerId.trim() }),
                ...whForm,
            }
            const res = await fetch('/api/admin/warehouses', {
                method: editingWhId ? 'PATCH' : 'POST',
                headers: authHeaders(),
                body: JSON.stringify(payload),
            })
            const data = await res.json().catch(() => null)
            if (!res.ok || !data?.success) {
                throw new Error(data?.message || 'Failed to save warehouse')
            }
            toast.success(editingWhId ? 'Warehouse updated' : 'Warehouse created')
            setEditingWhId(null)
            setWhForm(EMPTY_WH)
            fetchWarehouses()
        } catch (err) {
            toast.error(err.message || 'Failed to save warehouse')
        } finally {
            setSavingWh(false)
        }
    }

    const handleDeleteWarehouse = async (wh) => {
        if (!confirm(`Delete warehouse "${wh.name}" (${wh.code})?`)) return
        try {
            const params = new URLSearchParams({ id: wh.id })
            if (wh.storeId) params.set('storeId', wh.storeId)
            if (wh.deliveryPartnerId) params.set('deliveryPartnerId', wh.deliveryPartnerId)
            const res = await fetch(`/api/admin/warehouses?${params.toString()}`, {
                method: 'DELETE',
                headers: authHeaders(),
            })
            const data = await res.json().catch(() => null)
            if (!res.ok || !data?.success) {
                throw new Error(data?.message || 'Failed to delete warehouse')
            }
            toast.success(data?.result?.message || 'Warehouse deleted')
            fetchWarehouses()
        } catch (err) {
            toast.error(err.message || 'Failed to delete warehouse')
        }
    }

    const handleLookupInventory = async (e) => {
        if (e) e.preventDefault()
        if (!invLookup.productId.trim() && !invLookup.inventoryId.trim()) {
            toast.error('Enter a Product ID or Inventory ID')
            return
        }
        setLoadingInv(true)
        try {
            const params = new URLSearchParams()
            if (invLookup.productId.trim()) params.set('productId', invLookup.productId.trim())
            if (invLookup.variantId.trim()) params.set('variantId', invLookup.variantId.trim())
            if (invLookup.inventoryId.trim()) params.set('inventoryId', invLookup.inventoryId.trim())
            if (invLookup.warehouseId.trim()) params.set('warehouseId', invLookup.warehouseId.trim())

            const res = await fetch(`/api/admin/inventory?${params.toString()}`, {
                headers: authHeaders(),
                cache: 'no-store',
            })
            const data = await res.json().catch(() => null)
            if (!res.ok || !data?.success) {
                throw new Error(data?.message || 'Inventory lookup failed')
            }
            setInventoryItem(data.inventory)
            if (data.inventory) {
                setStockQty(String(data.inventory.availableQuantity ?? 0))
            } else {
                toast('No inventory record found for those parameters')
            }
        } catch (err) {
            toast.error(err.message || 'Inventory lookup failed')
            setInventoryItem(null)
        } finally {
            setLoadingInv(false)
        }
    }

    const handleUpdateStock = async () => {
        if (!inventoryItem) return
        try {
            const res = await fetch('/api/admin/inventory', {
                method: 'PATCH',
                headers: authHeaders(),
                body: JSON.stringify({
                    inventoryId: inventoryItem.inventoryId,
                    productId: inventoryItem.productId,
                    ...(inventoryItem.variantId ? { variantId: inventoryItem.variantId } : {}),
                    quantity: parseInt(stockQty, 10),
                }),
            })
            const data = await res.json().catch(() => null)
            if (!res.ok || !data?.success) {
                throw new Error(data?.message || 'Failed to update stock')
            }
            toast.success('Stock quantity updated')
            handleLookupInventory()
        } catch (err) {
            toast.error(err.message || 'Failed to update stock')
        }
    }

    const handleRestock = async (e) => {
        e.preventDefault()
        if (!inventoryItem || !restockForm.quantity) return
        try {
            const res = await fetch('/api/admin/inventory', {
                method: 'POST',
                headers: authHeaders(),
                body: JSON.stringify({
                    action: 'restock',
                    inventoryId: inventoryItem.inventoryId,
                    productId: inventoryItem.productId,
                    ...(inventoryItem.variantId ? { variantId: inventoryItem.variantId } : {}),
                    quantity: parseInt(restockForm.quantity, 10),
                    notes: restockForm.notes,
                    referenceId: restockForm.referenceId,
                }),
            })
            const data = await res.json().catch(() => null)
            if (!res.ok || !data?.success) {
                throw new Error(data?.message || 'Restock failed')
            }
            toast.success('Inventory restocked')
            setRestockForm({ quantity: '', notes: '', referenceId: '' })
            handleLookupInventory()
        } catch (err) {
            toast.error(err.message || 'Restock failed')
        }
    }

    const handleCreateInventory = async (e) => {
        e.preventDefault()
        if (!createInvForm.productId.trim()) {
            toast.error('Product ID is required')
            return
        }
        try {
            const res = await fetch('/api/admin/inventory', {
                method: 'POST',
                headers: authHeaders(),
                body: JSON.stringify({
                    action: 'create',
                    ...createInvForm,
                }),
            })
            const data = await res.json().catch(() => null)
            if (!res.ok || !data?.success) {
                throw new Error(data?.message || 'Failed to create inventory')
            }
            toast.success('Inventory record created')
            setInventoryItem(data.inventory)
            setStockQty(String(data.inventory?.availableQuantity ?? 0))
        } catch (err) {
            toast.error(err.message || 'Failed to create inventory')
        }
    }

    if (loadingStores) return <Loading />

    return (
        <div className="text-slate-600 mb-28 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                        <Warehouse className="text-indigo-600" size={24} />
                        Warehouses & Inventory
                    </h1>
                    <p className="text-xs text-slate-500 mt-1">
                        Manage store & delivery partner warehouses, inspect stock levels, and restock inventory.
                    </p>
                </div>

                <div className="flex bg-slate-100 p-1 rounded-lg">
                    <button
                        type="button"
                        onClick={() => setTab('warehouses')}
                        className={`flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold rounded-md transition cursor-pointer ${
                            tab === 'warehouses' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600'
                        }`}
                    >
                        <Warehouse size={14} /> Warehouses
                    </button>
                    <button
                        type="button"
                        onClick={() => setTab('inventory')}
                        className={`flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold rounded-md transition cursor-pointer ${
                            tab === 'inventory' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600'
                        }`}
                    >
                        <Boxes size={14} /> Inventory & Stock
                    </button>
                </div>
            </div>

            {tab === 'warehouses' ? (
                <div className="space-y-5">
                    <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center gap-3">
                        <select
                            value={scopeType}
                            onChange={(e) => setScopeType(e.target.value)}
                            className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white outline-none"
                        >
                            <option value="store">Store Warehouses</option>
                            <option value="partner">Delivery Partner Warehouses</option>
                        </select>

                        {scopeType === 'store' ? (
                            <select
                                value={selectedStoreId}
                                onChange={(e) => setSelectedStoreId(e.target.value)}
                                className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white outline-none min-w-64"
                            >
                                {stores.map((s) => (
                                    <option key={s.id} value={s.id}>{s.name}</option>
                                ))}
                            </select>
                        ) : (
                            <div className="flex items-center gap-2">
                                <input
                                    type="text"
                                    placeholder="Delivery Partner ID..."
                                    value={partnerId}
                                    onChange={(e) => setPartnerId(e.target.value)}
                                    className="px-3 py-2 text-sm border border-slate-200 rounded-lg outline-none w-64"
                                />
                                <button
                                    type="button"
                                    onClick={fetchWarehouses}
                                    className="px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 cursor-pointer"
                                >
                                    Load
                                </button>
                            </div>
                        )}

                        <button
                            type="button"
                            onClick={fetchWarehouses}
                            className="ml-auto flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
                        >
                            <RefreshCw size={14} className={loadingWh ? 'animate-spin' : ''} /> Refresh
                        </button>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        <form onSubmit={handleSaveWarehouse} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3 h-fit">
                            <div className="flex items-center justify-between">
                                <h2 className="text-base font-bold text-slate-800 flex items-center gap-1.5">
                                    <Plus size={16} className="text-indigo-600" />
                                    {editingWhId ? 'Edit Warehouse' : 'Add Warehouse'}
                                </h2>
                                {editingWhId && (
                                    <button
                                        type="button"
                                        onClick={() => { setEditingWhId(null); setWhForm(EMPTY_WH) }}
                                        className="text-xs text-slate-400 hover:text-slate-700 flex items-center gap-1 cursor-pointer"
                                    >
                                        <X size={13} /> Cancel
                                    </button>
                                )}
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <input
                                    type="text"
                                    placeholder="Name *"
                                    value={whForm.name}
                                    onChange={(e) => setWhForm({ ...whForm, name: e.target.value })}
                                    required
                                    className="px-3 py-2 text-sm border border-slate-200 rounded-lg outline-none"
                                />
                                <input
                                    type="text"
                                    placeholder="Code (e.g. BLR-01) *"
                                    value={whForm.code}
                                    onChange={(e) => setWhForm({ ...whForm, code: e.target.value })}
                                    required
                                    className="px-3 py-2 text-sm border border-slate-200 rounded-lg uppercase outline-none"
                                />
                            </div>
                            <input
                                type="text"
                                placeholder="Street Address *"
                                value={whForm.street}
                                onChange={(e) => setWhForm({ ...whForm, street: e.target.value })}
                                required
                                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg outline-none"
                            />
                            <div className="grid grid-cols-3 gap-2">
                                <input
                                    type="text"
                                    placeholder="City *"
                                    value={whForm.city}
                                    onChange={(e) => setWhForm({ ...whForm, city: e.target.value })}
                                    required
                                    className="px-3 py-2 text-sm border border-slate-200 rounded-lg outline-none"
                                />
                                <input
                                    type="text"
                                    placeholder="State *"
                                    value={whForm.state}
                                    onChange={(e) => setWhForm({ ...whForm, state: e.target.value })}
                                    required
                                    className="px-3 py-2 text-sm border border-slate-200 rounded-lg outline-none"
                                />
                                <input
                                    type="text"
                                    placeholder="Postal *"
                                    value={whForm.postalCode}
                                    onChange={(e) => setWhForm({ ...whForm, postalCode: e.target.value })}
                                    required
                                    className="px-3 py-2 text-sm border border-slate-200 rounded-lg outline-none"
                                />
                            </div>
                            <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={whForm.isActive}
                                    onChange={(e) => setWhForm({ ...whForm, isActive: e.target.checked })}
                                    className="accent-indigo-600"
                                />
                                Warehouse Active
                            </label>
                            <button
                                type="submit"
                                disabled={savingWh}
                                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-semibold rounded-lg transition cursor-pointer"
                            >
                                {savingWh ? 'Saving...' : editingWhId ? 'Update Warehouse' : 'Create Warehouse'}
                            </button>
                        </form>

                        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl overflow-hidden">
                            <div className="px-5 py-4 border-b border-slate-100">
                                <h2 className="text-base font-bold text-slate-800">Warehouses ({warehouses.length})</h2>
                            </div>
                            <div className="divide-y divide-slate-100">
                                {loadingWh ? (
                                    <p className="p-8 text-center text-sm text-slate-400">Loading warehouses...</p>
                                ) : warehouses.length === 0 ? (
                                    <p className="p-8 text-center text-sm text-slate-400">No warehouses found.</p>
                                ) : (
                                    warehouses.map((wh) => (
                                        <div key={wh.id} className="p-4 flex items-center justify-between gap-4 hover:bg-slate-50/70">
                                            <div>
                                                <div className="flex items-center gap-2">
                                                    <span className="font-bold text-slate-800">{wh.name}</span>
                                                    <span className="text-[11px] font-mono bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                                                        {wh.code}
                                                    </span>
                                                    <span className={`text-[11px] px-2 py-0.5 rounded-full font-semibold ${wh.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                                                        {wh.isActive ? 'Active' : 'Inactive'}
                                                    </span>
                                                </div>
                                                <p className="text-xs text-slate-500 mt-1">
                                                    {wh.street}, {wh.city}, {wh.state} - {wh.postalCode}
                                                </p>
                                                <p className="text-[11px] text-slate-400 font-mono mt-0.5">ID: {wh.id}</p>
                                            </div>
                                            <div className="flex items-center gap-1">
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setEditingWhId(wh.id)
                                                        setWhForm({
                                                            name: wh.name || '',
                                                            code: wh.code || '',
                                                            street: wh.street || '',
                                                            city: wh.city || '',
                                                            state: wh.state || '',
                                                            postalCode: wh.postalCode || '',
                                                            isActive: Boolean(wh.isActive),
                                                        })
                                                    }}
                                                    className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded-md cursor-pointer"
                                                    title="Edit warehouse"
                                                >
                                                    <Edit3 size={15} />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleDeleteWarehouse(wh)}
                                                    className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-md cursor-pointer"
                                                    title="Delete warehouse"
                                                >
                                                    <Trash2 size={15} />
                                                </button>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Inventory Lookup & Adjustments */}
                    <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
                        <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
                            <Search size={16} className="text-indigo-600" /> Lookup & Adjust Stock
                        </h2>
                        <form onSubmit={handleLookupInventory} className="grid grid-cols-2 gap-3">
                            <input
                                type="text"
                                placeholder="Product ID"
                                value={invLookup.productId}
                                onChange={(e) => setInvLookup({ ...invLookup, productId: e.target.value })}
                                className="px-3 py-2 text-sm border border-slate-200 rounded-lg outline-none"
                            />
                            <input
                                type="text"
                                placeholder="Variant ID (optional)"
                                value={invLookup.variantId}
                                onChange={(e) => setInvLookup({ ...invLookup, variantId: e.target.value })}
                                className="px-3 py-2 text-sm border border-slate-200 rounded-lg outline-none"
                            />
                            <input
                                type="text"
                                placeholder="Inventory ID (optional)"
                                value={invLookup.inventoryId}
                                onChange={(e) => setInvLookup({ ...invLookup, inventoryId: e.target.value })}
                                className="px-3 py-2 text-sm border border-slate-200 rounded-lg outline-none"
                            />
                            <input
                                type="text"
                                placeholder="Warehouse ID (optional)"
                                value={invLookup.warehouseId}
                                onChange={(e) => setInvLookup({ ...invLookup, warehouseId: e.target.value })}
                                className="px-3 py-2 text-sm border border-slate-200 rounded-lg outline-none"
                            />
                            <button
                                type="submit"
                                disabled={loadingInv}
                                className="col-span-2 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-lg cursor-pointer"
                            >
                                {loadingInv ? 'Searching...' : 'Fetch Inventory'}
                            </button>
                        </form>

                        {inventoryItem && (
                            <div className="border-t border-slate-100 pt-4 space-y-4">
                                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs bg-slate-50 p-3.5 rounded-lg">
                                    <div>
                                        <span className="text-slate-400 block">SKU</span>
                                        <span className="font-semibold text-slate-800">{inventoryItem.sku || '—'}</span>
                                    </div>
                                    <div>
                                        <span className="text-slate-400 block">Available</span>
                                        <span className="font-bold text-emerald-700 text-sm">{inventoryItem.availableQuantity}</span>
                                    </div>
                                    <div>
                                        <span className="text-slate-400 block">Reserved</span>
                                        <span className="font-bold text-amber-700 text-sm">{inventoryItem.reservedQuantity}</span>
                                    </div>
                                    <div>
                                        <span className="text-slate-400 block">Low Stock Threshold</span>
                                        <span className="font-semibold text-slate-800">{inventoryItem.lowStockThreshold}</span>
                                    </div>
                                    <div className="col-span-2">
                                        <span className="text-slate-400 block">Inventory ID</span>
                                        <span className="font-mono text-[11px] text-slate-700">{inventoryItem.inventoryId}</span>
                                    </div>
                                </div>

                                <div className="flex items-center gap-2">
                                    <input
                                        type="number"
                                        min="0"
                                        value={stockQty}
                                        onChange={(e) => setStockQty(e.target.value)}
                                        className="px-3 py-2 text-sm border border-slate-200 rounded-lg w-36 outline-none"
                                        placeholder="Set Qty"
                                    />
                                    <button
                                        type="button"
                                        onClick={handleUpdateStock}
                                        className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold rounded-lg cursor-pointer"
                                    >
                                        Set Exact Stock
                                    </button>
                                </div>

                                <form onSubmit={handleRestock} className="space-y-2 border-t border-slate-100 pt-3">
                                    <p className="text-xs font-semibold text-slate-700">Restock Inventory (+delta)</p>
                                    <div className="grid grid-cols-3 gap-2">
                                        <input
                                            type="number"
                                            min="1"
                                            required
                                            placeholder="Qty +"
                                            value={restockForm.quantity}
                                            onChange={(e) => setRestockForm({ ...restockForm, quantity: e.target.value })}
                                            className="px-3 py-2 text-sm border border-slate-200 rounded-lg outline-none"
                                        />
                                        <input
                                            type="text"
                                            placeholder="Reference ID"
                                            value={restockForm.referenceId}
                                            onChange={(e) => setRestockForm({ ...restockForm, referenceId: e.target.value })}
                                            className="px-3 py-2 text-sm border border-slate-200 rounded-lg outline-none"
                                        />
                                        <input
                                            type="text"
                                            placeholder="Notes"
                                            value={restockForm.notes}
                                            onChange={(e) => setRestockForm({ ...restockForm, notes: e.target.value })}
                                            className="px-3 py-2 text-sm border border-slate-200 rounded-lg outline-none"
                                        />
                                    </div>
                                    <button
                                        type="submit"
                                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg cursor-pointer"
                                    >
                                        Submit Restock
                                    </button>
                                </form>
                            </div>
                        )}
                    </div>

                    {/* Create Inventory Record */}
                    <form onSubmit={handleCreateInventory} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3 h-fit">
                        <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
                            <PackagePlus size={16} className="text-indigo-600" /> Initialize Inventory Record
                        </h2>
                        <div className="grid grid-cols-2 gap-3">
                            <input
                                type="text"
                                placeholder="Product ID *"
                                required
                                value={createInvForm.productId}
                                onChange={(e) => setCreateInvForm({ ...createInvForm, productId: e.target.value })}
                                className="px-3 py-2 text-sm border border-slate-200 rounded-lg outline-none"
                            />
                            <input
                                type="text"
                                placeholder="Variant ID (optional)"
                                value={createInvForm.variantId}
                                onChange={(e) => setCreateInvForm({ ...createInvForm, variantId: e.target.value })}
                                className="px-3 py-2 text-sm border border-slate-200 rounded-lg outline-none"
                            />
                            <input
                                type="text"
                                placeholder="Warehouse ID (optional)"
                                value={createInvForm.warehouseId}
                                onChange={(e) => setCreateInvForm({ ...createInvForm, warehouseId: e.target.value })}
                                className="px-3 py-2 text-sm border border-slate-200 rounded-lg outline-none"
                            />
                            <input
                                type="text"
                                placeholder="SKU (optional)"
                                value={createInvForm.sku}
                                onChange={(e) => setCreateInvForm({ ...createInvForm, sku: e.target.value })}
                                className="px-3 py-2 text-sm border border-slate-200 rounded-lg outline-none"
                            />
                            <input
                                type="number"
                                min="0"
                                required
                                placeholder="Initial Quantity *"
                                value={createInvForm.initialQuantity}
                                onChange={(e) => setCreateInvForm({ ...createInvForm, initialQuantity: e.target.value })}
                                className="px-3 py-2 text-sm border border-slate-200 rounded-lg outline-none"
                            />
                            <input
                                type="number"
                                min="0"
                                placeholder="Low Stock Threshold"
                                value={createInvForm.lowStockThreshold}
                                onChange={(e) => setCreateInvForm({ ...createInvForm, lowStockThreshold: e.target.value })}
                                className="px-3 py-2 text-sm border border-slate-200 rounded-lg outline-none"
                            />
                        </div>
                        <button
                            type="submit"
                            className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-lg cursor-pointer"
                        >
                            Create Inventory Record
                        </button>
                    </form>
                </div>
            )}
        </div>
    )
}
