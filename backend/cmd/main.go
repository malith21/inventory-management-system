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

    // Initialize Database
    db := singleton.GetDB()

    // Initialize Redis - Use underscore to ignore if not needed
    _ = singleton.GetRedis()  // ✅ Fix: Use underscore
    log.Println("Redis connection established")

    // Auto migrate
    err := db.AutoMigrate(
        &model.User{},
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