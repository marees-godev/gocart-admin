export const CREATE_STORE_MUTATION = `
  mutation CreateStore($input: CreateStoreInput!) {
    createStore(input: $input) {
      id
      name
      slug
      approvalStatus
      businessEmail
      description
    }
  }
`;

export const GET_USER_STORE_QUERY = `
  query GetMyStore {
    myStore {
      id
      merchantId
      name
      slug
      approvalStatus
      businessEmail
      businessPhone
      description
      logoUrl
      address
      isPublished
    }
  }
`;

export const APPROVE_STORE_MUTATION = `
  mutation ApproveStore($id: ID!) {
    approveStore(id: $id) {
      id
      name
      approvalStatus
      updatedAt
    }
  }
`;

export const REJECT_STORE_MUTATION = `
  mutation RejectStore($id: ID!, $reason: String!) {
    rejectStore(id: $id, reason: $reason) {
      id
      name
      approvalStatus
      rejectionReason
      updatedAt
    }
  }
`;

export const SUSPEND_STORE_MUTATION = `
  mutation SuspendStore($id: ID!, $reason: String!) {
    suspendStore(id: $id, reason: $reason) {
      id
      name
      approvalStatus
      isPublished
      updatedAt
    }
  }
`;

export const UNSUSPEND_STORE_MUTATION = `
  mutation UnsuspendStore($id: ID!, $reason: String) {
    unsuspendStore(id: $id, reason: $reason) {
      id
      name
      approvalStatus
      isPublished
      updatedAt
    }
  }
`;

export const GET_ALL_STORES_QUERY = `
  query GetAllStores($limit: Int, $offset: Int) {
    stores(limit: $limit, offset: $offset) {
      stores {
        id
        name
        slug
        merchantId
        businessEmail
        businessPhone
        description
        logoUrl
        address
        approvalStatus
        rejectionReason
        isPublished
        kycStatus
        gstin
        createdAt
        updatedAt
      }
      total
    }
  }
`;

export const GET_STORE_APPEALS_QUERY = `
  query StoreAppeals($storeId: ID!) {
    storeAppeals(storeId: $storeId) {
      id
      storeId
      merchantId
      reason
      status
      adminComment
      reviewedAt
      createdAt
    }
  }
`;

export const CLOSE_STORE_MUTATION = `
  mutation CloseStore($id: ID!, $reason: String) {
    closeStore(id: $id, reason: $reason) {
      id
      approvalStatus
      isPublished
    }
  }
`;

export const GET_PENDING_STORES_QUERY = `
  query GetPendingStores($limit: Int, $offset: Int) {
    stores(limit: $limit, offset: $offset) {
      stores {
        id
        merchantId
        name
        slug
        businessEmail
        businessPhone
        description
        logoUrl
        address
        isVacationMode
        approvalStatus
        rejectionReason
        isPublished
        kycStatus
        gstin
        createdAt
        updatedAt
      }
      total
    }
  }
`;

export const GET_STORE_COUPONS_QUERY = `
  query StoreCoupons($storeId: ID!, $activeOnly: Boolean, $limit: Int, $offset: Int) {
    storeCoupons(storeId: $storeId, activeOnly: $activeOnly, limit: $limit, offset: $offset) {
      coupons {
        id
        storeId
        code
        description
        discountType
        discountValue
        minOrderAmount
        maxDiscountAmount
        usageLimit
        usedCount
        startsAt
        expiresAt
        isActive
        deletedAt
        createdAt
        updatedAt
      }
      total
    }
  }
`;

export const CREATE_COUPON_MUTATION = `
  mutation CreateCoupon($input: CreateCouponInput!) {
    createCoupon(input: $input) {
      id
      storeId
      code
      description
      discountType
      discountValue
      minOrderAmount
      maxDiscountAmount
      usageLimit
      usedCount
      startsAt
      expiresAt
      isActive
      createdAt
      updatedAt
    }
  }
`;

export const UPDATE_COUPON_MUTATION = `
  mutation UpdateCoupon($input: UpdateCouponInput!) {
    updateCoupon(input: $input) {
      id
      storeId
      code
      description
      discountType
      discountValue
      minOrderAmount
      maxDiscountAmount
      usageLimit
      usedCount
      startsAt
      expiresAt
      isActive
      updatedAt
    }
  }
`;

export const DELETE_COUPON_MUTATION = `
  mutation DeleteCoupon($id: ID!, $storeId: ID) {
    deleteCoupon(id: $id, storeId: $storeId) {
      success
      message
    }
  }
`;

export const GET_STORE_ANALYTICS_QUERY = `
  query StoreAnalytics($storeId: ID!, $startDate: String, $endDate: String) {
    storeAnalytics(storeId: $storeId, startDate: $startDate, endDate: $endDate) {
      storeId
      totalOrders
      completedOrders
      cancelledOrders
      pendingOrders
      totalRevenue
      averageOrderValue
      totalProducts
      activeCoupons
      avgStoreRating
      ordersByStatus {
        status
        count
      }
      topProducts {
        productId
        productName
        totalQuantity
        totalRevenue
      }
      salesTrends {
        date
        orders
        revenue
      }
      topCategories {
        categoryId
        categoryName
        totalQuantity
        totalRevenue
      }
    }
  }
`;