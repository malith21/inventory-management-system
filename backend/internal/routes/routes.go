package routes

import (
    "github.com/gin-gonic/gin"

    "github.com/malith21/inventory-management/internal/controller"
)

func SetupRouter() *gin.Engine {
    router := gin.Default()

    // CORS middleware
    router.Use(func(c *gin.Context) {
        c.Writer.Header().Set("Access-Control-Allow-Origin", "*")
        c.Writer.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
        c.Writer.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")

        if c.Request.Method == "OPTIONS" {
            c.AbortWithStatus(204)
            return
        }

        c.Next()
    })

    api := router.Group("/api")
    {
        customerCtrl := controller.NewCustomerController()
        api.POST("/customers", customerCtrl.Create)
        api.GET("/customers", customerCtrl.GetAll)
        api.GET("/customers/:id", customerCtrl.GetByID)
        api.PUT("/customers/:id", customerCtrl.Update)
        api.DELETE("/customers/:id", customerCtrl.Delete)

        productCtrl := controller.NewProductController()
        api.POST("/products", productCtrl.Create)
        api.GET("/products", productCtrl.GetAll)
        api.GET("/products/:id", productCtrl.GetByID)
        api.PUT("/products/:id", productCtrl.Update)
        api.DELETE("/products/:id", productCtrl.Delete)

        stockCtrl := controller.NewStockController()
        api.POST("/stocks/in", stockCtrl.StockIn)
        api.POST("/stocks/out", stockCtrl.StockOut)
        api.GET("/stocks/history", stockCtrl.GetHistory)
    }

    return router
}