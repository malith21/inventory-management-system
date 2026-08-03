package service

import (
    "errors"

    "github.com/malith21/inventory-management/internal/dto"
    "github.com/malith21/inventory-management/internal/model"
    "github.com/malith21/inventory-management/internal/repository"
)

type ProductService struct {
    repo         *repository.ProductRepository
    asyncService *AsyncService
}

func NewProductService() *ProductService {
    return &ProductService{
        repo:         repository.NewProductRepository(),
        asyncService: NewAsyncService(),
    }
}

// Create - Database + Async Redis
func (s *ProductService) Create(req dto.CreateProductRequest) (*model.Product, error) {
    product := &model.Product{
        ProductName:       req.ProductName,
        Category:          req.Category,
        UnitPrice:         req.UnitPrice,
        AvailableQuantity: req.AvailableQuantity,
    }

    // Database save (immediate)
    err := s.repo.Create(product)
    if err != nil {
        return nil, err
    }

    // Async Redis update (background)
    s.asyncService.CreateProductAsync(product)

    return product, nil
}

// Update - Database + Async Redis
func (s *ProductService) Update(id uint, req dto.UpdateProductRequest) (*model.Product, error) {
    product, err := s.repo.FindByID(id)
    if err != nil {
        return nil, errors.New("product not found")
    }

    if req.ProductName != "" {
        product.ProductName = req.ProductName
    }
    if req.Category != "" {
        product.Category = req.Category
    }
    if req.UnitPrice > 0 {
        product.UnitPrice = req.UnitPrice
    }
    if req.AvailableQuantity >= 0 {
        product.AvailableQuantity = req.AvailableQuantity
    }

    // Database update (immediate)
    err = s.repo.Update(product)
    if err != nil {
        return nil, err
    }

    // Async Redis update (background)
    s.asyncService.UpdateProductAsync(product)

    return product, nil
}

// Delete - Database + Async Redis
func (s *ProductService) Delete(id uint) error {
    _, err := s.repo.FindByID(id)
    if err != nil {
        return errors.New("product not found")
    }

    // Database delete (immediate)
    err = s.repo.Delete(id)
    if err != nil {
        return err
    }

    // Async Redis update (background)
    s.asyncService.DeleteProductAsync(id)

    return nil
}

// GetAll - Get all products (uses cache in repository)
func (s *ProductService) GetAll() ([]model.Product, error) {
    return s.repo.FindAll()
}

// GetByID - Get product by ID (uses cache in repository)
func (s *ProductService) GetByID(id uint) (*model.Product, error) {
    return s.repo.FindByID(id)
}

// Search - Search products
func (s *ProductService) Search(query string) ([]model.Product, error) {
    if query == "" {
        return s.repo.FindAll()
    }
    return s.repo.Search(query)
}