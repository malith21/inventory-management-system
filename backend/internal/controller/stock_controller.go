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

// StockIn godoc
// @Summary      Stock In
// @Description  Add quantity to product stock
// @Tags         Stock
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        request body dto.StockInRequest true "Stock in details"
// @Success      201 {object} map[string]interface{} "Stock in successful"
// @Failure      400 {object} map[string]interface{} "Bad request"
// @Failure      404 {object} map[string]interface{} "Product not found"
// @Failure      401 {object} map[string]interface{} "Unauthorized"
// @Router       /stocks/in [post]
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

// StockOut godoc
// @Summary      Stock Out
// @Description  Remove quantity from product stock
// @Tags         Stock
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        request body dto.StockOutRequest true "Stock out details"
// @Success      201 {object} map[string]interface{} "Stock out successful"
// @Failure      400 {object} map[string]interface{} "Bad request"
// @Failure      404 {object} map[string]interface{} "Product not found"
// @Failure      409 {object} map[string]interface{} "Insufficient stock"
// @Failure      401 {object} map[string]interface{} "Unauthorized"
// @Router       /stocks/out [post]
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
// GetTransactionHistory godoc
// @Summary      Get transaction history
// @Description  Get all stock transaction history
// @Tags         Stock
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Success      200 {object} map[string]interface{} "Transaction history"
// @Failure      401 {object} map[string]interface{} "Unauthorized"
// @Router       /stocks/history [get]
func (c *StockController) GetHistory(ctx *gin.Context) {
    transactions, err := c.service.GetTransactionHistory()
    if err != nil {
        ctx.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
        return
    }

    ctx.JSON(http.StatusOK, gin.H{"data": transactions})
}