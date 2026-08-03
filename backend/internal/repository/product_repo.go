package repository

import (
    "encoding/json"
    "fmt"

    "gorm.io/gorm"

    "github.com/malith21/inventory-management/internal/cache"
    "github.com/malith21/inventory-management/internal/model"
    "github.com/malith21/inventory-management/internal/singleton"
)

type ProductRepository struct {
    db    *gorm.DB
    cache *cache.CacheService
}

func NewProductRepository() *ProductRepository {
    return &ProductRepository{
        db:    singleton.GetDB(),
        cache: cache.NewCacheService(),
    }
}

func (r *ProductRepository) Create(product *model.Product) error {
    err := r.db.Create(product).Error
    if err == nil {
        r.cache.Delete(cache.CacheKeyProducts)
        r.cache.Delete(cache.CacheKeyDashboard)
    }
    return err
}

func (r *ProductRepository) FindAll() ([]model.Product, error) {
    cacheKey := cache.CacheKeyProducts
    cachedData, err := r.cache.Get(cacheKey)
    if err == nil && cachedData != "" {
        var products []model.Product
        if err := json.Unmarshal([]byte(cachedData), &products); err == nil {
            return products, nil
        }
    }

    var products []model.Product
    err = r.db.Find(&products).Error
    if err == nil {
        jsonData, _ := json.Marshal(products)
        r.cache.Set(cacheKey, jsonData)
    }
    return products, err
}

func (r *ProductRepository) FindByID(id uint) (*model.Product, error) {
    cacheKey := fmt.Sprintf(cache.CacheKeyProduct, id)
    cachedData, err := r.cache.Get(cacheKey)
    if err == nil && cachedData != "" {
        var product model.Product
        if err := json.Unmarshal([]byte(cachedData), &product); err == nil {
            return &product, nil
        }
    }

    var product model.Product
    err = r.db.First(&product, id).Error
    if err == nil {
        jsonData, _ := json.Marshal(product)
        r.cache.Set(cacheKey, jsonData)
    }
    return &product, err
}

func (r *ProductRepository) Update(product *model.Product) error {
    err := r.db.Save(product).Error
    if err == nil {
        r.cache.Delete(fmt.Sprintf(cache.CacheKeyProduct, product.ID))
        r.cache.Delete(cache.CacheKeyProducts)
        r.cache.Delete(cache.CacheKeyDashboard)
        r.cache.Delete(cache.CacheKeyStock)
    }
    return err
}

func (r *ProductRepository) Delete(id uint) error {
    err := r.db.Delete(&model.Product{}, id).Error
    if err == nil {
        r.cache.Delete(fmt.Sprintf(cache.CacheKeyProduct, id))
        r.cache.Delete(cache.CacheKeyProducts)
        r.cache.Delete(cache.CacheKeyDashboard)
        r.cache.Delete(cache.CacheKeyStock)
    }
    return err
}

func (r *ProductRepository) Search(query string) ([]model.Product, error) {
    var products []model.Product
    err := r.db.Where(
        "product_name ILIKE ? OR category ILIKE ?",
        "%"+query+"%", "%"+query+"%",
    ).Find(&products).Error
    return products, err
}