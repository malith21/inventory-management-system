package dto

type CreateProductRequest struct {
    ProductName       string  `json:"product_name" binding:"required"`
    Category          string  `json:"category" binding:"required"`
    UnitPrice         float64 `json:"unit_price" binding:"required,gt=0"`
    AvailableQuantity int     `json:"available_quantity" binding:"gte=0"`
}

type UpdateProductRequest struct {
    ProductName       string  `json:"product_name"`
    Category          string  `json:"category"`
    UnitPrice         float64 `json:"unit_price" binding:"omitempty,gt=0"`
    AvailableQuantity int     `json:"available_quantity" binding:"omitempty,gte=0"`
}