package repository

import (
    "encoding/json"
    "fmt"

    "gorm.io/gorm"

    "github.com/malith21/inventory-management/internal/cache"
    "github.com/malith21/inventory-management/internal/model"
    "github.com/malith21/inventory-management/internal/singleton"
)

type CustomerRepository struct {
    db    *gorm.DB
    cache *cache.CacheService
}

func NewCustomerRepository() *CustomerRepository {
    return &CustomerRepository{
        db:    singleton.GetDB(),
        cache: cache.NewCacheService(),
    }
}

func (r *CustomerRepository) Create(customer *model.Customer) error {
    err := r.db.Create(customer).Error
    if err == nil {
        r.cache.Delete(cache.CacheKeyCustomers)
        r.cache.Delete(cache.CacheKeyDashboard)
    }
    return err
}

func (r *CustomerRepository) FindAll() ([]model.Customer, error) {
    // Try cache first
    cacheKey := cache.CacheKeyCustomers
    cachedData, err := r.cache.Get(cacheKey)
    if err == nil && cachedData != "" {
        var customers []model.Customer
        if err := json.Unmarshal([]byte(cachedData), &customers); err == nil {
            return customers, nil
        }
    }

    // Cache miss - query database
    var customers []model.Customer
    err = r.db.Find(&customers).Error
    if err == nil {
        jsonData, _ := json.Marshal(customers)
        r.cache.Set(cacheKey, jsonData)
    }
    return customers, err
}

func (r *CustomerRepository) FindByID(id uint) (*model.Customer, error) {
    cacheKey := fmt.Sprintf(cache.CacheKeyCustomer, id)
    cachedData, err := r.cache.Get(cacheKey)
    if err == nil && cachedData != "" {
        var customer model.Customer
        if err := json.Unmarshal([]byte(cachedData), &customer); err == nil {
            return &customer, nil
        }
    }

    var customer model.Customer
    err = r.db.First(&customer, id).Error
    if err == nil {
        jsonData, _ := json.Marshal(customer)
        r.cache.Set(cacheKey, jsonData)
    }
    return &customer, err
}

func (r *CustomerRepository) Update(customer *model.Customer) error {
    err := r.db.Save(customer).Error
    if err == nil {
        r.cache.Delete(fmt.Sprintf(cache.CacheKeyCustomer, customer.ID))
        r.cache.Delete(cache.CacheKeyCustomers)
        r.cache.Delete(cache.CacheKeyDashboard)
    }
    return err
}

func (r *CustomerRepository) Delete(id uint) error {
    err := r.db.Delete(&model.Customer{}, id).Error
    if err == nil {
        r.cache.Delete(fmt.Sprintf(cache.CacheKeyCustomer, id))
        r.cache.Delete(cache.CacheKeyCustomers)
        r.cache.Delete(cache.CacheKeyDashboard)
    }
    return err
}

func (r *CustomerRepository) Search(query string) ([]model.Customer, error) {
    var customers []model.Customer
    err := r.db.Where(
        "full_name ILIKE ? OR email ILIKE ? OR phone_number ILIKE ?",
        "%"+query+"%", "%"+query+"%", "%"+query+"%",
    ).Find(&customers).Error
    return customers, err
}