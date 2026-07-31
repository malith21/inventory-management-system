// Package main Inventory Management System API
//
// @title           Inventory Management System API
// @version         1.0
// @description     This is the API documentation for Inventory Management System.
// @description     It provides endpoints for managing customers, products, and stock.
//
// @termsOfService  http://swagger.io/terms/
//
// @contact.name    API Support
// @contact.url     http://www.swagger.io/support
// @contact.email   support@swagger.io
//
// @license.name    MIT
// @license.url     https://opensource.org/licenses/MIT
//
// @host            localhost:8080
// @BasePath        /api
//
// @securityDefinitions.apikey BearerAuth
// @in header
// @name Authorization
// @description Type "Bearer" followed by a space and JWT token.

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