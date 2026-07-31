package service

import (
    "errors"

    "github.com/malith21/inventory-management/internal/dto"
    "github.com/malith21/inventory-management/internal/model"
    "github.com/malith21/inventory-management/internal/repository"
)

type ProductService struct {
    repo *repository.ProductRepository
}

func NewProductService() *ProductService {
    return &ProductService{
        repo: repository.NewProductRepository(),
    }
}

func (s *ProductService) Create(req dto.CreateProductRequest) (*model.Product, error) {
    product := &model.Product{
        ProductName:       req.ProductName,
        Category:          req.Category,
        UnitPrice:         req.UnitPrice,
        AvailableQuantity: req.AvailableQuantity,
    }

    err := s.repo.Create(product)
    return product, err
}

func (s *ProductService) GetAll() ([]model.Product, error) {
    return s.repo.FindAll()
}

func (s *ProductService) GetByID(id uint) (*model.Product, error) {
    return s.repo.FindByID(id)
}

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

    err = s.repo.Update(product)
    return product, err
}

func (s *ProductService) Delete(id uint) error {
    _, err := s.repo.FindByID(id)
    if err != nil {
        return errors.New("product not found")
    }
    return s.repo.Delete(id)
}

func (s *ProductService) Search(query string) ([]model.Product, error) {
    if query == "" {
        return s.repo.FindAll()
    }
    return s.repo.Search(query)
}