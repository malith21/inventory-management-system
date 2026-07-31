package repository

import (
    "gorm.io/gorm"

    "github.com/malith21/inventory-management/internal/model"
    "github.com/malith21/inventory-management/internal/singleton"
)

type TransactionRepository struct {
    db *gorm.DB
}

func NewTransactionRepository() *TransactionRepository {
    return &TransactionRepository{
        db: singleton.GetDB(),
    }
}

func (r *TransactionRepository) Create(transaction *model.StockTransaction) error {
    return r.db.Create(transaction).Error
}

func (r *TransactionRepository) FindAll() ([]model.StockTransaction, error) {
    var transactions []model.StockTransaction
    err := r.db.Preload("Product").Order("created_at DESC").Find(&transactions).Error
    return transactions, err
}