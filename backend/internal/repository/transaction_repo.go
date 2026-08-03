package repository

import (
    "gorm.io/gorm"

    "github.com/malith21/inventory-management/internal/cache"
    "github.com/malith21/inventory-management/internal/model"
    "github.com/malith21/inventory-management/internal/singleton"
)

type TransactionRepository struct {
    db    *gorm.DB
    cache *cache.CacheService
}

func NewTransactionRepository() *TransactionRepository {
    return &TransactionRepository{
        db:    singleton.GetDB(),
        cache: cache.NewCacheService(),
    }
}

func (r *TransactionRepository) Create(transaction *model.StockTransaction) error {
    err := r.db.Create(transaction).Error
    if err == nil {
        r.cache.Delete(cache.CacheKeyTransaction)
        r.cache.Delete(cache.CacheKeyDashboard)
        r.cache.Delete(cache.CacheKeyStock)
    }
    return err
}

func (r *TransactionRepository) FindAll() ([]model.StockTransaction, error) {
    var transactions []model.StockTransaction
    err := r.db.Preload("Product").Order("created_at DESC").Find(&transactions).Error
    return transactions, err
}