package service

import (
    "errors"
    "fmt"

    "github.com/malith21/inventory-management/internal/dto"
    "github.com/malith21/inventory-management/internal/model"
    "github.com/malith21/inventory-management/internal/repository"
)

type StockService struct {
    productRepo     *repository.ProductRepository
    transactionRepo *repository.TransactionRepository
}

func NewStockService() *StockService {
    return &StockService{
        productRepo:     repository.NewProductRepository(),
        transactionRepo: repository.NewTransactionRepository(),
    }
}

func (s *StockService) StockIn(req dto.StockInRequest) (*model.StockTransaction, error) {
    
    product, err := s.productRepo.FindByID(req.ProductID)
    if err != nil {
        return nil, errors.New("product not found")
    }

    // Update Product quantity 
    product.AvailableQuantity += req.Quantity
    if err := s.productRepo.Update(product); err != nil {
        return nil, err
    }

    // create Transaction record 
    transaction := &model.StockTransaction{
        ProductID:       req.ProductID,
        TransactionType: "IN",
        Quantity:        req.Quantity,
    }

    if err := s.transactionRepo.Create(transaction); err != nil {
        return nil, err
    }

    return transaction, nil
}

func (s *StockService) StockOut(req dto.StockOutRequest) (*model.StockTransaction, error) {
    
    product, err := s.productRepo.FindByID(req.ProductID)
    if err != nil {
        return nil, errors.New("product not found")
    }

    
    if product.AvailableQuantity < req.Quantity {
        return nil, errors.New(fmt.Sprintf(
            "insufficient stock. Available: %d, Requested: %d",
            product.AvailableQuantity, req.Quantity,
        ))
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

    return transaction, nil
}

func (s *StockService) GetTransactionHistory() ([]model.StockTransaction, error) {
    return s.transactionRepo.FindAll()
}