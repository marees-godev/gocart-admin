export const GET_ADMIN_DASHBOARD_QUERY = `
  query GetAdminDashboardStats($limit: Int) {
    products(filter: { limit: $limit }) {
      total
      products {
        id
        name
        price
        imageUrl
        createdAt
      }
    }
    stores(limit: $limit) {
      total
      stores {
        id
        name
        approvalStatus
        createdAt
      }
    }
    popularProducts(limit: 10, offset: 0) {
      total
      products {
        productId
        popularityScore
      }
    }
  }
`;
