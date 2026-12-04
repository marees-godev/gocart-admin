export const CREATE_PRODUCT_MUTATION = `
  mutation CreateProduct($input: CreateProductInput!) {
    createProduct(input: $input) {
      id
      storeId
      categoryId
      sku
      name
      description
      price
      mrp
      tax
      weight
      brand
      status
      imageUrl
      isExchangeEligible
      maxExchangeDiscount
      images
      variants {
        id
        productId
        sku
        name
        price
        mrp
        stock
        attributesJson
        status
        createdAt
        updatedAt
        deletedAt
      }
      avgRating
      createdAt
      updatedAt
      deletedAt
    }
  }
`;

export const GET_PRODUCTS_QUERY = `
  query GetProducts($limit: Int, $offset: Int, $categoryId: String, $storeId: String, $status: ProductStatus, $search: String) {
    products(limit: $limit, offset: $offset, categoryId: $categoryId, storeId: $storeId, status: $status, search: $search) {
      products {
        id
        storeId
        categoryId
        sku
        name
        description
        price
        mrp
        tax
        weight
        brand
        status
        imageUrl
        isExchangeEligible
        maxExchangeDiscount
        images
        variants {
          id
          productId
          sku
          name
          price
          mrp
          stock
          attributesJson
          status
        }
        avgRating
        createdAt
        updatedAt
      }
      total
    }
  }
`;

export const SEARCH_PRODUCTS_QUERY = `
  query SearchProducts($query: String!, $limit: Int, $offset: Int, $categoryId: String, $storeId: String) {
    searchProducts(query: $query, limit: $limit, offset: $offset, categoryId: $categoryId, storeId: $storeId) {
      products {
        id
        storeId
        categoryId
        sku
        name
        description
        price
        mrp
        tax
        weight
        brand
        status
        imageUrl
        isExchangeEligible
        maxExchangeDiscount
        images
        avgRating
        createdAt
        updatedAt
      }
      total
    }
  }
`;

export const GET_PRODUCT_REPORTS_QUERY = `
  query GetProductReports($productId: ID, $limit: Int, $offset: Int, $status: ProductReportStatus) {
    productReports(productId: $productId, limit: $limit, offset: $offset, status: $status) {
      reports {
        id
        productId
        reporterId
        reason
        description
        status
        createdAt
        updatedAt
      }
      total
    }
  }
`;

export const GET_CATEGORIES_QUERY = `
  query GetCategories($limit: Int, $offset: Int, $parentCategoryId: String, $rootOnly: Boolean) {
    categories(limit: $limit, offset: $offset, parentCategoryId: $parentCategoryId, rootOnly: $rootOnly) {
      categories {
        id
        name
        description
        isActive
        parentCategoryId
      }
      total
    }
  }
`;

export const UPDATE_PRODUCT_MUTATION = `
  mutation UpdateProduct($id: ID!, $input: UpdateProductInput!) {
    updateProduct(id: $id, input: $input) {
      id
      name
      brand
      status
      price
      mrp
      updatedAt
    }
  }
`;

export const DELETE_PRODUCT_MUTATION = `
  mutation DeleteProduct($id: ID!) {
    deleteProduct(id: $id) {
      success
      message
    }
  }
`;
