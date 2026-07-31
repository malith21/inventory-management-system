package main

import (
    "log"

    "github.com/malith21/inventory-management/internal/config"
    "github.com/malith21/inventory-management/internal/model"
    "github.com/malith21/inventory-management/internal/routes"
    "github.com/malith21/inventory-management/internal/singleton"
)

func main() {
    cfg := config.LoadConfig()

    db := singleton.GetDB()

    // Auto migrate - Add User model
    err := db.AutoMigrate(
        &model.User{}, // 
        &model.Customer{},
        &model.Product{},
        &model.StockTransaction{},
    )
    if err != nil {
        log.Fatal("Failed to migrate database:", err)
    }

    router := routes.SetupRouter()

    log.Printf("Server starting on port %s", cfg.ServerPort)
    if err := router.Run(":" + cfg.ServerPort); err != nil {
        log.Fatal("Failed to start server:", err)
    }
}