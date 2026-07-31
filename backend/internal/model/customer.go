package model

import "time"

type Customer struct {
    ID          uint      `gorm:"primaryKey" json:"id"`
    FullName    string    `gorm:"not null" json:"full_name"`
    Email       string    `gorm:"unique;not null" json:"email"`
    PhoneNumber string    `gorm:"not null" json:"phone_number"`
    Address     string    `json:"address"`
    CreatedAt   time.Time `json:"created_at"`
}