package repository

import (
    "gorm.io/gorm"

    "github.com/malith21/inventory-management/internal/model"
    "github.com/malith21/inventory-management/internal/singleton"
)

type CustomerRepository struct {
    db *gorm.DB
}

func NewCustomerRepository() *CustomerRepository {
    return &CustomerRepository{
        db: singleton.GetDB(),
    }
}

func (r *CustomerRepository) Create(customer *model.Customer) error {
    return r.db.Create(customer).Error
}

func (r *CustomerRepository) FindAll() ([]model.Customer, error) {
    var customers []model.Customer
    err := r.db.Find(&customers).Error
    return customers, err
}

func (r *CustomerRepository) FindByID(id uint) (*model.Customer, error) {
    var customer model.Customer
    err := r.db.First(&customer, id).Error
    return &customer, err
}

func (r *CustomerRepository) Update(customer *model.Customer) error {
    return r.db.Save(customer).Error
}

func (r *CustomerRepository) Delete(id uint) error {
    return r.db.Delete(&model.Customer{}, id).Error
}

func (r *CustomerRepository) Search(query string) ([]model.Customer, error) {
    var customers []model.Customer
    err := r.db.Where(
        "full_name ILIKE ? OR email ILIKE ? OR phone_number ILIKE ?",
        "%"+query+"%", "%"+query+"%", "%"+query+"%",
    ).Find(&customers).Error
    return customers, err
}