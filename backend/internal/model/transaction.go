package model

import "time"

type StockTransaction struct {
    ID              uint      `gorm:"primaryKey" json:"id"`
    ProductID       uint      `gorm:"not null" json:"product_id"`
    Product         Product   `gorm:"foreignKey:ProductID" json:"product,omitempty"`
    TransactionType string    `gorm:"type:varchar(3);not null" json:"transaction_type"`
    Quantity        int       `gorm:"not null" json:"quantity"`
    CreatedAt       time.Time `json:"created_at"`
}