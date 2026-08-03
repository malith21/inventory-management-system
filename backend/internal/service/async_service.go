package service

import (
    "encoding/json"
    "fmt"
    "log"
    "time"

    "github.com/malith21/inventory-management/internal/cache"
    "github.com/malith21/inventory-management/internal/model"
    "github.com/malith21/inventory-management/internal/repository"
)

type AsyncService struct {
    productRepo     *repository.ProductRepository
    customerRepo    *repository.CustomerRepository
    transactionRepo *repository.TransactionRepository
    cache           *cache.CacheService
}

func NewAsyncService() *AsyncService {
    return &AsyncService{
        productRepo:     repository.NewProductRepository(),
        customerRepo:    repository.NewCustomerRepository(),
        transactionRepo: repository.NewTransactionRepository(),
        cache:           cache.NewCacheService(),
    }
}

// ==================== PRODUCT ASYNC ====================

// UpdateProductAsync - Update product in Redis asynchronously
func (s *AsyncService) UpdateProductAsync(product *model.Product) {
    go func() {
        time.Sleep(100 * time.Millisecond)

        // Update individual product cache
        cacheKey := fmt.Sprintf(cache.CacheKeyProduct, product.ID)
        jsonData, _ := json.Marshal(product)
        s.cache.Set(cacheKey, jsonData)

        // Update all products cache
        allProducts, _ := s.productRepo.FindAll()
        allData, _ := json.Marshal(allProducts)
        s.cache.Set(cache.CacheKeyProducts, allData)

        // Update dashboard cache
        s.cache.Delete(cache.CacheKeyDashboard)

        log.Printf("✅ Async Redis update completed for product ID: %d", product.ID)
    }()
}

// CreateProductAsync - Create product in Redis asynchronously
func (s *AsyncService) CreateProductAsync(product *model.Product) {
    go func() {
        time.Sleep(100 * time.Millisecond)

        // Update all products cache
        allProducts, _ := s.productRepo.FindAll()
        allData, _ := json.Marshal(allProducts)
        s.cache.Set(cache.CacheKeyProducts, allData)

        // Update dashboard cache
        s.cache.Delete(cache.CacheKeyDashboard)

        log.Printf("✅ Async Redis update completed for new product: %s (ID: %d)", product.ProductName, product.ID)
    }()
}

// DeleteProductAsync - Delete product from Redis asynchronously
func (s *AsyncService) DeleteProductAsync(id uint) {
    go func() {
        time.Sleep(100 * time.Millisecond)

        // Delete individual cache
        s.cache.Delete(fmt.Sprintf(cache.CacheKeyProduct, id))

        // Update all products cache
        allProducts, _ := s.productRepo.FindAll()
        allData, _ := json.Marshal(allProducts)
        s.cache.Set(cache.CacheKeyProducts, allData)

        // Update dashboard cache
        s.cache.Delete(cache.CacheKeyDashboard)

        log.Printf("✅ Async Redis update completed - deleted product ID: %d", id)
    }()
}

// ==================== CUSTOMER ASYNC ====================

// UpdateCustomerAsync - Update customer in Redis asynchronously
func (s *AsyncService) UpdateCustomerAsync(customer *model.Customer) {
    go func() {
        time.Sleep(100 * time.Millisecond)

        // Update individual customer cache
        cacheKey := fmt.Sprintf(cache.CacheKeyCustomer, customer.ID)
        jsonData, _ := json.Marshal(customer)
        s.cache.Set(cacheKey, jsonData)

        // Update all customers cache
        allCustomers, _ := s.customerRepo.FindAll()
        allData, _ := json.Marshal(allCustomers)
        s.cache.Set(cache.CacheKeyCustomers, allData)

        // Update dashboard cache
        s.cache.Delete(cache.CacheKeyDashboard)

        log.Printf("✅ Async Redis update completed for customer ID: %d", customer.ID)
    }()
}

// CreateCustomerAsync - Create customer in Redis asynchronously
func (s *AsyncService) CreateCustomerAsync(customer *model.Customer) {
    go func() {
        time.Sleep(100 * time.Millisecond)

        // Update all customers cache
        allCustomers, _ := s.customerRepo.FindAll()
        allData, _ := json.Marshal(allCustomers)
        s.cache.Set(cache.CacheKeyCustomers, allData)

        // Update dashboard cache
        s.cache.Delete(cache.CacheKeyDashboard)

        log.Printf("✅ Async Redis update completed for new customer: %s (ID: %d)", customer.FullName, customer.ID)
    }()
}

// DeleteCustomerAsync - Delete customer from Redis asynchronously
func (s *AsyncService) DeleteCustomerAsync(id uint) {
    go func() {
        time.Sleep(100 * time.Millisecond)

        // Delete individual cache
        s.cache.Delete(fmt.Sprintf(cache.CacheKeyCustomer, id))

        // Update all customers cache
        allCustomers, _ := s.customerRepo.FindAll()
        allData, _ := json.Marshal(allCustomers)
        s.cache.Set(cache.CacheKeyCustomers, allData)

        // Update dashboard cache
        s.cache.Delete(cache.CacheKeyDashboard)

        log.Printf("✅ Async Redis update completed - deleted customer ID: %d", id)
    }()
}

// ==================== STOCK ASYNC ====================

// UpdateStockAsync - Update stock in Redis asynchronously
func (s *AsyncService) UpdateStockAsync(productID uint, transactionType string, quantity int) {
    go func() {
        time.Sleep(100 * time.Millisecond)

        // Update stock cache
        s.cache.Delete(fmt.Sprintf(cache.CacheKeyStock, productID))

        // Update product cache
        product, _ := s.productRepo.FindByID(productID)
        if product != nil {
            cacheKey := fmt.Sprintf(cache.CacheKeyProduct, productID)
            jsonData, _ := json.Marshal(product)
            s.cache.Set(cacheKey, jsonData)
        }

        // Update all products cache
        allProducts, _ := s.productRepo.FindAll()
        allData, _ := json.Marshal(allProducts)
        s.cache.Set(cache.CacheKeyProducts, allData)

        // Update transactions cache
        s.cache.Delete(cache.CacheKeyTransaction)

        // Update dashboard cache
        s.cache.Delete(cache.CacheKeyDashboard)

        log.Printf("✅ Async Redis update completed for stock %s - Product ID: %d, Quantity: %d",
            transactionType, productID, quantity)
    }()
}

// UpdateTransactionAsync - Update transaction history in Redis asynchronously
func (s *AsyncService) UpdateTransactionAsync() {
    go func() {
        time.Sleep(100 * time.Millisecond)

        // Update transactions cache
        transactions, _ := s.transactionRepo.FindAll()
        jsonData, _ := json.Marshal(transactions)
        s.cache.Set(cache.CacheKeyTransaction, jsonData)

        // Update dashboard cache
        s.cache.Delete(cache.CacheKeyDashboard)

        log.Printf("✅ Async Redis update completed for transaction history")
    }()
}