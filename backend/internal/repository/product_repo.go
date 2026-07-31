package repository

import (
    "gorm.io/gorm"

    "github.com/malith21/inventory-management/internal/model"
    "github.com/malith21/inventory-management/internal/singleton"
)

type ProductRepository struct {
    db *gorm.DB
}

func NewProductRepository() *ProductRepository {
    return &ProductRepository{
        db: singleton.GetDB(),
    }
}

func (r *ProductRepository) Create(product *model.Product) error {
    return r.db.Create(product).Error
}

func (r *ProductRepository) FindAll() ([]model.Product, error) {
    var products []model.Product
    err := r.db.Find(&products).Error
    return products, err
}

func (r *ProductRepository) FindByID(id uint) (*model.Product, error) {
    var product model.Product
    err := r.db.First(&product, id).Error
    return &product, err
}

func (r *ProductRepository) Update(product *model.Product) error {
    return r.db.Save(product).Error
}

func (r *ProductRepository) Delete(id uint) error {
    return r.db.Delete(&model.Product{}, id).Error
}

func (r *ProductRepository) Search(query string) ([]model.Product, error) {
    var products []model.Product
    err := r.db.Where(
        "product_name ILIKE ? OR category ILIKE ?",
        "%"+query+"%", "%"+query+"%",
    ).Find(&products).Error
    return products, err
}