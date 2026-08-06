package controller

import (
    "net/http"
    "time"

    "github.com/gin-gonic/gin"
    "gorm.io/gorm"

    "github.com/malith21/inventory-management/internal/singleton"
)

type HealthController struct {
    db *gorm.DB
}

func NewHealthController() *HealthController {
    return &HealthController{
        db: singleton.GetDB(),
    }
}

func (c *HealthController) HealthCheck(ctx *gin.Context) {
    sqlDB, err := c.db.DB()
    if err != nil {
        ctx.JSON(http.StatusServiceUnavailable, gin.H{
            "status": "unhealthy",
            "error":  err.Error(),
        })
        return
    }

    if err := sqlDB.Ping(); err != nil {
        ctx.JSON(http.StatusServiceUnavailable, gin.H{
            "status": "unhealthy",
            "error":  err.Error(),
        })
        return
    }

    ctx.JSON(http.StatusOK, gin.H{
        "status":    "healthy",
        "timestamp": time.Now().Format(time.RFC3339),
    })
}