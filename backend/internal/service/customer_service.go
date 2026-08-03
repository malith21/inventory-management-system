package service

import (
    "errors"
    "strings"

    "github.com/malith21/inventory-management/internal/dto"
    "github.com/malith21/inventory-management/internal/model"
    "github.com/malith21/inventory-management/internal/repository"
)

type CustomerService struct {
    repo         *repository.CustomerRepository
    asyncService *AsyncService
}

func NewCustomerService() *CustomerService {
    return &CustomerService{
        repo:         repository.NewCustomerRepository(),
        asyncService: NewAsyncService(),
    }
}

// Create - Database + Async Redis
func (s *CustomerService) Create(req dto.CreateCustomerRequest) (*model.Customer, error) {
    customer := &model.Customer{
        FullName:    req.FullName,
        Email:       strings.ToLower(req.Email),
        PhoneNumber: req.PhoneNumber,
        Address:     req.Address,
    }

    err := s.repo.Create(customer)
    if err != nil {
        if strings.Contains(err.Error(), "duplicate key") {
            return nil, errors.New("email already exists")
        }
        return nil, err
    }

    // Async Redis update (background)
    s.asyncService.CreateCustomerAsync(customer)

    return customer, nil
}

// Update - Database + Async Redis
func (s *CustomerService) Update(id uint, req dto.UpdateCustomerRequest) (*model.Customer, error) {
    customer, err := s.repo.FindByID(id)
    if err != nil {
        return nil, errors.New("customer not found")
    }

    if req.FullName != "" {
        customer.FullName = req.FullName
    }
    if req.Email != "" {
        customer.Email = strings.ToLower(req.Email)
    }
    if req.PhoneNumber != "" {
        customer.PhoneNumber = req.PhoneNumber
    }
    if req.Address != "" {
        customer.Address = req.Address
    }

    err = s.repo.Update(customer)
    if err != nil {
        return nil, err
    }

    // Async Redis update (background)
    s.asyncService.UpdateCustomerAsync(customer)

    return customer, nil
}

// Delete - Database + Async Redis
func (s *CustomerService) Delete(id uint) error {
    _, err := s.repo.FindByID(id)
    if err != nil {
        return errors.New("customer not found")
    }

    err = s.repo.Delete(id)
    if err != nil {
        return err
    }

    // Async Redis update (background)
    s.asyncService.DeleteCustomerAsync(id)

    return nil
}

// GetAll - Get all customers (uses cache in repository)
func (s *CustomerService) GetAll() ([]model.Customer, error) {
    return s.repo.FindAll()
}

// GetByID - Get customer by ID (uses cache in repository)
func (s *CustomerService) GetByID(id uint) (*model.Customer, error) {
    return s.repo.FindByID(id)
}

// Search - Search customers
func (s *CustomerService) Search(query string) ([]model.Customer, error) {
    if query == "" {
        return s.repo.FindAll()
    }
    return s.repo.Search(query)
}