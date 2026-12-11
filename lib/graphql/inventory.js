export const GET_MY_WAREHOUSES_QUERY = `
  query MyWarehouses($deliveryPartnerId: ID, $storeId: ID) {
    myWarehouses(deliveryPartnerId: $deliveryPartnerId, storeId: $storeId) {
      id
      deliveryPartnerId
      storeId
      name
      code
      street
      city
      state
      postalCode
      isActive
      createdAt
      updatedAt
    }
  }
`;

export const GET_STORE_WAREHOUSES_QUERY = `
  query StoreWarehouses($storeId: ID!) {
    storeWarehouses(storeId: $storeId) {
      id
      deliveryPartnerId
      storeId
      name
      code
      street
      city
      state
      postalCode
      isActive
      createdAt
      updatedAt
    }
  }
`;

export const CREATE_WAREHOUSE_MUTATION = `
  mutation CreateWarehouse($input: CreateWarehouseInput!) {
    createWarehouse(input: $input) {
      id
      deliveryPartnerId
      storeId
      name
      code
      street
      city
      state
      postalCode
      isActive
      createdAt
      updatedAt
    }
  }
`;

export const UPDATE_WAREHOUSE_MUTATION = `
  mutation UpdateWarehouse($input: UpdateWarehouseInput!) {
    updateWarehouse(input: $input) {
      id
      deliveryPartnerId
      storeId
      name
      code
      street
      city
      state
      postalCode
      isActive
      createdAt
      updatedAt
    }
  }
`;

export const DELETE_WAREHOUSE_MUTATION = `
  mutation DeleteWarehouse($id: ID!, $deliveryPartnerId: ID, $storeId: ID) {
    deleteWarehouse(id: $id, deliveryPartnerId: $deliveryPartnerId, storeId: $storeId) {
      success
      message
    }
  }
`;

export const GET_INVENTORY_QUERY = `
  query GetInventory($productId: ID, $variantId: String, $inventoryId: ID, $warehouseId: ID) {
    inventory(productId: $productId, variantId: $variantId, inventoryId: $inventoryId, warehouseId: $warehouseId) {
      inventoryId
      warehouseId
      productId
      variantId
      sku
      availableQuantity
      reservedQuantity
      lowStockThreshold
      updatedAt
      createdAt
    }
  }
`;

export const CREATE_INVENTORY_MUTATION = `
  mutation CreateInventory($input: CreateInventoryInput!) {
    createInventory(input: $input) {
      inventoryId
      warehouseId
      productId
      variantId
      sku
      availableQuantity
      reservedQuantity
      lowStockThreshold
      updatedAt
      createdAt
    }
  }
`;

export const UPDATE_STOCK_MUTATION = `
  mutation UpdateStock($inventoryId: ID, $productId: ID, $variantId: String, $quantity: Int!) {
    updateStock(inventoryId: $inventoryId, productId: $productId, variantId: $variantId, quantity: $quantity) {
      productId
      variantId
      availableQuantity
      reservedQuantity
    }
  }
`;

export const RESTOCK_INVENTORY_MUTATION = `
  mutation RestockInventory($input: RestockInventoryInput!) {
    restockInventory(input: $input) {
      success
      inventory {
        inventoryId
        warehouseId
        productId
        variantId
        sku
        availableQuantity
        reservedQuantity
        lowStockThreshold
        updatedAt
      }
    }
  }
`;
