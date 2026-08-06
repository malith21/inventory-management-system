package routes

import (
    "github.com/gin-gonic/gin"
    swaggerFiles "github.com/swaggo/files"
    ginSwagger "github.com/swaggo/gin-swagger"

    "github.com/malith21/inventory-management/internal/controller"
    "github.com/malith21/inventory-management/internal/middleware"
)

func SetupRouter() *gin.Engine {
    router := gin.Default()

    // Swagger route
    router.GET("/swagger/*any", ginSwagger.WrapHandler(swaggerFiles.Handler))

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
        // Health check
        healthCtrl := controller.NewHealthController()
        api.GET("/health", healthCtrl.HealthCheck)

        // Auth routes
        authCtrl := controller.NewAuthController()
        api.POST("/auth/register", authCtrl.Register)
        api.POST("/auth/login", authCtrl.Login)

        // Protected routes
        protected := api.Group("/")
        protected.Use(middleware.AuthMiddleware())
        {
            customerCtrl := controller.NewCustomerController()
            protected.POST("/customers", customerCtrl.Create)
            protected.GET("/customers", customerCtrl.GetAll)
            protected.GET("/customers/:id", customerCtrl.GetByID)
            protected.PUT("/customers/:id", customerCtrl.Update)
            protected.DELETE("/customers/:id", customerCtrl.Delete)

            productCtrl := controller.NewProductController()
            protected.POST("/products", productCtrl.Create)
            protected.GET("/products", productCtrl.GetAll)
            protected.GET("/products/:id", productCtrl.GetByID)
            protected.PUT("/products/:id", productCtrl.Update)
            protected.DELETE("/products/:id", productCtrl.Delete)

            stockCtrl := controller.NewStockController()
            protected.POST("/stocks/in", stockCtrl.StockIn)
            protected.POST("/stocks/out", stockCtrl.StockOut)
            protected.GET("/stocks/history", stockCtrl.GetHistory)
        }
    }

    return router
}