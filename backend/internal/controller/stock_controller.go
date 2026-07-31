package controller

import (
    "net/http"

    "github.com/gin-gonic/gin"

    "github.com/malith21/inventory-management/internal/dto"
    "github.com/malith21/inventory-management/internal/service"
)

type StockController struct {
    service *service.StockService
}

func NewStockController() *StockController {
    return &StockController{
        service: service.NewStockService(),
    }
}

func (c *StockController) StockIn(ctx *gin.Context) {
    var req dto.StockInRequest
    if err := ctx.ShouldBindJSON(&req); err != nil {
        ctx.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
        return
    }

    transaction, err := c.service.StockIn(req)
    if err != nil {
        ctx.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
        return
    }

    ctx.JSON(http.StatusCreated, gin.H{"data": transaction})
}

func (c *StockController) StockOut(ctx *gin.Context) {
    var req dto.StockOutRequest
    if err := ctx.ShouldBindJSON(&req); err != nil {
        ctx.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
        return
    }

    transaction, err := c.service.StockOut(req)
    if err != nil {
        ctx.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
        return
    }

    ctx.JSON(http.StatusCreated, gin.H{"data": transaction})
}

func (c *StockController) GetHistory(ctx *gin.Context) {
    transactions, err := c.service.GetTransactionHistory()
    if err != nil {
        ctx.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
        return
    }

    ctx.JSON(http.StatusOK, gin.H{"data": transactions})
}