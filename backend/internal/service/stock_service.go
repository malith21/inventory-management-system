package service

import (
    "encoding/json"
    "errors"
    "fmt"

    "github.com/malith21/inventory-management/internal/cache"
    "github.com/malith21/inventory-management/internal/dto"
    "github.com/malith21/inventory-management/internal/model"
    "github.com/malith21/inventory-management/internal/repository"
)

type StockService struct {
    productRepo     *repository.ProductRepository
    transactionRepo *repository.TransactionRepository
    cache           *cache.CacheService
}

func NewStockService() *StockService {
    return &StockService{
        productRepo:     repository.NewProductRepository(),
        transactionRepo: repository.NewTransactionRepository(),
        cache:           cache.NewCacheService(),
    }
}

func (s *StockService) StockIn(req dto.StockInRequest) (*model.StockTransaction, error) {
    product, err := s.productRepo.FindByID(req.ProductID)
    if err != nil {
        return nil, errors.New("product not found")
    }

    product.AvailableQuantity += req.Quantity
    if err := s.productRepo.Update(product); err != nil {
        return nil, err
    }

    transaction := &model.StockTransaction{
        ProductID:       req.ProductID,
        TransactionType: "IN",
        Quantity:        req.Quantity,
    }

    if err := s.transactionRepo.Create(transaction); err != nil {
        return nil, err
    }

    // Invalidate stock cache
    s.cache.Delete(fmt.Sprintf(cache.CacheKeyStock, req.ProductID))
    s.cache.Delete(cache.CacheKeyDashboard)
    s.cache.Delete(cache.CacheKeyTransaction)

    return transaction, nil
}

func (s *StockService) StockOut(req dto.StockOutRequest) (*model.StockTransaction, error) {
    product, err := s.productRepo.FindByID(req.ProductID)
    if err != nil {
        return nil, errors.New("product not found")
    }

    if product.AvailableQuantity < req.Quantity {
        // ✅ Fix: Remove nested fmt.Sprintf
        return nil, fmt.Errorf("insufficient stock. Available: %d, Requested: %d",
            product.AvailableQuantity, req.Quantity)
    }

    product.AvailableQuantity -= req.Quantity
    if err := s.productRepo.Update(product); err != nil {
        return nil, err
    }

    transaction := &model.StockTransaction{
        ProductID:       req.ProductID,
        TransactionType: "OUT",
        Quantity:        req.Quantity,
    }

    if err := s.transactionRepo.Create(transaction); err != nil {
        return nil, err
    }

    // Invalidate stock cache
    s.cache.Delete(fmt.Sprintf(cache.CacheKeyStock, req.ProductID))
    s.cache.Delete(cache.CacheKeyDashboard)
    s.cache.Delete(cache.CacheKeyTransaction)

    return transaction, nil
}

func (s *StockService) GetTransactionHistory() ([]model.StockTransaction, error) {
    // Try cache first
    cachedData, err := s.cache.Get(cache.CacheKeyTransaction)
    if err == nil && cachedData != "" {
        var transactions []model.StockTransaction
        if err := json.Unmarshal([]byte(cachedData), &transactions); err == nil {
            return transactions, nil
        }
    }

    transactions, err := s.transactionRepo.FindAll()
    if err == nil {
        jsonData, _ := json.Marshal(transactions)
        s.cache.Set(cache.CacheKeyTransaction, jsonData)
    }
    return transactions, err
}