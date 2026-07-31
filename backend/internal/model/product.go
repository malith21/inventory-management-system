package model

import "time"

type Product struct {
    ID                uint      `gorm:"primaryKey" json:"id"`
    ProductName       string    `gorm:"not null" json:"product_name"`
    Category          string    `gorm:"not null" json:"category"`
    UnitPrice         float64   `gorm:"type:decimal(10,2);not null" json:"unit_price"`
    AvailableQuantity int       `gorm:"not null;default:0" json:"available_quantity"`
    CreatedAt         time.Time `json:"created_at"`
}