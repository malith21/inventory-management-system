package dto

type CreateCustomerRequest struct {
    FullName    string `json:"full_name" binding:"required"`
    Email       string `json:"email" binding:"required,email"`
    PhoneNumber string `json:"phone_number" binding:"required"`
    Address     string `json:"address"`
}

type UpdateCustomerRequest struct {
    FullName    string `json:"full_name"`
    Email       string `json:"email" binding:"omitempty,email"`
    PhoneNumber string `json:"phone_number"`
    Address     string `json:"address"`
}